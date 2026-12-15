# Hayyak: technical details

A bilingual (Arabic/English) discovery app that helps visitors to Al Dhafra find and contact local businesses: restaurants and cafés, date shops and farms, beekeepers, camp supplies, caravan and tent rental, tyre repair, desert stays and tours. Built for the Tatweer Hackathon, Edition 2, Track 2: Community.

- **Ask in plain words** ("Emirati breakfast for 6, we're camping near Moreeb") and AI picks matching local listings, with a one-line reason in both languages.
- **Browse categories**: Food, Farms & Dates, Experiences, Camp Services, Souvenirs.
- **Local sellers always first**; mainstream places only appear underneath as "Also nearby", so searches are never empty.
- **Order sheet**: pick what you want, for how many, when, and delivery or pick-up. Hayyak writes the WhatsApp message for the business in Arabic (with an English copy for English speakers). Businesses with only a landline get a Call button, and those with no number get Directions. Every WhatsApp chat and call is counted.
- **178 real businesses** across Al Dhafra (Liwa, Tal Moreeb, Madinat Zayed, Ghayathi, Ruwais, Mirfa, Sila and the islands), with hours, prices where published, phone, website and a link to their Google Maps page (see Data below). Category pages filter by area.
- **Swipe cards** show whether a place is open now and when it closes (UAE time), how far it is from Tal Moreeb, what kind of place it is and its typical price.
- **Swipeable seller cards**, saved sellers with undo, and a listings copy kept on the device so the app still opens when the signal drops.
- **Impact screen** (`/impact`) with visitors, searches and contacts (WhatsApp chats and calls) with local businesses.
- **Internal admin** (`/admin`): paste a seller's Instagram bio, WhatsApp message or menu and AI drafts the listing in Arabic and English for the team to check and save. Shows per-listing views and contacts, and can copy the researched listings into the database.

## Demo videos

- [`media/hayyak-demo.mp4`](../media/hayyak-demo.mp4): 84-second explainer (16:9, 60 fps, with sound).
- [`media/hayyak-ad.mp4`](../media/hayyak-ad.mp4): 20-second product ad (9:16, 60 fps, for Instagram and TikTok).
- [`media/script.md`](../media/script.md): the voiceover scripts. [`media/CREDITS.md`](../media/CREDITS.md): photo, voice and sound credits.

Both videos are animated films built from real screens of the production web build, which shows only freely licensed photos (see Data and privacy).

## Stack

| Part | Choice |
|---|---|
| App | Expo SDK 58, Expo Router, React Native Web (one codebase for web, iOS, Android) |
| Backend | Expo Router API routes (`src/app/api/*+api.ts`), deployable to EAS Hosting |
| Data | Supabase Postgres (`supabase/schema.sql`); falls back to an in-memory demo store when not configured |
| AI | Claude (`claude-opus-5-5`) via the Anthropic SDK, structured outputs; keyword search fallback when no key is set |

## Run locally

```bash
npm install
cp .env.example .env   # optional: everything works without keys using the researched listings + keyword search
npx expo start --web
```

Admin key in development defaults to `hayyak-dev` when `ADMIN_KEY` is unset (production requires `ADMIN_KEY`).

## Deploy (web, for judges)

```bash
npx expo export --platform web
npx eas-cli@latest deploy --prod
```

Set `ANTHROPIC_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` and `ADMIN_KEY` as EAS Hosting environment variables. Set `EXPO_PUBLIC_SITE_URL` to the live address so links shared from the phone app open the website.

On screens 900px and wider the site shows the app as a phone beside a short introduction; the team admin (`/admin`) uses the full window.

## Data and privacy

- `src/data/seed.ts` (Liwa, Tal Moreeb, Madinat Zayed) and `src/data/seed-dhafra.ts` (the rest of Al Dhafra) hold 178 real businesses, compiled on 14 Dec 2026 from each business's public Google Maps listing (name, phone, address, opening hours, services, location) and, where it has one, its own website (products and prices).
- Only businesses with signs of activity were kept: a customer review in the last five months, or a current website. Private farms and family camps with personal numbers were left out. Places with no published number are listed with directions only.
- Descriptions are written by the team. No reviews or ratings were copied; each listing links to its Google Maps page.
- Photos (`src/data/seed-photos.ts`): where a business has good photos of its own on Google Maps (marked "By owner"), the best one is stored as `owner_photo_url`. Photos posted there by reviewers belong to them and were not used. The team is asking every business for permission. Until `photo_permission` is switched on for a business (admin page), its photo shows only in development builds (`__DEV__`, or a build with `EXPO_PUBLIC_SHOW_UNCLEARED_PHOTOS=1`), and the API leaves it out of its answers in published builds. Every place also has a freely licensed photo (CC0, CC BY or CC BY-SA, from Flickr or Wikimedia Commons, found through the Openverse search) of what it offers, a different one for each place, credited on its page. That is what a published build shows until permission arrives.
- None of these businesses has confirmed its listing yet. The app marks them "Not yet confirmed", explains where the details came from, and offers "Is this your business? Confirm, update or remove it". Mobile numbers are offered for WhatsApp with a call fallback, because a public number may not be on WhatsApp.
- Without Supabase the app serves these listings from memory. With Supabase, run `supabase/schema.sql` (it also upgrades older databases), then use **Add researched listings** in `/admin` to copy them in.
- Listings added through the admin come from the business itself and count as confirmed. Contact counting stores an anonymous per-launch id, never phone numbers or names of visitors.

## License

MIT
