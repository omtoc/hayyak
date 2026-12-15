/** Golden Hour design tokens. */
export const G = {
  bg: '#ECE8E2',
  ink: '#17140F',
  ink2: '#2C261F',
  card: '#FFFFFF',
  muted: '#6D655B',
  /** Small meta text on light surfaces: dark enough to read at 12px. */
  soft: '#7A7166',
  /** Hints on dark surfaces and decorative text only. */
  faint: '#A39A8E',
  cream: '#F3EEE7',
  line: '#DDD6CC',
  dot: '#D9692E',
  green: '#3BB273',
  glass: 'rgba(23,20,15,0.28)',
  navBg: 'rgba(23,20,15,0.94)',
  /** Sunset gradient stops (orange → coral → pink), used at a 120° angle. */
  grad: ['#F7A64E', '#F07F5E', '#E8677E'] as const,
  gradLocations: [0, 0.55, 1] as const,
};

/** Legacy palette names, kept so admin and older screens keep compiling. */
export const C = {
  bg: G.bg,
  card: G.card,
  text: G.ink,
  muted: G.muted,
  border: G.line,
  primary: '#C8562E',
  primarySoft: '#F8E2D6',
  whatsapp: '#1FA855',
  local: '#2F6B3B',
  localSoft: '#E3F0E1',
};

export const R = { card: 36, tile: 26, pill: 999 };

/** Phone-shaped column; on wide web screens the app stays centred at this width. */
export const MaxContentWidth = 520;
