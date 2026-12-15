import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { z } from 'zod';

import type { Listing, ListingDraft } from '@/data/types';

const MODEL = 'claude-opus-5-5';

export const aiEnabled = () => Boolean(process.env.ANTHROPIC_API_KEY);

let client: Anthropic | undefined;
const getClient = () => (client ??= new Anthropic());

// ---------- Visitor search ----------

const SearchResult = z.object({
  matches: z.array(
    z.object({
      id: z.string(),
      reason_en: z.string(),
      reason_ar: z.string(),
    }),
  ),
});

const SEARCH_SYSTEM = `You are the search engine of Hayyak, a bilingual discovery app that helps visitors to Al Dhafra (Liwa, Mezaira'a, Tal Moreeb, Madinat Zayed) find local businesses: restaurants and cafés, date shops and farms, beekeepers, camp supplies, caravan and tent rental, tyre repair, desert stays and tours.

You get a catalog of listings and a visitor request in Arabic or English. Return the listings that genuinely fit the request, best first, at most 8. Use only ids from the catalog. Prefer listings that match the food or product asked for, the area, group size and whether they deliver to camps when the visitor is camping. Leave out listings that do not fit; an empty list is fine.

For each match, write one short sentence on why it fits, in English (reason_en) and in natural Gulf-friendly Modern Standard Arabic (reason_ar). Mention concrete details from the listing (dish, hours, delivery, area, distance from Tal Moreeb when it matters). Never invent facts that are not in the listing; most listings come from public sources and are not yet confirmed by the business, so do not promise prices, menus or delivery beyond what is written.`;

function compactListing(l: Listing) {
  return {
    id: l.id,
    kind: l.kind,
    category: l.category,
    name: l.name_en,
    name_ar: l.name_ar,
    area: l.area_en,
    offers: l.offers_en,
    description: l.description_en,
    delivers_to_camps: l.delivers_to_camps,
    delivery: l.delivery_areas_en,
    lat: l.lat,
    lng: l.lng,
    has_whatsapp: Boolean(l.whatsapp),
    has_phone: Boolean(l.phone),
    price: l.price_note_en,
    hours: l.hours_en,
    tags: l.tags,
  };
}

export async function aiSearch(query: string, listings: Listing[]) {
  // The catalog is small (tens to a few hundred listings), so it fits in one prompt.
  // It comes first and is cached, so repeated searches only pay for the query.
  const catalog = JSON.stringify(listings.map(compactListing));
  const response = await getClient().beta.messages.parse({
    model: MODEL,
    max_tokens: 4000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'low', format: betaZodOutputFormat(SearchResult) },
    system: SEARCH_SYSTEM,
    messages: [
      {
        role: 'user',
        content: [
          { type: 'text', text: `<catalog>\n${catalog}\n</catalog>`, cache_control: { type: 'ephemeral' } },
          { type: 'text', text: `<visitor_request>\n${query.slice(0, 500)}\n</visitor_request>` },
        ],
      },
    ],
  });
  if (response.stop_reason === 'refusal' || !response.parsed_output) return null;
  const ids = new Set(listings.map((l) => l.id));
  return response.parsed_output.matches.filter((m) => ids.has(m.id));
}

// ---------- Admin: draft a listing from pasted text ----------

const DraftSchema = z.object({
  kind: z.enum(['local', 'mainstream']),
  category: z.enum(['food', 'farms', 'experiences', 'camp', 'souvenirs']),
  name_en: z.string(),
  name_ar: z.string(),
  description_en: z.string(),
  description_ar: z.string(),
  area_en: z.string(),
  area_ar: z.string(),
  offers_en: z.array(z.string()),
  offers_ar: z.array(z.string()),
  price_note_en: z.string(),
  price_note_ar: z.string(),
  hours_en: z.string(),
  hours_ar: z.string(),
  delivers_to_camps: z.boolean(),
  delivery_areas_en: z.string(),
  delivery_areas_ar: z.string(),
  whatsapp: z.string(),
  instagram: z.string(),
  tags: z.array(z.string()),
  missing_info: z.array(z.string()),
});

const DRAFT_SYSTEM = `You help the Hayyak team turn a local Al Dhafra seller's Instagram bio, WhatsApp message or menu into a clean bilingual listing.

Rules:
- Use only facts present in the text. If something is not stated, leave the field as an empty string (or false / empty list) and add a short note to missing_info, e.g. "delivery to camps not mentioned".
- Write name, description, offers, area, price, hours and delivery areas in both English and Arabic. Keep the seller's own Arabic names for dishes and products. Descriptions: one or two short, warm, factual sentences.
- whatsapp: digits only in international format (UAE numbers start with 971; convert 05X... to 9715X...). Empty if not given.
- kind is "local" for independent Al Dhafra businesses: home kitchens, family farms, makers, performers and independent restaurants, cafés and shops; "mainstream" only for chains, hotels and operators based outside Al Dhafra.
- tags: 4 to 8 lowercase English search keywords a visitor might type (dishes, products, occasions).`;

export async function aiDraftListing(raw: string) {
  const response = await getClient().beta.messages.parse({
    model: MODEL,
    max_tokens: 8000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'medium', format: betaZodOutputFormat(DraftSchema) },
    system: DRAFT_SYSTEM,
    messages: [{ role: 'user', content: `<seller_text>\n${raw.slice(0, 8000)}\n</seller_text>` }],
  });
  if (response.stop_reason === 'refusal' || !response.parsed_output) return null;
  const { missing_info, ...rest } = response.parsed_output;
  const draft: Partial<ListingDraft> = { ...rest, active: true };
  return { draft, missing_info };
}
