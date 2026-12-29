const QATAR_BOUNDS = "(24.4,50.7,26.2,51.7)";
const CACHE_TTL_MS = 15 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 28_000;
const MAX_RESULTS = 300;
const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter"
];

const CATEGORIES = {
  food: [
    'nwr["amenity"="restaurant"]',
    'nwr["amenity"="cafe"]',
    'nwr["amenity"="fast_food"]',
    'nwr["amenity"="ice_cream"]',
    'nwr["shop"="bakery"]'
  ],
  retail: ['nwr["shop"]["shop"!="vacant"]'],
  beauty: [
    'nwr["shop"="beauty"]',
    'nwr["shop"="hairdresser"]',
    'nwr["shop"="cosmetics"]'
  ],
  automotive: [
    'nwr["shop"="car"]',
    'nwr["shop"="car_repair"]',
    'nwr["shop"="car_parts"]',
    'nwr["amenity"="car_wash"]'
  ],
  fitness: [
    'nwr["leisure"="fitness_centre"]',
    'nwr["leisure"="sports_centre"]',
    'nwr["sport"]'
  ],
  hospitality: [
    'nwr["tourism"="hotel"]',
    'nwr["tourism"="guest_house"]'
  ]
};

// Isolate-level cache reduces repeat Overpass traffic. It is intentionally
// non-authoritative: a cold isolate simply performs a fresh public-data query.
const cache = new Map();

function text(value) {
  return typeof value === "string" ? value.trim() : "";
}

function firstTag(tags, keys) {
  for (const key of keys) {
    const value = text(tags[key]);
    if (value) return value;
  }
  return "";
}

function categoryLabel(tags) {
  if (tags.amenity === "cafe") return "Café";
  if (tags.amenity === "fast_food") return "Food / quick service";
  if (tags.amenity === "restaurant") return "Restaurant";
  if (tags.amenity === "ice_cream") return "Food / ice cream";
  if (tags.amenity === "car_wash") return "Car wash";
  if (tags.shop) return "Retail / " + tags.shop.replaceAll("_", " ");
  if (tags.leisure) return "Fitness / " + tags.leisure.replaceAll("_", " ");
  if (tags.tourism) return "Hospitality / " + tags.tourism.replaceAll("_", " ");
  return "Local business";
}

function normalizeElement(element) {
  const tags = element.tags || {};
  const name = firstTag(tags, ["name", "name:en", "brand"]);
  if (!name) return null;

  const website = firstTag(tags, ["website", "contact:website"]);
  const phone = firstTag(tags, ["phone", "contact:phone", "mobile", "contact:mobile"]);
  const instagram = firstTag(tags, ["contact:instagram", "instagram"]);
  const facebook = firstTag(tags, ["contact:facebook", "facebook"]);
  const email = firstTag(tags, ["email", "contact:email"]);
  const street = firstTag(tags, ["addr:street"]);
  const area = firstTag(tags, ["addr:suburb", "addr:district", "addr:city"]);
  const address = [street, area].filter(Boolean).join(", ") || "Qatar";
  const gaps = [];
  if (!website) gaps.push("No website listed in OpenStreetMap");
  if (!instagram) gaps.push("No Instagram listed in OpenStreetMap");
  if (!phone && !email) gaps.push("No public contact listed in OpenStreetMap");

  // This is a research-priority score, not a claim about advertising need.
  // Missing OSM fields are only possible research leads and must be verified.
  const scoreParts = {
    namedBusiness: 20,
    possibleWebsiteGap: website ? 0 : 25,
    possibleSocialGap: instagram ? 0 : 20,
    publicContactListed: phone || email ? 15 : 0,
    locationDetail: street || area ? 10 : 0,
    openingHoursListed: text(tags.opening_hours) ? 10 : 0
  };
  const score = Math.min(100, Object.values(scoreParts).reduce((sum, n) => sum + n, 0));
  const lat = Number.isFinite(element.lat) ? element.lat : element.center?.lat ?? null;
  const lon = Number.isFinite(element.lon) ? element.lon : element.center?.lon ?? null;

  return {
    id: String(element.type) + "/" + String(element.id),
    name,
    category: categoryLabel(tags),
    website,
    phone,
    email,
    instagram,
    facebook,
    address,
    score,
    scoreParts,
    gaps,
    lat,
    lon,
    osmUrl: "https://www.openstreetmap.org/" + element.type + "/" + element.id,
    sourceUpdatedAt: text(tags["check_date"]) || null
  };
}

function buildQuery(category) {
  const selected = category === "all" ? Object.keys(CATEGORIES) : [category];
  const blocks = selected.flatMap(key => CATEGORIES[key].map(selector => selector + QATAR_BOUNDS + ";"));
  return "[out:json][timeout:25];(\n" + blocks.join("\n") + "\n);out center tags " + MAX_RESULTS + ";";
}

async function fetchOverpass(query) {
  let lastError;
  for (const endpoint of OVERPASS_ENDPOINTS) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
          "User-Agent": "VANTEX-Scout/0.4 (brand prospect research)"
        },
        body: "data=" + encodeURIComponent(query),
        signal: controller.signal
      });
      if (!response.ok) throw new Error("OpenStreetMap search returned HTTP " + response.status);
      const data = await response.json();
      if (!Array.isArray(data.elements)) throw new Error("OpenStreetMap returned an unexpected response.");
      return data;
    } catch (error) {
      lastError = error?.name === "AbortError"
        ? new Error("OpenStreetMap search timed out. Please retry.")
        : error;
    } finally {
      clearTimeout(timeout);
    }
  }
  throw lastError || new Error("OpenStreetMap search is temporarily unavailable.");
}

export async function onRequestGet({ request }) {
  const requested = new URL(request.url).searchParams.get("category") || "food";
  if (requested !== "all" && !Object.hasOwn(CATEGORIES, requested)) {
    return Response.json({ error: "Unsupported business category.", allowedCategories: [...Object.keys(CATEGORIES), "all"] }, { status: 400 });
  }

  const cached = cache.get(requested);
  if (cached && cached.expiresAt > Date.now()) {
    return Response.json({ ...cached.payload, cached: true }, {
      headers: { "Cache-Control": "public, max-age=900", "Access-Control-Allow-Origin": "*" }
    });
  }

  try {
    const data = await fetchOverpass(buildQuery(requested));
    const unique = new Map();
    for (const element of data.elements) {
      const lead = normalizeElement(element);
      if (lead && !unique.has(lead.id)) unique.set(lead.id, lead);
    }
    const leads = [...unique.values()].slice(0, MAX_RESULTS).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
    const payload = {
      leads,
      count: leads.length,
      category: requested,
      source: "OpenStreetMap contributors",
      sourceUrl: "https://www.openstreetmap.org/copyright",
      generatedAt: new Date().toISOString(),
      cached: false,
      note: "A missing website, social profile, or contact field means it was not listed in OpenStreetMap. It is not proof that the business lacks one. Verify every prospect independently before outreach.",
      scoringNote: "Research-priority score only. It prioritizes records with possible missing online-presence fields and is not a measured advertising-need score."
    };
    cache.set(requested, { payload, expiresAt: Date.now() + CACHE_TTL_MS });
    return Response.json(payload, {
      headers: { "Cache-Control": "public, max-age=900", "Access-Control-Allow-Origin": "*" }
    });
  } catch (error) {
    return Response.json({
      error: error?.message || "Discovery failed",
      source: "OpenStreetMap",
      retryable: true
    }, { status: 502, headers: { "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*" } });
  }
}
