# Hayyak: notes for the judges

Tatweer Hackathon, Edition 2 · Track 2: Community

**Web demo: https://hayyak-dhafra.expo.app/** (a quick preview only; we strongly prefer that you use the native mobile app through Expo Go, see [Run it](#run-it))

Hayyak ("welcome") is a bilingual app that helps visitors to Al Dhafra find local businesses and order from them over WhatsApp. This page gathers what you need to check it: what to open, how it works, how to run it, what is new, and which parts are real.

## Where to look

| What | Where |
|---|---|
| Demo video (84 seconds) | https://youtu.be/DNMkoZtOC6A, also in the repo as [`media/hayyak-demo.mp4`](media/hayyak-demo.mp4) |
| Waitlist page (live) | https://hayyak.one/ |
| **The app, live** | **https://hayyak-dhafra.expo.app/** This is a web demo of the mobile app, connected to our database and to the AI. We strongly prefer that you run the native app with Expo Go, see [Run it](#run-it). |
| Why we built it | [README.md](README.md) |
| Full technical details and data sources | [docs/DETAILS.md](docs/DETAILS.md) |
| Photo, voice and sound credits | [media/CREDITS.md](media/CREDITS.md) |

Hayyak is a software project. There is no hardware.

## What is real

We want this to be easy to judge at face value, so here is the plain status as of 19 December 2026.

**Real and working**

- **The app.** One codebase runs on the web, iOS and Android. Every screen in the demo video is the real app, not a mock-up.
- **The 178 listings.** These are real Al Dhafra businesses: 151 local ones, plus hotels, chains and attractions nearby. We compiled the details on 14 December 2026 from each business's public Google Maps listing and, where it has one, its own website. Each listing links to its Google Maps page so you can check it.
- **Listings come from public sources.** Owner confirmation is the next step. Until then the app labels each listing "Not yet confirmed" and lets the owner confirm, update or remove it.
- **Photos respect the owners.** A business's own photo is shown only once it agrees. Until then the app shows a freely licensed photo of what the place offers, credited on its page.
- **AI search works.** Ask in plain words, in English or Arabic, and Claude picks the matching businesses and explains each one in both languages. It is live at https://hayyak-dhafra.expo.app/ (tested on 19 December 2026). To use it when you run the app yourself, add an Anthropic API key (see [Run it](#run-it)).
- **Search, categories, open-now status and distances.** These are computed from the listing data, in UAE time.
- **The order sheet.** It writes a real WhatsApp message in Arabic (with an English copy for English speakers) and opens WhatsApp with the business's published number.
- **Counting.** Every search, listing view, WhatsApp chat and call is recorded and shown on the Impact screen.
- **The waitlist page** at https://hayyak.one/ is live and saves sign-ups to our Supabase database.
- **The research finding** in the README: of the 151 local businesses, we could find a website or Instagram page for only 22.

**Not yet real, or limited**

- **No orders have gone through Hayyak yet.** The Impact screen starts from zero. We chose not to fill it with sample numbers.
- **The live site is a web demo.** Hayyak is built as a mobile app; the website shows it inside a phone frame so it is quick to try. It reads the 178 listings from our Supabase database and records searches and contacts there.
- **Running it yourself without keys** serves the 178 listings from memory, and counts reset when the server restarts. With Supabase keys it reads and writes a real database.
- **AI search does not work without an Anthropic API key.** Running the app yourself needs your own key. The key is a server secret, so it is not in the repository. Without one, the Ask screen still works using keyword search, and the response says which was used (`"mode": "ai"` or `"mode": "keyword"`). The AI admin tool that drafts a listing from pasted text needs the key too.
- **WhatsApp is offered for every published mobile number.** Some of those numbers may not be on WhatsApp. The order sheet offers "Call instead" with the number for that case, and landline-only businesses get a Call button.
- **The demo video and social videos** are animated films built from real app screens, with a generated voiceover (ElevenLabs).
- **No partnership is claimed.** We have not yet had a business or organisation confirm a collaboration.

## How it works

```mermaid
flowchart LR
  V[Visitor's phone or browser] -->|browse, ask, order| A[Hayyak app<br>Expo Router, React Native]
  A -->|GET /api/listings| S[API routes<br>src/app/api]
  A -->|POST /api/search| S
  A -->|POST /api/track| S
  S -->|catalog and request| C[Claude<br>picks matches, gives reasons]
  S <-->|listings, events| D[(Supabase Postgres)]
  S -.->|no keys| M[In-memory store<br>178 researched listings]
  A -->|pre-written Arabic message| W[WhatsApp or phone call<br>to the business]
  T[Team admin page] -->|add, edit, permissions| S
```

1. The app loads the listings from `/api/listings` and keeps a copy on the device, so it still opens when the signal drops in the desert.
2. A visitor browses by category or asks in plain words. `/api/search` sends the catalog and the request to Claude, which returns matching listing ids with a one-line reason in English and Arabic. If the AI is unavailable, keyword search answers instead.
3. Local, independent businesses are always listed first. Hotels and chains appear underneath as "Also nearby".
4. The visitor picks what they want in the order sheet. Hayyak writes the message and opens WhatsApp, or offers a call for landlines and directions where there is no number.
5. Each chat and call is sent to `/api/track`, so we can measure whether Hayyak brings businesses customers.

### How the data is structured

