import { isAdmin, unauthorized } from '@/server/auth';
import { getStore } from '@/server/store';

export async function GET(request: Request) {
  if (!isAdmin(request)) return unauthorized();
  return Response.json(await getStore().stats());
}
