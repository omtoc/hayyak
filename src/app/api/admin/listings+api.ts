import type { ListingDraft } from '@/data/types';
import { isAdmin, unauthorized } from '@/server/auth';
import { getStore } from '@/server/store';

export async function GET(request: Request) {
  if (!isAdmin(request)) return unauthorized();
  return Response.json({ listings: await getStore().listListings({ includeInactive: true }) });
}

export async function POST(request: Request) {
  if (!isAdmin(request)) return unauthorized();
  const body = (await request.json()) as ListingDraft & { id?: string };
  const digits = (v?: string) => !v || /^\d{8,15}$/.test(v);
  if (!body.name_en || !body.name_ar || !body.category) {
    return Response.json({ error: 'Name (EN and AR) and category are required' }, { status: 400 });
  }
  if (!digits(body.whatsapp) || !digits(body.phone)) {
    return Response.json({ error: 'WhatsApp and phone must be digits only in international format, e.g. 9715XXXXXXXX' }, { status: 400 });
  }
  const listing = await getStore().upsertListing(body);
  return Response.json({ listing });
}
