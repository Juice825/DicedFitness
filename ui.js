// Shared UI pieces for Diced. Presentational only: no app state or Firebase here.
import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, Pressable, Animated, Easing, AccessibilityInfo, ActivityIndicator, StyleSheet,
} from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import Svg, { Circle, Defs, Path, Pattern, Rect } from 'react-native-svg';
import { C, F, R } from './theme';

export const useReducedMotion = () => {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then(v => { if (alive) setReduced(!!v); }).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => { alive = false; sub?.remove?.(); };
  }, []);
  return reduced;
};

// ---------- Type ----------
const TYPE = {
  title: { fontFamily: F.tag, fontSize: 32, lineHeight: 40, color: C.text },
  heading: { fontFamily: F.bold, fontSize: 19, lineHeight: 24, color: C.text },
  strong: { fontFamily: F.bold, fontSize: 16, lineHeight: 21, color: C.text },
  body: { fontFamily: F.body, fontSize: 15, lineHeight: 21, color: C.text },
  small: { fontFamily: F.body, fontSize: 13, lineHeight: 18, color: C.muted },
};
export const T = ({ v = 'body', color, center, style, ...rest }) => (
  <Text {...rest} style={[TYPE[v], color && { color }, center && { textAlign: 'center' }, style]} />
);

export const Icon = ({ name, size = 22, color = C.text }) => (
  <MaterialCommunityIcons name={name} size={size} color={color} />
);

// ---------- Graffiti ----------
// Lettering with a fat outline and a drop block, like a throw-up on a wall.
const RING = [[-1, 0], [1, 0], [0, -1], [0, 1], [-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]];
export const Tag = ({ children, size = 40, color = '#FFF', outline = C.ink, block, center, style, ...rest }) => {
  const w = Math.max(2, size * 0.06);
  const base = { fontFamily: F.tag, fontSize: size, lineHeight: size * 1.3, textAlign: center ? 'center' : 'left', paddingHorizontal: w * 2 };
  const layer = (key, x, y, c) => (
    <Text key={key} aria-hidden importantForAccessibility="no" accessibilityElementsHidden
      style={[base, { position: 'absolute', top: y, left: x, right: -x, color: c }]}>{children}</Text>
  );
  return (
    <View style={style}>
      {block && RING.map(([x, y], i) => layer(`b${i}`, x * w + w * 1.6, y * w + w * 1.6, block))}
      {RING.map(([x, y], i) => layer(`o${i}`, x * w, y * w, outline))}
      <Text {...rest} style={[base, { color }]}>{children}</Text>
    </View>
  );
};

// Faint bricks behind every screen.
export const BrickWall = () => (
  <View pointerEvents="none" style={StyleSheet.absoluteFill}>
    <Svg width="100%" height="100%">
      <Defs>
        <Pattern id="bricks" width={76} height={52} patternUnits="userSpaceOnUse">
          <Path d="M0 1H76M0 27H76M20 1V27M58 27V53" stroke={C.mortar} strokeWidth={2.5} fill="none" />
        </Pattern>
      </Defs>
      <Rect width="100%" height="100%" fill="url(#bricks)" />
    </Svg>
  </View>
);

