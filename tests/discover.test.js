import test from "node:test";
import assert from "node:assert/strict";
import { onRequestGet } from "../functions/api/discover.js";

const request = category => ({
  request: new Request("https://scout.example/api/discover?category=" + encodeURIComponent(category))
});

test("rejects unsupported categories without calling the data provider", async () => {
  const originalFetch = globalThis.fetch;
  let called = false;
  globalThis.fetch = async () => { called = true; throw new Error("must not run"); };
  try {
    const response = await onRequestGet(request("not-a-category"));
    assert.equal(response.status, 400);
    assert.equal(called, false);
    assert.deepEqual((await response.json()).allowedCategories.includes("all"), true);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("normalizes public business records and labels missing fields as unverified", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({
    elements: [{
      type: "node",
      id: 42,
      lat: 25.3,
      lon: 51.5,
      tags: { name: "Sample Café", amenity: "cafe", "addr:street": "Test Street" }
    }]
  }), { status: 200, headers: { "Content-Type": "application/json" } });
  try {
    const response = await onRequestGet(request("food"));
    assert.equal(response.status, 200);
    const data = await response.json();
    assert.equal(data.count, 1);
    assert.equal(data.leads[0].name, "Sample Café");
    assert.equal(data.leads[0].id, "node/42");
    assert.ok(data.leads[0].gaps.includes("No website listed in OpenStreetMap"));
    assert.match(data.note, /not proof/i);
    assert.match(data.scoringNote, /not a measured advertising-need score/i);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("falls back to the next Overpass endpoint after a provider failure", async () => {
  const originalFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => {
    calls += 1;
    if (calls === 1) return new Response("temporarily unavailable", { status: 503 });
    return new Response(JSON.stringify({ elements: [] }), { status: 200 });
  };
  try {
    const response = await onRequestGet(request("fitness"));
    assert.equal(response.status, 200);
    assert.equal(calls, 2);
    assert.equal((await response.json()).count, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
