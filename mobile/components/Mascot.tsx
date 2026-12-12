import React from 'react';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';

export type Mood = 'happy' | 'cheer' | 'sleepy';

/** Lando, the LandHere mascot: a kid with a backpack. Pure SVG, decorative (hidden from screen readers). */
export function Mascot({ size = 96, mood = 'happy' }: { size?: number; mood?: Mood }) {
  const skin = '#F2C4A0'; const shirt = '#A4133C'; const pack = '#2563EB'; const dark = '#2B2226';
  const up = mood === 'cheer';
  return (
    <Svg width={size} height={(size * 140) / 120} viewBox="0 0 120 140" accessibilityElementsHidden importantForAccessibility="no">
      {/* backpack behind the body */}
      <Rect x="30" y="58" width="60" height="50" rx="16" fill={pack} />
      <Rect x="40" y="52" width="40" height="14" rx="7" fill="#1D4ED8" />
      {/* legs + shoes */}
      <Rect x="46" y="104" width="11" height="24" rx="5" fill="#334155" />
      <Rect x="63" y="104" width="11" height="24" rx="5" fill="#334155" />
      <Ellipse cx="49" cy="130" rx="10" ry="5" fill={dark} />
      <Ellipse cx="71" cy="130" rx="10" ry="5" fill={dark} />
      {/* arms */}
      <Path d={up ? 'M40 72 L22 48' : 'M40 72 L28 94'} stroke={skin} strokeWidth="9" strokeLinecap="round" />
      <Path d={up ? 'M80 72 L98 48' : 'M80 72 L92 94'} stroke={skin} strokeWidth="9" strokeLinecap="round" />
      {/* body + straps */}
      <Rect x="38" y="62" width="44" height="48" rx="14" fill={shirt} />
      <Path d="M46 63 L46 100 M74 63 L74 100" stroke={pack} strokeWidth="5" strokeLinecap="round" />
      {/* head + hair */}
      <Circle cx="60" cy="38" r="26" fill={skin} />
      <Path d="M34 36 C34 14 86 14 86 36 C78 26 66 22 52 26 C44 28 38 32 34 36 Z" fill={dark} />
      {/* face */}
      {mood === 'sleepy' ? (
        <Path d="M46 40 L54 40 M66 40 L74 40" stroke={dark} strokeWidth="3" strokeLinecap="round" />
      ) : up ? (
        <Path d="M45 41 Q50 35 55 41 M65 41 Q70 35 75 41" stroke={dark} strokeWidth="3" strokeLinecap="round" fill="none" />
      ) : (
        <>
          <Circle cx="50" cy="40" r="3.5" fill={dark} />
          <Circle cx="70" cy="40" r="3.5" fill={dark} />
        </>
      )}
      <Circle cx="43" cy="48" r="4" fill="#F09A8A" opacity={0.6} />
      <Circle cx="77" cy="48" r="4" fill="#F09A8A" opacity={0.6} />
      <Path d={mood === 'sleepy' ? 'M54 52 L66 52' : up ? 'M50 49 Q60 62 70 49 Z' : 'M52 50 Q60 57 68 50'} stroke={dark} strokeWidth="3" strokeLinecap="round" fill={up ? '#fff' : 'none'} />
    </Svg>
  );
}