const SPLAT = [[30, 34, 15], [52, 22, 6], [12, 16, 5], [56, 46, 4], [38, 60, 5], [10, 50, 3.5], [66, 32, 2.5], [22, 66, 2.5], [48, 6, 3]];
// Spray art tucked into a tray's corners, clear of the text in the middle.
export const SprayArt = ({ on, topOnly }) => {
  const [a, b, c] = ['#FF4FA3', '#19D3E6', '#FFE22E', '#8A3FFC', '#FF8A1F'].filter(x => x !== on);
  const corner = { position: 'absolute' };
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden', borderRadius: R.tray }]}>
      <Svg width={96} height={64} viewBox="0 0 96 64" style={[corner, { top: -4, left: -10 }]}>
        <Path d="M4 44C14 8 26 10 28 30S44 54 50 28 66 6 72 24 84 34 94 12" stroke={C.ink} strokeWidth={15} strokeLinecap="round" fill="none" />
        <Path d="M4 44C14 8 26 10 28 30S44 54 50 28 66 6 72 24 84 34 94 12" stroke={a} strokeWidth={8} strokeLinecap="round" fill="none" />
      </Svg>
      <Svg width={76} height={84} viewBox="0 0 76 84" style={[corner, { top: -6, right: -6 }]}>
        <Path d="M8 8L34 14 24 34 54 38 42 58 72 66" stroke={C.ink} strokeWidth={15} strokeLinejoin="round" strokeLinecap="round" fill="none" />
        <Path d="M8 8L34 14 24 34 54 38 42 58 72 66" stroke={b} strokeWidth={8} strokeLinejoin="round" strokeLinecap="round" fill="none" />
      </Svg>
      {!topOnly && (
        <>
          <Svg width={76} height={76} viewBox="0 0 76 76" style={[corner, { bottom: -14, left: -10 }]}>
            {SPLAT.map(([x, y, r], i) => <Circle key={i} cx={x} cy={y} r={r} fill={b} />)}
            <Path d="M30 40V72" stroke={b} strokeWidth={5} strokeLinecap="round" />
          </Svg>
          {/* Three-point crown, the classic tag flourish */}
          <Svg width={72} height={56} viewBox="0 0 72 56" style={[corner, { bottom: 6, right: 4, transform: [{ rotate: '-10deg' }] }]}>
            <Path d="M10 46L6 16 22 30 36 8 50 30 66 16 62 46Z" fill={c} stroke={C.ink} strokeWidth={5} strokeLinejoin="round" />
          </Svg>
        </>
      )}
    </View>
  );
};

// ---------- Dice ----------
const PIPS = {
  1: [[50, 50]],
  2: [[27, 27], [73, 73]],
  3: [[25, 25], [50, 50], [75, 75]],
  4: [[27, 27], [73, 27], [27, 73], [73, 73]],
  5: [[25, 25], [75, 25], [50, 50], [25, 75], [75, 75]],
  6: [[27, 24], [73, 24], [27, 50], [73, 50], [27, 76], [73, 76]],
};

export const Die = ({ value, size = 64, face = C.red, pip = '#FFF', rim = '#FFF' }) => {
  const rimW = rim ? Math.max(1.5, size * 0.055) : 0;
  const inner = size - rimW * 2;
  const dot = inner * 0.2;
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.25, backgroundColor: rim || face, padding: rimW }}>
      <View style={{ width: inner, height: inner, borderRadius: size * 0.2, backgroundColor: face }}>
        {(PIPS[value] || []).map(([x, y], i) => (
          <View key={i} style={{
            position: 'absolute', width: dot, height: dot, borderRadius: dot / 2, backgroundColor: pip,
            left: (x / 100) * inner - dot / 2, top: (y / 100) * inner - dot / 2,
          }} />
        ))}
      </View>
    </View>
  );
};

const TILTS = [-9, 7, -4, 10, -7];

// A die that tumbles while `rolling` is true, then lands at a fresh angle.
const TumblingDie = ({ value, size, rolling, index, reduced }) => {
  const deg = useRef(TILTS[index % TILTS.length]);
  const rot = useRef(new Animated.Value(deg.current)).current;
  const hop = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!rolling || reduced) return;
    const dir = index % 2 ? -1 : 1;
    const tilt = Math.random() * 24 - 12;
    deg.current = Math.round(deg.current / 360) * 360 + dir * 720 + tilt;
    const anim = Animated.parallel([
      Animated.timing(rot, {
        toValue: deg.current, duration: 1050 + index * 70, easing: Easing.out(Easing.cubic), useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.timing(hop, { toValue: -size * 0.6, duration: 260 + index * 40, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(hop, { toValue: 0, duration: 760, easing: Easing.bounce, useNativeDriver: true }),
      ]),
    ]);
    anim.start();
  }, [rolling, reduced]);

  const rotate = rot.interpolate({ inputRange: [0, 360], outputRange: ['0deg', '360deg'] });
  return (
    <Animated.View style={{ transform: [{ translateY: hop }, { rotate }] }}>
      <Die value={value} size={size} />
    </Animated.View>
  );
};

