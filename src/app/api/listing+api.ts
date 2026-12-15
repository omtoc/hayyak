import { publicListing } from '@/server/public';
import { getStore } from '@/server/store';

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get('id');
  if (!id) return Response.json({ error: 'missing id' }, { status: 400 });
  const listing = await getStore().getListing(id);
  if (!listing || !listing.active) return Response.json({ error: 'not found' }, { status: 404 });
  return Response.json({ listing: publicListing(listing) });
}
