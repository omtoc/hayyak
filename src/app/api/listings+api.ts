import { publicListing } from '@/server/public';
import { getStore } from '@/server/store';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const category = url.searchParams.get('category');
  let listings = await getStore().listListings();
  if (category) listings = listings.filter((l) => l.category === category);
  // Local sellers always first.
  listings.sort((a, b) => (a.kind === b.kind ? 0 : a.kind === 'local' ? -1 : 1));
  return Response.json({ listings: listings.map(publicListing) });
}