The database has three tables, defined in [`supabase/schema.sql`](supabase/schema.sql). Row level security is on for all of them, and only the server can read or change listings and events.

| Table | What it holds |
|---|---|
| `listings` | One row per business: name, description, offers, area, hours, price note and delivery areas in English and Arabic; category; kind (`local` or `mainstream`); location; phone and WhatsApp; photo fields and `photo_permission`. |
| `events` | One row per action: type (`visit`, `search`, `listing_view`, `whatsapp_tap`, `call_tap`, `update_request_tap`), listing, search text, language and an anonymous session id. No names, numbers or accounts. |
| `waitlist` | Sign-ups from https://hayyak.one/. Visitors can add a row but cannot read the table. |

## Run it

**Please download the Expo Go app on your phone first, and judge Hayyak as the native mobile app.** Hayyak is built for phones. The native app is the real experience, and it takes about two minutes to start.

1. **Download Expo Go** on your phone (free on the App Store and Google Play). It is required to open the app.
2. Make sure you have **Node.js** on your computer, and that your phone and computer are on the same Wi-Fi.
3. Run these commands:

```bash
git clone https://github.com/omtoc/hayyak.git
cd hayyak
npm install
npx expo start
```

4. **Scan the QR code** it shows: with the Camera app on iPhone, or inside Expo Go on Android. Hayyak opens on your phone.

> **AI search does not work without an Anthropic API key.** The key is a server secret, so it is not in this repository. Without it, the Ask screen falls back to plain keyword search. To turn the AI on, copy `.env.example` to `.env`, set `ANTHROPIC_API_KEY=` to your own key, and restart `npx expo start`.

Things to try:

- **Ask** "Emirati breakfast for six, we're camping near Moreeb", in English or Arabic.
- Open a listing, tap **Order**, choose items and see the WhatsApp message it writes.
- Switch the language to Arabic. The whole app turns right-to-left.
- Open **Impact** after a few searches and taps to see them counted.

The web demo is a limited preview for when you cannot run the app. Please do not judge Hayyak by it.

The app runs without any keys, using the 178 listings built into the code. To use a real database as well, set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in `.env` after running `supabase/schema.sql` in your Supabase project. Deployment steps are in [docs/DETAILS.md](docs/DETAILS.md).

### Where the code is

| Part | Files |
|---|---|
| Screens | [`src/app/`](src/app): home, ask, saved and impact tabs; category, listing, search and admin pages |
| API routes | [`src/app/api/`](src/app/api): `listings`, `listing`, `search`, `track`, `impact`, and `admin/*` |
| AI search and listing drafts | [`src/server/ai.ts`](src/server/ai.ts) |
| Keyword search fallback | [`src/server/keyword-search.ts`](src/server/keyword-search.ts) |
| Database and in-memory store | [`src/server/store.ts`](src/server/store.ts) |
| Photo permission gate | [`src/server/public.ts`](src/server/public.ts) |
| Order message | [`src/lib/order.ts`](src/lib/order.ts), [`src/components/order-sheet.tsx`](src/components/order-sheet.tsx) |
| Open-now status | [`src/lib/open.ts`](src/lib/open.ts) |
| Offline copy of the listings | [`src/lib/listings.ts`](src/lib/listings.ts) |
| The researched businesses | [`src/data/seed.ts`](src/data/seed.ts), [`src/data/seed-dhafra.ts`](src/data/seed-dhafra.ts) |

Built with Expo SDK 58, Expo Router, React Native Web, Supabase Postgres and Claude through the Anthropic SDK.

## What is new

- **Local businesses first, by design.** Search results put independent Al Dhafra businesses above hotels and chains every time. The ranking is in [`src/app/api/search+api.ts`](src/app/api/search+api.ts).
- **The order is written in the owner's language.** A visitor who speaks no Arabic can send a clear, polite Arabic order with items, group size, day and delivery or pick-up. See `composeOrder` in [`src/lib/order.ts`](src/lib/order.ts).
- **Nothing for the business to install.** Orders arrive on the WhatsApp or phone they already use. There is no commission and no new app to learn, which matters for family kitchens and farms.
- **Asking in plain words, in Arabic or English.** The AI reads the whole catalog and explains each match in both languages. It is told to use only facts in the listing and never to promise prices or delivery that are not written there. See `SEARCH_SYSTEM` in [`src/server/ai.ts`](src/server/ai.ts).
- **Honest by default.** Unconfirmed listings are labelled, owners can ask for changes or removal, and a business's own photo stays on the server until it gives permission.
- **Impact is measured, not estimated.** Every chat and call is counted per business, so the claim "Hayyak brings local businesses customers" can be checked with real numbers.
- **Built for weak signal.** The listings are saved on the device, so the app opens at a desert camp with no coverage.

## What comes next

Between now and the final event we plan to:

- **Run an awareness campaign** to bring visitors onto the waitlist at https://hayyak.one/, using the social videos in [`media/social/`](media/social).
- **Publish Hayyak on the App Store and Google Play**, so visitors can install it before they travel. We already have developer accounts for both stores, and we expect to have the app on the App Store before the event.
- **Confirm listings with the owners**, starting with the businesses nearest the festival.

## How we built it

The work is spread across the commit history from 9 to 19 December 2026: the first working app, then the research and import of the 178 businesses, then the order sheet, categories by area, Arabic and English, the demo video, and the waitlist page.