export const DiceRow = ({ values, size, rolling }) => {
  const reduced = useReducedMotion();
  return (
    <View accessible accessibilityLabel={rolling ? 'Rolling dice' : `Dice showing ${values.join(', ')}`}
      style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: size * 0.24 }}>
      {values.map((v, i) => (
        <TumblingDie key={i} index={i} value={v} size={size} rolling={rolling} reduced={reduced} />
      ))}
    </View>
  );
};

// Springs its children in when mounted. Give it a `key` to replay.
export const Pop = ({ children, style }) => {
  const scale = useRef(new Animated.Value(0.7)).current;
  const reduced = useReducedMotion();
  useEffect(() => {
    Animated.spring(scale, { toValue: 1, friction: 4, tension: 140, useNativeDriver: true }).start();
  }, []);
  return <Animated.View style={[style, { transform: [{ scale: reduced ? 1 : scale }] }]}>{children}</Animated.View>;
};

// One burst of pips for finishing a workout.
const BURST = ['#FF5FAB', '#19D3E6', '#BE95FF', '#FF9330', '#A4EE2F', '#FFFFFF'];
export const PipBurst = () => {
  const t = useRef(new Animated.Value(0)).current;
  const reduced = useReducedMotion();
  const bits = useRef(Array.from({ length: 28 }, (_, i) => {
    const angle = (i / 28) * Math.PI * 2 + Math.random() * 0.3;
    const reach = 90 + Math.random() * 130;
    return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach, s: 8 + Math.random() * 10, c: BURST[i % BURST.length] };
  })).current;
  useEffect(() => {
    Animated.timing(t, { toValue: 1, duration: 1300, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, []);
  if (reduced) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
      {bits.map((b, i) => (
        <Animated.View key={i} style={{
          position: 'absolute', width: b.s, height: b.s, borderRadius: b.s / 2, backgroundColor: b.c,
          opacity: t.interpolate({ inputRange: [0, 0.6, 1], outputRange: [1, 1, 0] }),
          transform: [
            { translateX: t.interpolate({ inputRange: [0, 1], outputRange: [0, b.x] }) },
            { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, b.y] }) },
          ],
        }} />
      ))}
    </View>
  );
};

// ---------- Controls ----------
const BUTTONS = {
  primary: { face: C.red, edge: C.redEdge, text: '#FFF' },
  light: { face: '#FFFFFF', edge: '#A78BDB', text: C.ink },
  quiet: { face: C.raised, edge: C.ink, text: '#FFF' },
};

// Thick-edged button that physically presses down.
export const PushButton = ({ label, icon, onPress, disabled, busy, kind = 'primary', style }) => {
  const b = BUTTONS[kind];
  return (
    <Pressable onPress={onPress} disabled={disabled || busy} style={style}
      accessibilityRole="button" accessibilityState={{ disabled: !!disabled, busy: !!busy }}>
      {({ pressed }) => {
        const down = pressed || disabled;
        return (
          <View style={{ paddingTop: down ? 5 : 0 }}>
            <View style={{ borderRadius: 20, backgroundColor: disabled ? C.surface : b.edge, paddingBottom: down ? 0 : 5 }}>
              <View style={{
                minHeight: 56, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 12, gap: 9,
                flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
                backgroundColor: disabled ? C.surface : b.face,
              }}>
                {busy ? <ActivityIndicator color={b.text} /> : (
                  <>
                    {icon && <Icon name={icon} size={23} color={disabled ? C.muted : b.text} />}
                    <T v="heading" center color={disabled ? C.muted : b.text} style={{ flexShrink: 1 }}>{label}</T>
                  </>
                )}
              </View>
            </View>
          </View>
        );
      }}
    </Pressable>
  );
};

export const Chip = ({ on, onPress, label, icon, color = '#FFFFFF', style }) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!on }}
    style={({ pressed }) => [{
      minHeight: 44, paddingHorizontal: 14, borderRadius: R.control, gap: 7,
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
      backgroundColor: on ? color : C.raised, opacity: pressed ? 0.75 : 1,
    }, style]}>
    {icon && <Icon name={icon} size={19} color={on ? C.ink : C.muted} />}
    <T style={{ fontFamily: on ? F.bold : F.body }} color={on ? C.ink : C.muted}>{label}</T>
  </Pressable>
);

