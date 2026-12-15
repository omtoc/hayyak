import type { EventType, TrackEvent } from '@/data/types';
import { getStore } from '@/server/store';

const TYPES: EventType[] = ['whatsapp_tap', 'call_tap', 'listing_view', 'search', 'update_request_tap', 'visit'];

export async function POST(request: Request) {
  const body = (await request.json()) as Partial<TrackEvent>;
  if (!body.type || !TYPES.includes(body.type) || !body.session_id) {
    return Response.json({ error: 'bad event' }, { status: 400 });
  }
  await getStore().track({
    type: body.type,
    listing_id: body.listing_id,
    query: body.query,
    session_id: String(body.session_id),
    lang: body.lang,
  });
  return Response.json({ ok: true });
}
