import { aiDraftListing, aiEnabled } from '@/server/ai';
import { isAdmin, unauthorized } from '@/server/auth';

export async function POST(request: Request) {
  if (!isAdmin(request)) return unauthorized();
  if (!aiEnabled()) return Response.json({ error: 'AI is not configured (set ANTHROPIC_API_KEY)' }, { status: 503 });
  const { text } = (await request.json()) as { text?: string };
  if (!text?.trim()) return Response.json({ error: 'paste some text first' }, { status: 400 });
  const result = await aiDraftListing(text);
  if (!result) return Response.json({ error: 'could not draft this listing' }, { status: 422 });
  return Response.json(result);
}
