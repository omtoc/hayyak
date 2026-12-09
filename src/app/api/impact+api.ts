import { getStore } from '@/server/store';

/** Public aggregate numbers for the "proof it works" screen. No personal data. */
export async function GET() {
  const s = await getStore().stats();
  return Response.json({
    visitors: s.visitors,
    searches: s.searches,
    whatsapp_taps: s.whatsapp_taps,
    local_taps: s.local_taps,
    sellers_reached: s.perListing.filter((l) => l.kind === 'local' && l.whatsapp_taps > 0).length,
  });
}
