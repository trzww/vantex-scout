export async function onRequestGet() {
  const query = `[out:json][timeout:25];
(
  nwr["shop"="car_repair"](24.4,50.7,26.2,51.7);
  nwr["craft"="car_repair"](24.4,50.7,26.2,51.7);
  nwr["amenity"="car_wash"](24.4,50.7,26.2,51.7);
  nwr["shop"="car"](24.4,50.7,26.2,51.7);
);
out center tags;`;
  try {
    const response = await fetch("https://overpass-api.de/api/interpreter", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8", "User-Agent": "VANTEX-Scout/0.2 (lead research)" },
      body: "data=" + encodeURIComponent(query)
    });
    if (!response.ok) throw new Error("OpenStreetMap search temporarily unavailable (" + response.status + ")");
    const data = await response.json();
    const leads = (data.elements || []).map((el) => {
      const t = el.tags || {};
      const website = t.website || t["contact:website"] || "";
      const phone = t.phone || t["contact:phone"] || "";
      const address = [t["addr:street"], t["addr:suburb"], t["addr:city"]].filter(Boolean).join(", ") || "Qatar";
      const gaps = [];
      if (!website) gaps.push("No website listed in OpenStreetMap");
      if (!t["contact:instagram"] && !t.instagram) gaps.push("No Instagram listed in OpenStreetMap");
      const score = Math.min(95, (website ? 10 : 45) + (phone ? 25 : 0) + (t.name ? 15 : 0) + (t.opening_hours ? 5 : 0) + (t.brand ? 0 : 5));
      return {
        id: String(el.type) + "/" + String(el.id),
        name: t.name || t.brand || "",
        category: t.amenity === "car_wash" ? "Car wash" : t.shop === "car" ? "Car services / dealer" : "Garage / car repair",
        website, phone, address, score, gaps,
        lat: el.lat || (el.center && el.center.lat) || null,
        lon: el.lon || (el.center && el.center.lon) || null,
        osmUrl: "https://www.openstreetmap.org/" + el.type + "/" + el.id
      };
    }).filter(x => x.name);
    return Response.json({ leads, count: leads.length, source: "OpenStreetMap contributors", note: "Missing website/social fields mean they were not listed in OpenStreetMap, not proof that the business has none." }, {
      headers: { "Cache-Control": "public, max-age=900", "Access-Control-Allow-Origin": "*" }
    });
  } catch (error) {
    return Response.json({ error: error.message || "Discovery failed" }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}