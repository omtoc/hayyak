import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

/**
 * Root HTML for the web build (runs on the server only).
 * The page-level styling that React Native styles can't express lives here: the desktop stage,
 * keyboard focus rings, reduced motion and the background that shows before the app paints.
 */
const CSS = `
:root { --app-h: 100dvh; color-scheme: light; }
html, body { background: #ECE8E2; }
body {
  -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; text-rendering: optimizeLegibility;
  overscroll-behavior: none; -webkit-tap-highlight-color: transparent;
}
::selection { background: rgba(240, 127, 94, 0.32); }
* { scrollbar-width: none; }
*::-webkit-scrollbar { display: none; }
[role="button"], [role="tab"], a, button, input, textarea { outline: none; }
[role="button"]:focus-visible, [role="tab"]:focus-visible, a:focus-visible, button:focus-visible {
  outline: 2px solid #D9692E; outline-offset: 3px;
}
input::placeholder, textarea::placeholder { opacity: 1; }
img { -webkit-user-drag: none; user-select: none; }

/* Phones and tablets: the app fills the screen. The aside only exists on wide screens. */
#stage-aside { display: none; }

/* Wide screens: present the app as a phone on a warm stage, with a short introduction beside it. */
@media (min-width: 900px) {
  :root { --app-h: min(880px, calc(100dvh - 72px)); }
  #stage {
    flex-direction: row; align-items: center; justify-content: center; gap: clamp(48px, 7vw, 112px); padding: 36px;
    background:
      radial-gradient(1100px 680px at 8% -10%, #F8E6CC 0%, rgba(248, 230, 204, 0) 62%),
      radial-gradient(900px 620px at 104% 108%, #F4CFC9 0%, rgba(244, 207, 201, 0) 58%),
      #ECE8E2;
  }
  #stage-aside { display: flex; }
  #app-frame {
    flex: none; width: 412px; height: var(--app-h); border-radius: 54px; overflow: hidden; isolation: isolate;
    box-shadow:
      0 0 0 11px #17140F, 0 0 0 12.5px #4A4136,
      0 60px 100px -34px rgba(23, 20, 15, 0.55), 0 34px 60px -34px rgba(232, 103, 126, 0.4);
  }
}

/* Desk tools (the team admin) use the whole window instead of the phone frame. */
@media (min-width: 900px) {
  html[data-wide] { --app-h: 100dvh; }
  html[data-wide] #stage { flex-direction: column; align-items: stretch; gap: 0; padding: 0; background: #ECE8E2; }
  html[data-wide] #stage-aside { display: none; }
  html[data-wide] #app-frame { flex: 1; width: 100%; height: auto; border-radius: 0; box-shadow: none; }
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important; animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important; scroll-behavior: auto !important;
  }
}
`;

export default function Root({ children, pathname }: PropsWithChildren<{ pathname?: string }>) {
  const { headNodes, bodyNodes, htmlAttributes, bodyAttributes } = useServerDocumentContext();
  // Set on the server so the admin never flashes inside the phone frame; the page keeps it in sync after that.
  const wide = pathname?.startsWith('/admin') ? { 'data-wide': '1' } : null;
  return (
    <html lang="en" dir="ltr" {...htmlAttributes} {...wide}>
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#ECE8E2" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-title" content="Hayyak" />
        <meta name="format-detection" content="telephone=no" />
        {/* Google's photo server refuses (HTTP 429) image requests that name another site as the referrer,
            so business photos hosted there only load when the page sends none. It also keeps visitors' pages private from the sites we link to. */}
        <meta name="referrer" content="no-referrer" />
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: CSS }} />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