// Pick one of a short list. Options are values or { value, label }.
export const Segments = ({ options, value, onChange, suffix = '' }) => (
  <View style={{ flexDirection: 'row', gap: 6 }}>
    {options.map(o => {
      const val = typeof o === 'object' ? o.value : o;
      return (
        <Chip key={val} on={value === val} onPress={() => onChange(val)}
          label={typeof o === 'object' ? o.label : `${o}${suffix}`} style={{ flex: 1, paddingHorizontal: 2 }} />
      );
    })}
  </View>
);

export const RangePicker = ({ min, max, setMin, setMax, options }) => (
  <View style={{ gap: 8 }}>
    <T v="small">At least</T>
    <Segments options={options} value={min} onChange={n => { setMin(n); if (n > max) setMax(n); }} />
    <T v="small">At most</T>
    <Segments options={options} value={max} onChange={n => { setMax(n); if (n < min) setMin(n); }} />
  </View>
);

export const IconButton = ({ icon, label, onPress, color = C.text, bg = C.surface }) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}
    style={({ pressed }) => ({
      width: 46, height: 46, borderRadius: R.control, backgroundColor: bg,
      alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1,
    })}>
    <Icon name={icon} size={25} color={color} />
  </Pressable>
);

export const TextButton = ({ label, onPress, color = C.muted, disabled, style }) => (
  <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" hitSlop={4}
    style={({ pressed }) => [{ minHeight: 44, justifyContent: 'center', alignItems: 'center', opacity: pressed ? 0.6 : 1 }, style]}>
    <T style={{ fontFamily: F.bold }} color={color}>{label}</T>
  </Pressable>
);

// ---------- Layout ----------
export const Header = ({ title, onBack }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 22 }}>
    <IconButton icon="chevron-left" label="Back" onPress={onBack} />
    <T v="title" accessibilityRole="header" style={{ flex: 1 }}>{title}</T>
  </View>
);

export const Panel = ({ children, style }) => (
  <View style={[{ backgroundColor: C.surface, borderRadius: R.panel, padding: 18 }, style]}>{children}</View>
);

export const Section = ({ title, note, children, style }) => (
  <View style={[{ marginBottom: 30 }, style]}>
    <T v="title" accessibilityRole="header" style={{ fontSize: 27, lineHeight: 34, marginBottom: note ? 2 : 10 }}>{title}</T>
    {note ? <T v="small" style={{ marginBottom: 12 }}>{note}</T> : null}
    {children}
  </View>
);

export const Bar = ({ value, color, track = C.raised, height = 10 }) => (
  <View style={{ height, borderRadius: height / 2, backgroundColor: track, overflow: 'hidden' }}>
    <View style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%`, height: '100%', borderRadius: height / 2, backgroundColor: color }} />
  </View>
);

export const Stat = ({ value, label, color = C.text, labelColor = C.muted }) => (
  <View style={{ flex: 1, alignItems: 'center' }}>
    <T color={color} style={{ fontFamily: F.black, fontSize: 24, lineHeight: 30 }}>{value}</T>
    <T v="small" color={labelColor}>{label}</T>
  </View>
);

export const TimerRing = ({ seconds, total, label, size = 190 }) => {
  const stroke = 14;
  const r = (size - stroke) / 2;
  const len = 2 * Math.PI * r;
  const left = total > 0 ? Math.max(0, Math.min(1, seconds / total)) : 0;
  return (
    <View accessible accessibilityLabel={`${label}, ${seconds} seconds left`}
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(23,8,51,0.2)" strokeWidth={stroke} fill="none" />
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={C.ink} strokeWidth={stroke} fill="none"
          strokeLinecap="round" strokeDasharray={`${len} ${len}`} strokeDashoffset={len * (1 - left)} />
      </Svg>
      <T v="heading" color={C.ink}>{label}</T>
      <T color={C.ink} style={{ fontFamily: F.black, fontSize: 64, lineHeight: 70 }}>{seconds}</T>
    </View>
  );
};
