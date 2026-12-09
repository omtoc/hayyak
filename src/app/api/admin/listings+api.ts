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
  if (!body.name_en || !body.name_ar || !body.category || !/^\d{8,15}$/.test(body.whatsapp ?? '')) {
    return Response.json({ error: 'name (EN and AR), category and a WhatsApp number (digits only) are required' }, { status: 400 });
  }
  const listing = await getStore().upsertListing(body);
  return Response.json({ listing });
}
