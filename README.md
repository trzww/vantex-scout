# VANTEX Scout

VANTEX Scout is a research workspace for finding and qualifying potential brand partners for the VANTEX creator/promoter marketplace. It is a prospect-research tool, not an automated lead-harvesting or outreach system.

## Current features
- Manual brand prospect entry and qualification notes
- A prospect pipeline with New, Contacted, Follow-up, Won, and Not a fit statuses
- Browser-local persistence and CSV export
- Public OpenStreetMap discovery for Qatar across food, retail, beauty, automotive, fitness, and hospitality
- Discovery results include available public business details and a transparent research-priority score
- Provider fallback and short-lived caching for discovery requests

## Discovery data and score
Discovery reads public OpenStreetMap records. A field missing from OpenStreetMap is not proof that the business has no website, social profile, or contact details. Verify every prospect independently before outreach.

The discovery score is a research-priority heuristic. It is not a measured advertising-need score, a creator-fit assessment, or a prediction of conversion. The manual-entry score is a separate checklist and should not be compared directly with the discovery score.

OpenStreetMap data is provided under the Open Database License. Attribution: [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright).

## Run locally
Open `index.html` in a modern browser to use the manual prospecting workspace. Live discovery requires the `/api/discover` endpoint to be deployed with the Cloudflare Pages Functions project.

## Tests
Run the discovery API regression tests with:

```sh
npm test
```

## Important limitations
- Scout does not scrape Instagram or websites, automatically harvest contact details, or send outreach.
- Discovery coverage depends on the completeness and freshness of OpenStreetMap.
- Leads are stored in the current browser on the current device. Export CSV regularly; there is no account sync or server-side database in this MVP.
- Public business details and possible online-presence gaps must be verified before contacting a prospect.
