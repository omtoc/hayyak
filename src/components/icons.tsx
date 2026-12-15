import Svg, { Circle, Defs, Ellipse, Path, RadialGradient, Stop } from 'react-native-svg';

import { G } from '@/constants/theme';
import { PH, WA_PATH } from './icon-paths';

export type IconName = keyof typeof PH;

/** Phosphor icon (256 grid). `flip` mirrors it for RTL arrows. */
export function Icon({ name, size = 22, color = G.ink, flip }: { name: IconName; size?: number; color?: string; flip?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 256 256" style={flip ? { transform: [{ scaleX: -1 }] } : undefined}>
      {PH[name].map((d) => (
        <Path key={d} d={d} fill={color} />
      ))}
    </Svg>
  );
}

/** Official WhatsApp glyph (simple-icons), drawn in the button's ink colour. */
export function WhatsAppGlyph({ size = 22, color = G.ink }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={WA_PATH} fill={color} />
    </Svg>
  );
}

/** The Hayyak AI mark: a glossy sunset orb. */
export function Orb({ size = 24 }: { size?: number }) {
  // Every orb is identical, so one shared gradient id is safe and keeps server and client HTML equal.
  const id = 'hayyakOrbGradient';
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Defs>
        <RadialGradient id={id} cx="35%" cy="30%" r="80%">
          <Stop offset="0" stopColor="#FFE2B0" />
          <Stop offset="0.35" stopColor={G.grad[0]} />
          <Stop offset="0.7" stopColor={G.grad[1]} />
          <Stop offset="1" stopColor="#C9466E" />
        </RadialGradient>
      </Defs>
      <Circle cx="24" cy="24" r="21" fill={`url(#${id})`} />
      <Path d="M9 27c6 5 15 6 22 2s10-10 9-15c3 4 4 9 3 13-2 9-10 15-19 15S8 36 6 28z" fill="#FFFFFF" opacity={0.16} />
      <Ellipse cx="17" cy="14" rx="2.6" ry="4.2" transform="rotate(-30 17 14)" fill="#FFFFFF" opacity={0.55} />
    </Svg>
  );
}
