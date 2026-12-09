/** Very small shared-secret gate for the internal admin page. Set ADMIN_KEY on the server. */
export function isAdmin(request: Request) {
  const expected = process.env.ADMIN_KEY ?? (process.env.NODE_ENV !== 'production' ? 'hayyak-dev' : undefined);
  if (!expected) return false;
  return request.headers.get('x-admin-key') === expected;
}

export const unauthorized = () => Response.json({ error: 'unauthorized' }, { status: 401 });
