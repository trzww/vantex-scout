export async function onRequestGet({ request }) {
  const bounds = "(24.4,50.7,26.2,51.7)";
  const categories = {
    food: [
      `nwr["amenity"="restaurant"]${bounds};`,
      `nwr["amenity"="cafe"]${bounds};`,
      `nwr["amenity"="fast_food"]${bounds};`,
      `nwr["amenity"="ice_cream"]${bounds};`,
      `nwr["shop"="bakery"]${bounds};`
    ],
    retail: [
      `nwr["shop"]["shop"!="vacant"]${bounds};`
    ],
    beauty: [
      `nwr["shop"="beauty"]${bounds};`,
      `nwr["shop"="hairdresser"]${bounds};`,
      `nwr["shop"=" kosmetics"]${bounds};`,
      `nwr["amenity"="美容"]${bounds};`
    ],
    automotive: [
      `nwr["shop"="car"]${bounds};`,
      `nwr["shop"="car_repair"]${bounds};`,
      `nwr["shop"="car_parts"]${bounds};`,
      `nwr["amenity"="car_wash"]${bounds};`
    ],
    fitness: [
      `nwr["leisure"="fitness_centre"]${bounds};`,
      `nwr["leisure"="sports_centre"]${bounds};`,
      `nwr["sport"]${bounds};`
    ],
    hospitality: [
      `nwr["tourism"="hotel"]${bounds};`,
      `nwr["tourism"="guest_house"]${bounds};`
    ]
  };
  const requested = new URL(request.url).searchParams.get("category") || "food";
  const selected = requested === "all" ? Object.keys(categories) : [requested];
  const blocks = selected.flatMap(key => categories[key] || []);
  if (!blocks.length) return Response.json({ error: "Unsupported business category." }, { status: 400 });
  const query = `[out:json][timeout:25];(\n${blocks.join("\n")}\n);out center tags;`;
  try {
    const response = await fetch("https://overpass-api.de/api/interpreter", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8", "User-Agent": "VANTEX-Scout/0.3 (brand prospect research)" },
      body: "data=" + encodeURIComponent(query)
    });
    if (!response.ok) throw new Error("OpenStreetMap search temporarily unavailable (" + response.status + ")");
    const data = await response.json();
    const leads = (data.elements || []).map((el) => {
      const t = el.tags || {};
      const website = t.website || t["contact:website"] || "";
      const phone = t.phone || t["contact:phone"] || "";
      const address = [t["addr:street"], t["addr:suburb"], t["addr:city"]].filter(Boolean).join(", ") || "Qatar";
      const category = t.amenity === "cafe" ? "Café" : t.amenity === "fast_food" ? "Food / quick service" : t.amenity === "restaurant" ? "Restaurant" : t.amenity === "car_wash" ? "Car wash" : t.shop ? "Retail / " + t.shop.replaceAll("_", " ") : t.leisure ? "Fitness / " + t.leisure.replaceAll("_", " ") : t.tourism ? "Hospitality / " + t.tourism.replaceAll("_", " ") : "Local business";
      const gaps = [];
      if (!website) gaps.push("No website listed in OpenStreetMap");
      if (!phone) gaps.push("No public phone listed in OpenStreetMap");
      const score = Math.min(95, (t.name ? 25 : 0) + (phone ? 25 : 0) + (website ? 10 : 35) + (t.opening_hours ? 10 : 0));
      return {
        id: String(el.type) + "/" + String(el.id),
        name: t.name || "",
        category, website, phone, address, score, gaps,
        lat: el.lat || (el.center && el.center.lat) || null,
        lon: el.lon || (el.center && el.center.lon) || null,
        osmUrl: "https://www.openstreetmap.org/" + el.type + "/" + el.id
      };
    }).filter(x => x.name);
    return Response.json({ leads, count: leads.length, category: requested, source: "OpenStreetMap contributors", note: "Missing website/social fields mean they were not listed in OpenStreetMap, not proof that the business has none." }, {
      headers: { "Cache-Control": "public, max-age=900", "Access-Control-Allow-Origin": "*" }
    });
  } catch (error) {
    return Response.json({ error: error.message || "Discovery failed" }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}