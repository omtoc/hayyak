# Hayyak · حيّاك

A bilingual (Arabic/English) discovery app that helps visitors to Al Dhafra find and order from local sellers: home kitchens, family date farms, beekeepers, camp services, folk performers and small makers. Built for the Tatweer Hackathon, Edition 2, Track 2: Community.

- **Ask in plain words** ("Emirati breakfast for 6, we're camping near Moreeb") and AI picks matching local listings, with a one-line reason in both languages.
- **Browse categories**: Food, Farms & Dates, Experiences, Camp Services, Souvenirs.
- **Local sellers always first**; mainstream places only appear underneath as "Also nearby", so searches are never empty.
- **One-tap WhatsApp order** with a ready-made message. Every tap is counted.
- **Impact screen** (`/impact`) with visitors, searches and WhatsApp taps to local sellers.
- **Internal admin** (`/admin`): paste a seller's Instagram bio, WhatsApp message or menu and AI drafts the listing in Arabic and English for the team to check and save. Shows per-seller views and taps.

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
cp .env.example .env   # optional: everything works without keys using demo data + keyword search
npx expo start --web
```

Admin key in development defaults to `hayyak-dev` when `ADMIN_KEY` is unset (production requires `ADMIN_KEY`).

## Deploy (web, for judges)

```bash
npx expo export --platform web
npx eas-cli@latest deploy --prod
```

Set `ANTHROPIC_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` and `ADMIN_KEY` as EAS Hosting environment variables.

## Data and privacy

- Demo listings in `src/data/seed.ts` are placeholders marked "(sample)" with a dummy WhatsApp number. They are not real sellers.
- Only sellers who agreed to be listed are added. Tap counting stores an anonymous per-launch id, never phone numbers or names of visitors.

## License

MIT
