// Diced Fitness — React Native (migrated from dice_fitness_v5.jsx)
import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View, Pressable, ScrollView, TextInput, SafeAreaView, KeyboardAvoidingView,
  Platform, Alert, ActivityIndicator, StatusBar as NativeStatusBar,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { Rubik_500Medium } from '@expo-google-fonts/rubik/500Medium';
import { Rubik_700Bold } from '@expo-google-fonts/rubik/700Bold';
import { Rubik_900Black } from '@expo-google-fonts/rubik/900Black';
import { SedgwickAveDisplay_400Regular } from '@expo-google-fonts/sedgwick-ave-display/400Regular';
import { C, F, R, GROUP_COLORS, callRoll } from './theme';
import {
  T, Tag, BrickWall, SprayArt, Icon, Die, DiceRow, Pop, PipBurst, PushButton, Chip, Segments, RangePicker,
  IconButton, TextButton, Header, Panel, Section, Bar, Stat, TimerRing,
} from './ui';
import { auth, db } from './firebase';
import {
  onAuthStateChanged, signInWithEmailAndPassword,
  createUserWithEmailAndPassword, signOut,
  EmailAuthProvider, reauthenticateWithCredential,
  sendPasswordResetEmail,
} from 'firebase/auth';
import {
  collection, doc, addDoc, setDoc, deleteDoc, getDoc,
  getDocs, orderBy, query, serverTimestamp, increment, updateDoc, runTransaction,
} from 'firebase/firestore';

// ============================================================
// BODY PART CONFIG
// ============================================================
const BODY_PART_CONFIG = [
  { id:"chest", label:"Chest", icon:"💪", color:GROUP_COLORS.chest, subs:[
    { id:"upper_chest", label:"Upper Chest" }, { id:"mid_chest", label:"Mid Chest" },
    { id:"lower_chest", label:"Lower Chest" }, { id:"inner_chest", label:"Inner Chest" },
  ]},
  { id:"back", label:"Back", icon:"🔙", color:GROUP_COLORS.back, subs:[
    { id:"lats", label:"Lats" }, { id:"rhomboids", label:"Rhomboids" }, { id:"lower_back", label:"Lower Back" },
  ]},
  { id:"shoulders", label:"Shoulders", icon:"🏔️", color:GROUP_COLORS.shoulders, subs:[
    { id:"front_delts", label:"Front Delts" }, { id:"lateral_delts", label:"Lateral Delts" },
    { id:"rear_delts", label:"Rear Delts" }, { id:"traps", label:"Traps" },
  ]},
  { id:"arms", label:"Arms", icon:"💪", color:GROUP_COLORS.arms, subs:[
    { id:"biceps", label:"Biceps" }, { id:"triceps", label:"Triceps" }, { id:"forearms", label:"Forearms" },
  ]},
  { id:"legs", label:"Legs", icon:"🦵", color:GROUP_COLORS.legs, subs:[
    { id:"quads", label:"Quads" }, { id:"hamstrings", label:"Hamstrings" },
    { id:"glutes", label:"Glutes" }, { id:"calves", label:"Calves" }, { id:"inner_thigh", label:"Inner Thigh" },
  ]},
  { id:"core", label:"Core", icon:"🔥", color:GROUP_COLORS.core, subs:[
    { id:"upper_abs", label:"Upper Abs" }, { id:"lower_abs", label:"Lower Abs" },
    { id:"obliques", label:"Obliques" }, { id:"deep_core", label:"Deep Core" },
  ]},
];

const STRENGTH_SPLITS = [
  { id:'push',   label:'Push',      tagline:'Chest, front and side delts, triceps' },
  { id:'pull',   label:'Pull',      tagline:'Back, rear delts, biceps, forearms' },
  { id:'legs',   label:'Legs',      tagline:'Quads, hamstrings, glutes, calves, inner thigh' },
  { id:'upper',  label:'Upper',     tagline:'Chest, back, shoulders, arms' },
  { id:'lower',  label:'Lower',     tagline:'Legs and core' },
  { id:'arms',   label:'Arms',      tagline:'Biceps, triceps, forearms' },
  { id:'core',   label:'Core',      tagline:'Abs, obliques, deep core' },
  { id:'full',   label:'Full body', tagline:'Hit everything' },
  { id:'custom', label:'Custom',    tagline:'Choose your own muscles below' },
];

const SPLIT_SUBS = {
  push:  { chest:['upper_chest','mid_chest','lower_chest','inner_chest'], shoulders:['front_delts','lateral_delts'], arms:['triceps'] },
  pull:  { back:['lats','rhomboids','lower_back'], shoulders:['rear_delts','traps'], arms:['biceps','forearms'] },
  legs:  { legs:['quads','hamstrings','glutes','calves','inner_thigh'] },
  upper: { chest:['upper_chest','mid_chest','lower_chest','inner_chest'], back:['lats','rhomboids','lower_back'], shoulders:['front_delts','lateral_delts','rear_delts','traps'], arms:['biceps','triceps','forearms'] },
  lower: { legs:['quads','hamstrings','glutes','calves','inner_thigh'], core:['upper_abs','lower_abs','obliques','deep_core'] },
  arms:  { arms:['biceps','triceps','forearms'] },
  core:  { core:['upper_abs','lower_abs','obliques','deep_core'] },
  full:  { chest:['upper_chest','mid_chest','lower_chest','inner_chest'], back:['lats','rhomboids','lower_back'], shoulders:['front_delts','lateral_delts','rear_delts','traps'], arms:['biceps','triceps','forearms'], legs:['quads','hamstrings','glutes','calves','inner_thigh'], core:['upper_abs','lower_abs','obliques','deep_core'] },
};

// Icons are MaterialCommunityIcons names. Labels are matched against gym equipment
// in Firestore (see saveWorkoutToFirestore), so don't reword them.
const EQUIP = [
  { id:"dumbbells",          label:"Dumbbells",     icon:"dumbbell" },
  { id:"barbell",            label:"Barbell",       icon:"weight-lifter" },
  { id:"functional_trainer", label:"Cable Machine", icon:"cable-data" },
  { id:"smith_machine",      label:"Smith Machine", icon:"human-handsup" },
  { id:"kettlebell",         label:"Kettlebell",    icon:"kettlebell" },
  { id:"bands",              label:"Bands",         icon:"sine-wave" },
  { id:"bodyweight",         label:"Bodyweight",    icon:"gymnastics" },
];

// ============================================================
// HIIT EXERCISE POOL
// ============================================================
const HIIT_CATEGORIES = [
  { id: "no_machine", label: "No Machine", icon: "gymnastics" },
  { id: "outdoor_run", label: "Outdoor Run", icon: "pine-tree" },
  { id: "treadmill", label: "Treadmill", icon: "run-fast" },
  { id: "elliptical", label: "Elliptical", icon: "ski-cross-country" },
  { id: "rower", label: "Rower", icon: "rowing" },
  { id: "bike", label: "Bike", icon: "bike" },
  { id: "stairmaster", label: "Stairmaster", icon: "stairs-up" },
  { id: "battle_ropes", label: "Battle Ropes", icon: "sine-wave" },
  { id: "kettlebell", label: "Kettlebell", icon: "kettlebell" },
];

const HIIT_EXERCISES = [
  // No Machine
  { name: "Burpees", desc: "Full body explosive movement — drop, push-up, jump", group: "core", sub: "deep_core", equip: "bodyweight", cat: "no_machine" },
  { name: "Mountain Climbers", desc: "Drive knees to chest rapidly in plank position", group: "core", sub: "deep_core", equip: "bodyweight", cat: "no_machine" },
  { name: "High Knees", desc: "Run in place, driving knees above hip level", group: "legs", sub: "quads", equip: "bodyweight", cat: "no_machine" },
  { name: "Jump Squats", desc: "Squat down then explode upward", group: "legs", sub: "quads", equip: "bodyweight", cat: "no_machine" },
  { name: "Box Jumps", desc: "Explosive jump onto an elevated surface", group: "legs", sub: "glutes", equip: "bodyweight", cat: "no_machine" },
  { name: "Jumping Jacks", desc: "Full body cardio — arms and legs in sync", group: "legs", sub: "calves", equip: "bodyweight", cat: "no_machine" },
  { name: "Skaters", desc: "Lateral jumps side to side, land on one leg", group: "legs", sub: "glutes", equip: "bodyweight", cat: "no_machine" },
  { name: "Squat Thrusts", desc: "Drop to plank and explode back to standing", group: "legs", sub: "quads", equip: "bodyweight", cat: "no_machine" },
  { name: "Plank Jacks", desc: "Jumping jacks in plank position", group: "core", sub: "deep_core", equip: "bodyweight", cat: "no_machine" },
  { name: "Speed Skips", desc: "Explosive skipping in place for max height", group: "legs", sub: "calves", equip: "bodyweight", cat: "no_machine" },
  { name: "Sprint in Place", desc: "All-out effort running in place", group: "legs", sub: "hamstrings", equip: "bodyweight", cat: "no_machine" },
  { name: "Lateral Shuffles", desc: "Quick side-to-side shuffles staying low", group: "legs", sub: "inner_thigh", equip: "bodyweight", cat: "no_machine" },
  // Outdoor Running
  { name: "Outdoor Sprint", desc: "All-out sprint — pick a distance and go", group: "legs", sub: "hamstrings", equip: "bodyweight", cat: "outdoor_run" },
  { name: "Hill Sprint", desc: "Sprint uphill for max leg burn", group: "legs", sub: "glutes", equip: "bodyweight", cat: "outdoor_run" },
  { name: "Tempo Run", desc: "Sustained hard pace — comfortably uncomfortable", group: "legs", sub: "quads", equip: "bodyweight", cat: "outdoor_run" },
  { name: "High Knee Run", desc: "Run with exaggerated high knees", group: "legs", sub: "quads", equip: "bodyweight", cat: "outdoor_run" },
  { name: "Butt Kick Run", desc: "Run kicking heels to glutes", group: "legs", sub: "hamstrings", equip: "bodyweight", cat: "outdoor_run" },
  { name: "Backpedal Sprint", desc: "Sprint backwards with quick feet", group: "legs", sub: "calves", equip: "bodyweight", cat: "outdoor_run" },
  // Treadmill
  { name: "Treadmill Sprint", desc: "All-out sprint effort on the treadmill", group: "legs", sub: "hamstrings", equip: "bodyweight", cat: "treadmill" },
  { name: "Treadmill Incline Run", desc: "High incline run for max burn", group: "legs", sub: "glutes", equip: "bodyweight", cat: "treadmill" },
  { name: "Treadmill Side Shuffle", desc: "Lateral shuffle on the belt at moderate speed", group: "legs", sub: "inner_thigh", equip: "bodyweight", cat: "treadmill" },
  // Elliptical
  { name: "Elliptical Sprint", desc: "Max effort interval on the elliptical", group: "legs", sub: "quads", equip: "bodyweight", cat: "elliptical" },
  { name: "Elliptical Reverse Sprint", desc: "Pedal backwards at max effort", group: "legs", sub: "hamstrings", equip: "bodyweight", cat: "elliptical" },
  // Rower
  { name: "Rowing Sprint", desc: "Max effort pull on the rowing machine", group: "back", sub: "lats", equip: "bodyweight", cat: "rower" },
  { name: "Rowing Power Pulls", desc: "Explosive strokes focusing on leg drive", group: "legs", sub: "quads", equip: "bodyweight", cat: "rower" },
  // Bike
  { name: "Bike Sprint", desc: "All-out pedaling at max resistance", group: "legs", sub: "quads", equip: "bodyweight", cat: "bike" },
  { name: "Bike Standing Climb", desc: "Stand and pedal at high resistance", group: "legs", sub: "glutes", equip: "bodyweight", cat: "bike" },
  // Stairmaster
  { name: "Stairmaster Sprint", desc: "Max speed stair climbing", group: "legs", sub: "quads", equip: "bodyweight", cat: "stairmaster" },
  { name: "Stairmaster Skip Step", desc: "Skip steps for explosive power", group: "legs", sub: "glutes", equip: "bodyweight", cat: "stairmaster" },
  // Battle Ropes
  { name: "Battle Rope Slams", desc: "Alternating arm slams with heavy ropes", group: "shoulders", sub: "front_delts", equip: "bodyweight", cat: "battle_ropes" },
  { name: "Battle Rope Waves", desc: "Create continuous waves with both arms", group: "shoulders", sub: "lateral_delts", equip: "bodyweight", cat: "battle_ropes" },
  { name: "Battle Rope Snakes", desc: "Move ropes side to side in a snake pattern", group: "core", sub: "obliques", equip: "bodyweight", cat: "battle_ropes" },
  // Kettlebell
  { name: "Kettlebell Swings", desc: "Hip-hinge swing driving the kettlebell to chest height", group: "legs", sub: "hamstrings", equip: "kettlebell", cat: "kettlebell" },
  { name: "Kettlebell Snatches", desc: "Explosive one-arm swing to overhead", group: "shoulders", sub: "front_delts", equip: "kettlebell", cat: "kettlebell" },
  { name: "Kettlebell Clean & Press", desc: "Clean to rack position then press overhead", group: "shoulders", sub: "front_delts", equip: "kettlebell", cat: "kettlebell" },
];

const rollDie = () => Math.floor(Math.random() * 6) + 1;
const fmtTime = (secs) => `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
const fmtWeight = (w) => (w === 'BW' ? 'Bodyweight' : `${w} lbs`);
const toSavedLog = (log) => log.map(e => ({
  name: e.name, sub: e.sub, group: e.group, equip: e.equip || null, reps: e.reps, weight: e.weight || null,
}));
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// ============================================================
// HISTORY LOG
// ============================================================
const HistoryLogExpander = ({ log, isHiit, getSL, getGC }) => {
  const [open, setOpen] = useState(false);
  if (!log || log.length === 0) return null;
  const groups = [];
  log.forEach((entry) => {
    const last = groups[groups.length - 1];
    if (last && last.name === entry.name) {
      last.sets.push(entry);
    } else {
      groups.push({ name: entry.name, sub: entry.sub, group: entry.group, sets: [entry] });
    }
  });
  return (
    <View>
      <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }}
        style={{ minHeight: 44, alignItems: 'center', flexDirection: 'row', gap: 4 }}>
        <T style={{ fontFamily: F.bold }}>{open ? 'Hide exercises' : 'Show exercises'}</T>
        <Icon name={open ? 'chevron-up' : 'chevron-down'} size={22} />
      </Pressable>
      {open && (
        <View style={{ marginTop: 4, gap: 14 }}>
          {groups.map((g, gi) => (
            <View key={gi} style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ width: 10, height: 10, borderRadius: 5, marginTop: 5, backgroundColor: getGC(g.group) }} />
              <View style={{ flex: 1 }}>
                <T style={{ fontFamily: F.bold }}>{g.name}</T>
                <T v="small" style={{ marginBottom: 2 }}>{getSL(g.sub)}</T>
                {g.sets.map((s, si) => (
                  <T key={si} v="small" color={C.text}>
                    {isHiit ? `${s.reps} seconds` : plural(s.reps, 'rep')}{s.weight ? ` at ${fmtWeight(s.weight).toLowerCase()}` : ''}
                  </T>
                ))}
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
};

// ============================================================
// HOME PIECES
// ============================================================
const HERO_COLORS = [GROUP_COLORS.core, GROUP_COLORS.back, GROUP_COLORS.chest, GROUP_COLORS.legs, GROUP_COLORS.shoulders, GROUP_COLORS.arms];

// Dice you can roll just for fun. Each roll gets its table call and a new tray color.
const DiceTray = ({ height = 270 }) => {
  const [vals, setVals] = useState([5, 6]);
  const [rolling, setRolling] = useState(false);
  const [rolls, setRolls] = useState(0);
  const timer = useRef(null);
  useEffect(() => () => clearInterval(timer.current), []);
  const roll = () => {
    if (rolling) return;
    setRolling(true);
    let n = 0;
    timer.current = setInterval(() => {
      setVals([rollDie(), rollDie()]);
      n += 1;
      if (n >= 14) {
        clearInterval(timer.current);
        setRolling(false);
        setRolls(r => r + 1);
      }
    }, 70);
  };
  return (
    <Pressable onPress={roll} accessibilityRole="button" accessibilityLabel="Roll the dice for fun"
      style={{ height, borderRadius: R.tray, backgroundColor: HERO_COLORS[rolls % HERO_COLORS.length],
        alignItems: 'center', justifyContent: 'center', gap: 26, padding: 20 }}>
      <SprayArt on={HERO_COLORS[rolls % HERO_COLORS.length]} />
      <DiceRow values={vals} size={104} rolling={rolling} />
      <Pop key={rolls}>
        <Tag center size={42} block={C.red} style={{ opacity: rolling ? 0 : 1 }}>
          {rolls === 0 ? 'Tap to roll' : callRoll(vals)}
        </Tag>
      </Pop>
    </Pressable>
  );
};

const WeekStrip = ({ workoutHistory }) => {
  const now = new Date();
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  const days = Array.from({ length: 7 }, (_, i) => new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i));
  const sameDay = (a, b) => a && a.toDateString() === b.toDateString();
  const byDay = days.map(d => workoutHistory.filter(w => sameDay(parseDate(w.date || ''), d)));
  const count = byDay.reduce((a, list) => a + list.length, 0);
  return (
    <Panel>
      <T v="strong" style={{ marginBottom: 14 }}>
        {count === 0 ? 'No workouts yet this week' : `${plural(count, 'workout')} this week`}
      </T>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {days.map((d, i) => {
          // The pip takes the color of that day's most-worked muscle.
          const top = byDay[i].flatMap(w => w.muscles || []).sort((a, b) => b.reps - a.reps)[0];
          const hit = byDay[i].length > 0;
          const today = sameDay(d, now);
          return (
            <View key={i} accessible style={{ alignItems: 'center', gap: 6 }}
              accessibilityLabel={`${d.toLocaleDateString('en-US', { weekday: 'long' })}, ${hit ? 'worked out' : 'no workout'}`}>
              <View style={{ width: 32, height: 32, borderRadius: 16,
                backgroundColor: hit ? (GROUP_COLORS[top?.id] || C.yellow) : C.raised,
                borderWidth: today ? 3 : 0, borderColor: '#FFF' }} />
              <T v="small" color={today ? C.text : C.muted}>{['M', 'T', 'W', 'T', 'F', 'S', 'S'][i]}</T>
            </View>
          );
        })}
      </View>
    </Panel>
  );
};

const HomeTile = ({ icon, title, sub, onPress }) => (
  <Pressable onPress={onPress} accessibilityRole="button"
    style={({ pressed }) => ({ flex: 1, backgroundColor: C.surface, borderRadius: R.panel, padding: 18, opacity: pressed ? 0.75 : 1 })}>
    <Icon name={icon} size={28} />
    <T v="strong" style={{ marginTop: 12 }}>{title}</T>
    <T v="small">{sub}</T>
  </Pressable>
);

// ============================================================
// BODY HEATMAP
// ============================================================
const MONTH_MAP = { Jan:0,Feb:1,Mar:2,Apr:3,May:4,Jun:5,Jul:6,Aug:7,Sep:8,Oct:9,Nov:10,Dec:11 };
const parseDate = (str) => {
  let d = new Date(str);
  if (!isNaN(d.getTime())) return d;
  const m = str.match(/(\w+)\s+(\d+),?\s+(\d{4})/);
  if (m) return new Date(parseInt(m[3]), MONTH_MAP[m[1]] ?? 0, parseInt(m[2]));
  return null;
};
const formatDate = (str) => {
  const d = parseDate(str);
  if (!d) return str;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};
const formatTime = (str) => {
  const d = parseDate(str);
  if (!d) return '';
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
};

const SNARKY_COLD = [
  "it's been a while, stud",
  "collecting dust over here",
  "remember this one?",
  "lonely muscle alert",
  "on vacation apparently",
  "ghosting the gym",
  "needs some love",
];

const BodyHeatmap = ({ workoutHistory }) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const lastWorked = {};
  workoutHistory.forEach((w) => {
    if (!w.muscles) return;
    const wDate = parseDate(w.date);
    if (!wDate) return;
    wDate.setHours(0, 0, 0, 0);
    w.muscles.forEach(m => {
      if (!lastWorked[m.id] || wDate > lastWorked[m.id]) lastWorked[m.id] = wDate;
    });
  });

  const getDays = (id) => {
    const last = lastWorked[id];
    if (!last) return null;
    return Math.round((today - last) / 86400000);
  };

  return (
    <Section title="Muscle status">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {BODY_PART_CONFIG.map((g) => {
          const days = getDays(g.id);
          const isHot = days !== null && days <= 3;
          const when = days === null ? 'Not hit yet' : days === 0 ? 'Hit today' : days === 1 ? 'Hit yesterday' : `${days} days ago`;
          const snark = SNARKY_COLD[Math.abs(g.id.charCodeAt(0) + g.id.charCodeAt(g.id.length - 1)) % SNARKY_COLD.length];
          return (
            <View key={g.id} style={{ flexBasis: '47%', flexGrow: 1, minHeight: 104, borderRadius: R.panel, padding: 16,
              backgroundColor: isHot ? g.color : C.surface }}>
              <T v="heading" color={isHot ? C.ink : C.text}>{g.label}</T>
              <T v="small" color={isHot ? C.ink : C.text}>{when}</T>
              {!isHot && <T v="small" style={{ marginTop: 4 }}>{snark}</T>}
            </View>
          );
        })}
      </View>
    </Section>
  );
};

// ============================================================
// MAIN APP
// ============================================================
export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    Rubik_500Medium, Rubik_700Bold, Rubik_900Black, SedgwickAveDisplay_400Regular,
  });

  // Auth state
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'signup'
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  const [showPromoField, setShowPromoField] = useState(false);

  // App state
  const [screen, setScreen] = useState('landing');
  const [selEquip, setSelEquip] = useState(['dumbbells', 'functional_trainer', 'bodyweight']);
  const [selSubs, setSelSubs] = useState({});
  const [split, setSplit] = useState(null);
  const [expanded, setExpanded] = useState({});
  const [numDice, setNumDice] = useState(2);
  const [diceMode, setDiceMode] = useState('fixed');
  const [diceMixMin, setDiceMixMin] = useState(1);
  const [diceMixMax, setDiceMixMax] = useState(3);
  const [goalRolls, setGoalRolls] = useState(30);
  const [rotMode, setRotMode] = useState('fixed');
  const [fixedRot, setFixedRot] = useState(1);
  const [mixRotMin, setMixRotMin] = useState(1);
  const [mixRotMax, setMixRotMax] = useState(4);
  const [diceVals, setDiceVals] = useState([1, 1]);
  const [rolling, setRolling] = useState(false);
  const [options, setOptions] = useState(null);
  const [curEx, setCurEx] = useState(null);
  const [rollsLeft, setRollsLeft] = useState(0);
  const [rotTarget, setRotTarget] = useState(0);
  const [totalRolls, setTotalRolls] = useState(0);
  const [totalReps, setTotalReps] = useState(0);
  const [log, setLog] = useState([]);
  const [skipLog, setSkipLog] = useState([]);
  const [done, setDone] = useState(false);
  const [currentDiceCount, setCurrentDiceCount] = useState(2);
  const [selectedWeight, setSelectedWeight] = useState(null);
  const [customExercises, setCustomExercises] = useState([]);
  const [workoutHistory, setWorkoutHistory] = useState([]);
  const [sharedExercises, setSharedExercises] = useState([]);
  const [exercisesLoading, setExercisesLoading] = useState(true);
  const [userProfile, setUserProfile] = useState(null);
  const [showPaywall, setShowPaywall] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState(0);
  const TRIAL_LIMIT = 10;

  // HIIT mode state
  const [workoutMode, setWorkoutMode] = useState('strength'); // 'strength' | 'hiit'
  const [selHiitCats, setSelHiitCats] = useState(['no_machine']);
  const [restSeconds, setRestSeconds] = useState(60);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerPhase, setTimerPhase] = useState(null); // null | 'go' | 'rest'
  const timerRef = useRef(null);
  const timerSecondsRef = useRef(0);

  // Add exercise form state
  const [addGroup, setAddGroup] = useState('');
  const [addSub, setAddSub] = useState('');
  const [addEquip, setAddEquip] = useState('');
  const [addName, setAddName] = useState('');
  const [addDesc, setAddDesc] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [addSuccess, setAddSuccess] = useState('');

  // Shared exercises are loaded inside loadUserData after auth

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthLoading(false);
      if (u) {
        loadUserData(u.uid);
      } else {
        setExercisesLoading(false);
      }
    });
    return unsub;
  }, []);

  // Firestore loaders
  const loadUserData = async (uid) => {
    // Load user profile for paywall checks
    try {
      const profileSnap = await getDoc(doc(db, 'users', uid));
      if (profileSnap.exists()) {
        setUserProfile({ id: uid, ...profileSnap.data() });
      }
    } catch (e) {
      console.error('[Diced] Failed to load user profile:', e.code, e.message);
    }
    try {
      const snap = await getDocs(collection(db, 'exercises'));
      const exList = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      console.log('[Diced] Shared exercises loaded:', exList.length);
      setSharedExercises(exList);
    } catch (e) {
      console.error('[Diced] Failed to load shared exercises:', e.code, e.message);
      Alert.alert('Exercise Load Error', `Could not load exercises from Firestore.\n\nError: ${e.code || e.message}\n\nFix: Update Firestore security rules to allow authenticated reads of the exercises collection.`);
    }
    try {
      const exSnap = await getDocs(collection(db, 'users', uid, 'exercises'));
      setCustomExercises(exSnap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e) {
      console.error('[Diced] Failed to load custom exercises:', e.code, e.message);
    }
    try {
      const wSnap = await getDocs(
        query(collection(db, 'users', uid, 'workouts'), orderBy('createdAt', 'desc'))
      );
      setWorkoutHistory(wSnap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e) {
      console.error('[Diced] Failed to load workout history:', e.code, e.message);
    }
    setExercisesLoading(false);
  };

  // Auth handlers
  const handleAuth = async () => {
    if (!authEmail.trim() || !authPassword.trim()) {
      setAuthError('Please enter email and password.'); return;
    }
    setAuthSubmitting(true); setAuthError('');
    try {
      if (authMode === 'login') {
        const cred = await signInWithEmailAndPassword(auth, authEmail.trim(), authPassword);
        try { await updateDoc(doc(db, 'users', cred.user.uid), { email: authEmail.trim(), lastActive: new Date().toISOString().split('T')[0] }); } catch (_) {}
      } else {
        const cred = await createUserWithEmailAndPassword(auth, authEmail.trim(), authPassword);
        await setDoc(doc(db, 'users', cred.user.uid), {
          email: authEmail.trim(),
          name: '',
          status: 'trial',
          role: 'user',
          joined: new Date().toISOString().split('T')[0],
          lastActive: new Date().toISOString().split('T')[0],
          workouts: 0,
          gymId: null,
          expires: null,
          promoCode: promoCode.trim().toUpperCase() || null,
        });
        setShowOnboarding(true);
        setOnboardingStep(0);
      }
      setAuthEmail(''); setAuthPassword(''); setPromoCode(''); setShowPromoField(false);
    } catch (e) {
      const msgs = {
        'auth/invalid-email': 'Invalid email address.',
        'auth/user-not-found': 'No account with that email.',
        'auth/wrong-password': 'Incorrect password.',
        'auth/email-already-in-use': 'An account already exists with that email.',
        'auth/weak-password': 'Password must be at least 6 characters.',
        'auth/invalid-credential': 'Incorrect email or password.',
      };
      setAuthError(msgs[e.code] || 'Something went wrong. Try again.');
    }
    setAuthSubmitting(false);
  };

  const handleForgotPassword = async () => {
    const email = authEmail.trim();
    if (!email) { setAuthError('Enter your email above, then tap forgot password.'); return; }
    setAuthSubmitting(true); setAuthError('');
    try {
      await sendPasswordResetEmail(auth, email);
      Alert.alert('Check Your Email',
        `We sent a password reset link to ${email}. Check your inbox (and spam folder).`,
        [{ text: 'OK' }]);
    } catch (e) {
      const msgs = {
        'auth/invalid-email': 'Invalid email address.',
        'auth/user-not-found': 'No account with that email.',
      };
      setAuthError(msgs[e.code] || 'Could not send reset email. Try again.');
    }
    setAuthSubmitting(false);
  };

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => {
        signOut(auth);
        setCustomExercises([]);
        setWorkoutHistory([]);
        setUserProfile(null);
        setScreen('landing');
      }},
    ]);
  };

  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleteConfirming, setDeleteConfirming] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const handleDeleteAccount = async () => {
    if (!deletePassword.trim()) { setDeleteError('Enter your password to confirm.'); return; }
    setDeleteLoading(true); setDeleteError('');
    try {
      const credential = EmailAuthProvider.credential(user.email, deletePassword);
      await reauthenticateWithCredential(user, credential);
      // Delete Firestore data
      const uid = user.uid;
      const wSnap = await getDocs(collection(db, 'users', uid, 'workouts'));
      await Promise.all(wSnap.docs.map(d => deleteDoc(doc(db, 'users', uid, 'workouts', d.id))));
      const eSnap = await getDocs(collection(db, 'users', uid, 'exercises'));
      await Promise.all(eSnap.docs.map(d => deleteDoc(doc(db, 'users', uid, 'exercises', d.id))));
      await deleteDoc(doc(db, 'users', uid));
      // Delete auth account
      await user.delete();
      setCustomExercises([]); setWorkoutHistory([]); setUserProfile(null);
      setDeleteConfirming(false); setDeletePassword(''); setScreen('landing');
    } catch (e) {
      const msg = e.code === 'auth/wrong-password' ? 'Incorrect password.'
        : e.code === 'auth/too-many-requests' ? 'Too many attempts. Try again later.'
        : e.message;
      setDeleteError(msg);
    }
    setDeleteLoading(false);
  };

  // Firestore writers
  const saveCustom = async (list) => {
    setCustomExercises(list);
  };

  const addExerciseToFirestore = async (ex) => {
    if (!user) return null;
    const ref = await addDoc(collection(db, 'users', user.uid, 'exercises'), ex);
    return ref.id;
  };

  const updateExerciseInFirestore = async (id, ex) => {
    if (!user) return;
    await setDoc(doc(db, 'users', user.uid, 'exercises', id), ex);
  };

  const deleteExerciseFromFirestore = async (id) => {
    if (!user) return;
    await deleteDoc(doc(db, 'users', user.uid, 'exercises', id));
  };

  const saveHistory = async (list) => {
    setWorkoutHistory(list);
  };

  // Called after every set and again when the workout ends. Every call writes to
  // the same id, so repeated saves can't create duplicates.
  const saveWorkoutToFirestore = async ({ id, ...workout }, { complete, isNew }) => {
    if (!user) return;
    await setDoc(doc(db, 'users', user.uid, 'workouts', id), {
      ...workout,
      status: complete ? 'complete' : 'in_progress',
      updatedAt: serverTimestamp(),
      ...(isNew ? { createdAt: serverTimestamp() } : null),
    }, { merge: true });
    // Everything below counts a session, so it must run once, at the end.
    if (!complete) return;
    try { await updateDoc(doc(db, 'users', user.uid), { workouts: increment(1), lastActive: new Date().toISOString().split('T')[0] }); } catch (_) {}
    try {
      // Pull fresh profile — gymId may have been assigned via admin panel after login
      let gymId = userProfile?.gymId;
      try {
        const freshSnap = await getDoc(doc(db, 'users', user.uid));
        if (freshSnap.exists()) gymId = freshSnap.data().gymId || gymId;
      } catch (_) {}
      if (!gymId || !workout.log) return;
      const usedEquipIds = [...new Set(workout.log.map(e => e.equip).filter(Boolean))];
      if (!usedEquipIds.length) return;
      const usedLabels = new Set(
        usedEquipIds.map(id => EQUIP.find(e => e.id === id)?.label).filter(Boolean)
      );
      if (!usedLabels.size) return;
      const gymRef = doc(db, 'gyms', gymId);
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(gymRef);
        if (!snap.exists()) return;
        const data = snap.data();
        const existing = Array.isArray(data.equipment) ? data.equipment : [];
        const existingNames = new Set(existing.map(e => e.name));
        const updated = existing.map(item =>
          usedLabels.has(item.name)
            ? { ...item, totalSessions: (item.totalSessions || 0) + 1 }
            : item
        );
        // Append any equipment the gym didn't have listed yet
        for (const label of usedLabels) {
          if (!existingNames.has(label)) {
            updated.push({ name: label, qty: 1, totalSessions: 1 });
          }
        }
        tx.update(gymRef, { equipment: updated });
      });
    } catch (_) {}
  };

  const deleteWorkoutFromFirestore = async (id) => {
    if (!user) return;
    await deleteDoc(doc(db, 'users', user.uid, 'workouts', id));
  };

  const toggleSub = (gid, sid) => setSelSubs(p => {
    const c = p[gid] || [];
    if (c.includes(sid)) {
      const u = c.filter(s => s !== sid);
      if (!u.length) { const n = { ...p }; delete n[gid]; return n; }
      return { ...p, [gid]: u };
    }
    return { ...p, [gid]: [...c, sid] };
  });

  const toggleGroup = (g) => setSelSubs(p => {
    const all = g.subs.map(s => s.id);
    const c = p[g.id] || [];
    if (c.length === all.length) { const n = { ...p }; delete n[g.id]; return n; }
    return { ...p, [g.id]: all };
  });

  const getExercises = useCallback(() => {
    const selectedSubIds = Object.values(selSubs).flat();
    const results = [];
    // Shared library
    sharedExercises.forEach(ex => {
      if (selectedSubIds.includes(ex.sub) && selEquip.includes(ex.equip)) {
        results.push(ex);
      }
    });
    // User custom exercises
    customExercises.forEach(ce => {
      if (selectedSubIds.includes(ce.sub) && selEquip.includes(ce.equip)) {
        results.push({ name: ce.name, desc: ce.desc, sub: ce.sub, group: ce.group, equip: ce.equip });
      }
    });
    return results;
  }, [selSubs, selEquip, sharedExercises, customExercises]);

  const pickOptions = useCallback((exclude) => {
    const all = getExercises();
    if (!all.length) return [];
    // History-aware exclusion: keep last K picks out of pool, where K leaves >=5 to choose from.
    const maxExclude = Math.max(0, all.length - 5);
    const recentSet = new Set(recentPicksRef.current.slice(-maxExclude));
    if (exclude) recentSet.add(exclude);
    let pool = all.filter(e => !recentSet.has(e.name));
    if (pool.length < 5) pool = all.filter(e => e.name !== exclude);
    if (pool.length < 5) pool = all;
    // Fisher-Yates shuffle (unbiased, unlike .sort(() => Math.random() - 0.5)).
    const shuffled = pool.slice();
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    // Prefer 5 from distinct sub-muscles; fill if pool is sub-thin.
    const picks = [];
    const usedSubs = new Set();
    for (const e of shuffled) {
      if (picks.length >= 5) break;
      if (usedSubs.has(e.sub)) continue;
      picks.push(e);
      usedSubs.add(e.sub);
    }
    for (const e of shuffled) {
      if (picks.length >= 5) break;
      if (picks.find(p => p.name === e.name)) continue;
      picks.push(e);
    }
    return picks;
  }, [getExercises]);

  const getDiceCount = useCallback(() => {
    if (diceMode === 'fixed') return numDice;
    return Math.floor(Math.random() * (diceMixMax - diceMixMin + 1)) + diceMixMin;
  }, [diceMode, numDice, diceMixMin, diceMixMax]);

  const getRotCount = useCallback(() => {
    if (rotMode === 'fixed') return fixedRot;
    return Math.floor(Math.random() * (mixRotMax - mixRotMin + 1)) + mixRotMin;
  }, [rotMode, fixedRot, mixRotMin, mixRotMax]);

  const rollsLeftRef = useRef(0);
  const curExRef = useRef(null);
  const rotTargetRef = useRef(0);
  const totalRollsRef = useRef(0);
  const totalRepsRef = useRef(0);
  const workoutIdRef = useRef(null); // set on the first logged set, cleared by reset()
  const rollTimerRef = useRef(null);
  const recentPicksRef = useRef([]);
  const recentHiitPicksRef = useRef([]);

  const pickHiitOptions = useCallback((exclude) => {
    const all = HIIT_EXERCISES.filter(e => selHiitCats.includes(e.cat));
    if (!all.length) return [];
    const maxExclude = Math.max(0, all.length - 5);
    const recentSet = new Set(recentHiitPicksRef.current.slice(-maxExclude));
    if (exclude) recentSet.add(exclude);
    let pool = all.filter(e => !recentSet.has(e.name));
    if (pool.length < 5) pool = all.filter(e => e.name !== exclude);
    if (pool.length < 5) pool = all;
    const shuffled = pool.slice();
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    const picks = [];
    const usedCats = new Set();
    for (const e of shuffled) {
      if (picks.length >= 5) break;
      if (usedCats.has(e.cat)) continue;
      picks.push(e);
      usedCats.add(e.cat);
    }
    for (const e of shuffled) {
      if (picks.length >= 5) break;
      if (picks.find(p => p.name === e.name)) continue;
      picks.push(e);
    }
    return picks;
  }, [selHiitCats]);

  const restSecondsRef = useRef(restSeconds);
  useEffect(() => { restSecondsRef.current = restSeconds; }, [restSeconds]);

  const runCountdown = useCallback((seconds, phase, onDone) => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerSecondsRef.current = seconds;
    setTimerSeconds(seconds);
    setTimerPhase(phase);
    timerRef.current = setInterval(() => {
      timerSecondsRef.current -= 1;
      setTimerSeconds(timerSecondsRef.current);
      if (timerSecondsRef.current <= 0) {
        clearInterval(timerRef.current);
        timerRef.current = null;
        if (onDone) onDone();
        else setTimerPhase(null);
      }
    }, 1000);
  }, []);

  const startTimer = useCallback((seconds, phase) => {
    if (phase === 'go') {
      runCountdown(seconds, 'go', () => {
        runCountdown(restSecondsRef.current, 'rest');
      });
    } else {
      runCountdown(seconds, phase);
    }
  }, [runCountdown]);

  // Clean up timer on unmount or screen change
  useEffect(() => {
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, []);

  const animateDice = useCallback((dc, onComplete) => {
    setRolling(true);
    setCurrentDiceCount(dc);
    let count = 0;
    const iv = rollTimerRef.current = setInterval(() => {
      setDiceVals(Array.from({ length: dc }, () => Math.floor(Math.random() * 6) + 1));
      count++;
      if (count >= 14) {
        clearInterval(iv);
        const final = Array.from({ length: dc }, () => Math.floor(Math.random() * 6) + 1);
        setDiceVals(final);
        const sum = final.reduce((a, b) => a + b, 0);
        setRolling(false);
        onComplete(sum);
      }
    }, 70);
  }, []);

  const rollDice = useCallback(() => {
    if (rolling || done) return;
    if (timerPhase) return; // block rolls during active timer (HIIT or strength rest)
    const dc = workoutMode === 'hiit' ? 2 : getDiceCount();
    const currentRL = rollsLeftRef.current;
    const currentEx = curExRef.current;

    if (!currentEx || currentRL <= 0) {
      // New exercise needed: show options WITHOUT rolling — dice rolls after pick
      setOptions(null);
      setCurrentDiceCount(dc);
      const opts = workoutMode === 'hiit'
        ? pickHiitOptions(currentEx?.name)
        : pickOptions(currentEx?.name);
      if (opts.length > 0) setOptions(opts.map(o => ({ ...o, reps: null })));
      const rc = getRotCount();
      rotTargetRef.current = rc;
      setRotTarget(rc);
      rollsLeftRef.current = rc;
      setRollsLeft(rc);
      return;
    }

    // Subsequent round within same exercise — animate dice now
    setOptions(null);
    animateDice(dc, (sum) => {
      const reps = workoutMode === 'hiit' ? sum * 5 : sum;
      rollsLeftRef.current = currentRL - 1;
      setRollsLeft(currentRL - 1);
      const ex = { ...currentEx, reps, weight: null };
      curExRef.current = { ...currentEx, reps };
      setCurEx({ ...currentEx, reps });
      totalRepsRef.current += reps;
      setTotalReps(totalRepsRef.current);
      setLog(p => [...p, ex]);
      setSelectedWeight(null);
      totalRollsRef.current += 1;
      setTotalRolls(totalRollsRef.current);
      if (totalRollsRef.current >= goalRolls) setDone(true);
      if (workoutMode === 'hiit') startTimer(reps, 'go');
    });
  }, [rolling, done, goalRolls, workoutMode, timerPhase, getDiceCount, getRotCount, pickOptions, pickHiitOptions, startTimer, animateDice]);

  const applyWeight = (w) => {
    setSelectedWeight(w);
    if (log.length === 0) return;
    const newLog = [...log.slice(0, -1), { ...log[log.length - 1], weight: w }];
    setLog(newLog);
    // Autosave stops once the workout is done, but the final set's weight is
    // entered after that, so update the saved copy here.
    const id = workoutIdRef.current;
    if (!done || !id || !user) return;
    const savedLog = toSavedLog(newLog);
    setWorkoutHistory(prev => prev.map(h => (h.id === id ? { ...h, log: savedLog } : h)));
    updateDoc(doc(db, 'users', user.uid, 'workouts', id), { log: savedLog })
      .catch(e => console.error('[Diced] Failed to save last set weight:', e.code, e.message));
  };

  const selectExercise = (opt) => {
    if (options) options.forEach(o => { if (o.name !== opt.name) setSkipLog(p => [...p, { name: o.name, sub: o.sub, group: o.group, equip: o.equip }]); });
    if (workoutMode === 'hiit') {
      recentHiitPicksRef.current = [...recentHiitPicksRef.current, opt.name].slice(-12);
    } else {
      recentPicksRef.current = [...recentPicksRef.current, opt.name].slice(-12);
    }
    setOptions(null);
    setSelectedWeight(null);
    const dc = workoutMode === 'hiit' ? 2 : getDiceCount();
    animateDice(dc, (sum) => {
      const reps = workoutMode === 'hiit' ? sum * 5 : sum;
      const ex = { ...opt, reps };
      const exEntry = { ...ex, weight: null };
      curExRef.current = ex;
      setCurEx(ex);
      totalRepsRef.current += reps;
      setTotalReps(totalRepsRef.current);
      setLog(p => [...p, exEntry]);
      rollsLeftRef.current -= 1;
      setRollsLeft(rollsLeftRef.current);
      totalRollsRef.current += 1;
      setTotalRolls(totalRollsRef.current);
      if (totalRollsRef.current >= goalRolls) setDone(true);
      if (workoutMode === 'hiit') startTimer(reps, 'go');
    });
  };

  const reset = () => {
    // Stop a roll in progress, or it would log a set into the next workout.
    clearInterval(rollTimerRef.current); setRolling(false);
    workoutIdRef.current = null;
    setTotalRolls(0); setTotalReps(0); setLog([]); setSkipLog([]); setCurEx(null); setOptions(null);
    setRollsLeft(0); setRotTarget(0); setDone(false); setDiceVals(Array(numDice).fill(1));
    setCurrentDiceCount(numDice); setSelectedWeight(null);
    rollsLeftRef.current = 0; curExRef.current = null; rotTargetRef.current = 0;
    totalRollsRef.current = 0; totalRepsRef.current = 0;
    recentPicksRef.current = []; recentHiitPicksRef.current = [];
    // Clear HIIT timer
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    setTimerSeconds(0); setTimerPhase(null); timerSecondsRef.current = 0;
  };

  const buildWorkout = () => ({
    id: workoutIdRef.current,
    date: new Date().toISOString(),
    time: new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
    mode: workoutMode,
    totalRolls, totalReps,
    uniqueExercises: [...new Set(log.map(e => e.name))].length,
    skipped: skipLog.length,
    muscles: BODY_PART_CONFIG.filter(g => log.some(e => e.group === g.id)).map(g => ({
      id: g.id, label: g.label, icon: g.icon, color: g.color,
      reps: log.filter(e => e.group === g.id).reduce((a, b) => a + b.reps, 0),
    })),
    log: toSavedLog(log),
  });

  const finishWorkout = () => {
    const workout = buildWorkout();
    // Update local state immediately so heatmap reflects the workout right away
    setWorkoutHistory(prev => [workout, ...prev.filter(w => w.id !== workout.id)]);
    saveWorkoutToFirestore(workout, { complete: true })
      .then(() => loadUserData(user.uid)) // refresh history from Firestore
      .catch(e => console.error('[Diced] Failed to save workout:', e.code, e.message));
  };

  // Save after every set, so a crash or a closed app doesn't lose the workout.
  useEffect(() => {
    if (log.length === 0 || !user) return;
    const isNew = !workoutIdRef.current;
    if (isNew) workoutIdRef.current = doc(collection(db, 'users', user.uid, 'workouts')).id;
    if (done) return; // the effect below saves the finished workout
    saveWorkoutToFirestore(buildWorkout(), { complete: false, isNew })
      .catch(e => console.error('[Diced] Failed to autosave workout:', e.code, e.message));
  }, [log]);

  useEffect(() => {
    if (done && log.length > 0) finishWorkout();
  }, [done]);

  // Leaving early ends the workout and keeps what was logged.
  const leaveWorkout = () => {
    if (done) { reset(); setScreen('landing'); return; }
    if (log.length > 0) finishWorkout();
    reset();
    setScreen('setup');
  };

  const hasSel = workoutMode === 'hiit' ? selHiitCats.length > 0 : (Object.keys(selSubs).length > 0 && selEquip.length > 0);
  const isTrialExpired = userProfile && userProfile.status === 'trial' && workoutHistory.length >= TRIAL_LIMIT;
  const isPremium = userProfile && (userProfile.status === 'premium' || userProfile.status === 'admin');
  const totalSubs = Object.values(selSubs).flat().length;
  const getSL = (id) => { for (const g of BODY_PART_CONFIG) for (const s of g.subs) if (s.id === id) return s.label; return id; };
  const getGC = (id) => BODY_PART_CONFIG.find(g => g.id === id)?.color || C.yellow;
  const diceRange = d => `${d} to ${d * 6}`;

  const getCurrentExSets = () => {
    if (!curEx) return [];
    const sets = [];
    for (let i = log.length - 1; i >= 0; i--) {
      if (log[i].name === curEx.name) sets.unshift(log[i]);
      else break;
    }
    return sets;
  };

  const getPR = (exerciseName) => {
    let best = null;
    workoutHistory.forEach(w => {
      if (w.log) w.log.forEach(e => {
        if (e.name === exerciseName && e.weight && e.weight !== 'BW') {
          if (best === null || e.weight > best) best = e.weight;
        }
      });
    });
    log.forEach(e => {
      if (e.name === exerciseName && e.weight && e.weight !== 'BW') {
        if (best === null || e.weight > best) best = e.weight;
      }
    });
    return best;
  };

  // Sets from the most recent earlier workout with this exercise, e.g. "11 at 45 lbs, 9".
  const getLastTime = (exerciseName) => {
    const last = workoutHistory.find(w => w.id !== workoutIdRef.current && w.log?.some(e => e.name === exerciseName));
    if (!last) return null;
    return last.log.filter(e => e.name === exerciseName)
      .map(e => `${e.reps}${last.mode === 'hiit' ? 's' : ''}${e.weight ? ` at ${fmtWeight(e.weight).toLowerCase()}` : ''}`)
      .join(', ');
  };

  const resetAddForm = () => {
    setAddGroup(''); setAddSub(''); setAddEquip(''); setAddName(''); setAddDesc(''); setEditingId(null);
  };

  const handleSaveExercise = async () => {
    if (!addGroup || !addSub || !addEquip || !addName.trim()) return;
    const data = { group: addGroup, sub: addSub, equip: addEquip, name: addName.trim(), desc: addDesc.trim() };
    if (editingId) {
      await updateExerciseInFirestore(editingId, data);
      setCustomExercises(prev => prev.map(e => e.id === editingId ? { id: editingId, ...data } : e));
      setAddSuccess('Exercise updated!');
    } else {
      const newId = await addExerciseToFirestore(data);
      setCustomExercises(prev => [...prev, { id: newId, ...data }]);
      setAddSuccess('Exercise added!');
    }
    resetAddForm();
    setTimeout(() => setAddSuccess(''), 2000);
  };

  const handleDeleteExercise = (id) => {
    Alert.alert('Delete Exercise', 'Remove this exercise?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        await deleteExerciseFromFirestore(id);
        setCustomExercises(prev => prev.filter(e => e.id !== id));
      }},
    ]);
  };

  const handleEditExercise = (ex) => {
    setAddGroup(ex.group); setAddSub(ex.sub); setAddEquip(ex.equip);
    setAddName(ex.name); setAddDesc(ex.desc); setEditingId(ex.id);
  };

  const availableSubs = addGroup ? BODY_PART_CONFIG.find(g => g.id === addGroup)?.subs || [] : [];

  // ==================== RENDER ====================

  const isHiit = workoutMode === 'hiit';
  const amount = (n) => (isHiit ? `${n}s` : plural(n, 'rep'));
  const exMeta = (ex) => {
    const gear = ex.cat ? HIIT_CATEGORIES.find(c => c.id === ex.cat)?.label : EQUIP.find(e => e.id === ex.equip)?.label;
    return [getSL(ex.sub), gear].filter(Boolean).join(', ');
  };
  const uniqueCount = new Set(log.map(e => e.name)).size;
  const trialLeft = Math.max(0, TRIAL_LIMIT - workoutHistory.length);
  const startSetup = () => { if (isTrialExpired) { setShowPaywall(true); return; } setScreen('setup'); };

  // Loading splash (account, exercises, fonts)
  if (authLoading || exercisesLoading || !(fontsLoaded || fontError)) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 28, backgroundColor: C.table }}>
        <StatusBar style="light" />
        <BrickWall />
        <View style={{ flexDirection: 'row', gap: 14 }}>
          <Die value={5} size={64} /><Die value={6} size={64} />
        </View>
        <ActivityIndicator color="#FFF" accessibilityLabel="Loading" />
      </View>
    );
  }

  // Auth screen
  if (!user) {
    return (
      <View style={S.root}>
        <StatusBar style="light" />
        <BrickWall />
        <SafeAreaView style={{ flex: 1 }}>
          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[S.page, { flexGrow: 1, justifyContent: 'center' }]}>
              <DiceTray height={230} />
              <Tag size={62} color={C.yellow} block={GROUP_COLORS.chest} accessibilityRole="header" style={{ marginTop: 14 }}>DICED</Tag>
              <T color={C.muted} style={{ marginBottom: 24 }}>Roll the dice. Do the reps.</T>

              <Segments value={authMode} onChange={m => { setAuthMode(m); setAuthError(''); }}
                options={[{ value: 'login', label: 'Log in' }, { value: 'signup', label: 'Sign up' }]} />

              <T style={S.label}>Email</T>
              <TextInput
                value={authEmail} onChangeText={setAuthEmail} accessibilityLabel="Email"
                placeholder="you@example.com" placeholderTextColor={C.muted}
                autoCapitalize="none" autoComplete="email" keyboardType="email-address" style={S.input}
              />
              <T style={S.label}>Password</T>
              <TextInput
                value={authPassword} onChangeText={setAuthPassword} accessibilityLabel="Password"
                placeholder={authMode === 'signup' ? 'At least 6 characters' : 'Your password'}
                placeholderTextColor={C.muted} secureTextEntry style={S.input}
              />

              {authMode === 'login' && (
                <TextButton label="Forgot password?" onPress={handleForgotPassword} disabled={authSubmitting} style={{ alignSelf: 'flex-end' }} />
              )}
              {authMode === 'signup' && (showPromoField ? (
                <>
                  <T style={S.label}>Promo code</T>
                  <TextInput
                    value={promoCode} onChangeText={t => setPromoCode(t.toUpperCase())} accessibilityLabel="Promo code"
                    placeholder="Enter code" placeholderTextColor={C.muted} autoCapitalize="characters" style={S.input}
                  />
                </>
              ) : (
                <TextButton label="Got a code?" onPress={() => setShowPromoField(true)} style={{ alignSelf: 'flex-start' }} />
              ))}

              {authError ? <T color={C.danger} accessibilityLiveRegion="polite" style={{ marginTop: 8 }}>{authError}</T> : null}
              <PushButton label={authMode === 'login' ? 'Log in' : 'Create account'} onPress={handleAuth}
                busy={authSubmitting} style={{ marginTop: 16 }} />
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </View>
    );
  }

  const trialPanel = !isPremium && userProfile && (
    <Panel>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 }}>
        <T v="strong">Free trial</T>
        <T color={C.muted}>{isTrialExpired ? 'All used' : `${trialLeft} left`}</T>
      </View>
      {/* One pip per trial workout */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {Array.from({ length: TRIAL_LIMIT }, (_, i) => (
          <View key={i} style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: i < workoutHistory.length ? C.yellow : C.raised }} />
        ))}
      </View>
      {isTrialExpired && <PushButton kind="light" label="Upgrade to Diced Pro" onPress={() => setShowPaywall(true)} style={{ marginTop: 16 }} />}
    </Panel>
  );

  // Workout screen derived state
  const needsExercise = !curEx || rollsLeft <= 0;
  const showResult = curEx && !rolling && !options;
  const trayColor = done ? C.yellow
    : options || rolling || !curEx ? C.surface
    : timerPhase === 'go' ? C.green
    : timerPhase === 'rest' ? C.blue
    : getGC(curEx.group);
  const diceSize = [0, 108, 92, 76, 58, 50][diceVals.length] || 50;
  const rollLabel = rolling ? 'Rolling…'
    : options ? 'Pick an exercise'
    : timerPhase === 'go' ? 'Go, go, go!'
    : timerPhase === 'rest' ? 'Catch your breath'
    : !curEx ? 'Get my first exercise'
    : needsExercise ? 'Next exercise'
    : `Roll set ${rotTarget - rollsLeft + 1} of ${rotTarget}`;
  const exSets = getCurrentExSets();
  const pr = curEx ? getPR(curEx.name) : null;
  const lastTime = curEx ? getLastTime(curEx.name) : null;
  const call = callRoll(diceVals);

  return (
    <View style={S.root}>
      <StatusBar style="light" />
      <BrickWall />
      <SafeAreaView style={{ flex: 1 }}>

        {/* ==================== LANDING ==================== */}
        {screen === 'landing' && (
          <ScrollView contentContainerStyle={[S.page, { gap: 14 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Tag size={48} color={C.yellow} block={GROUP_COLORS.chest} accessibilityRole="header">DICED</Tag>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                {isPremium && (
                  <View style={{ backgroundColor: C.yellow, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 5 }}>
                    <T color={C.ink} style={{ fontFamily: F.black }}>Pro</T>
                  </View>
                )}
                <IconButton icon="cog" label="Settings"
                  onPress={() => { setDeleteConfirming(false); setDeletePassword(''); setDeleteError(''); setScreen('settings'); }} />
              </View>
            </View>

            <DiceTray />
            <PushButton label={isTrialExpired ? 'Upgrade to keep rolling' : 'Start workout'} icon="dice-multiple" onPress={startSetup} />
            <WeekStrip workoutHistory={workoutHistory} />
            <View style={{ flexDirection: 'row', gap: 14 }}>
              <HomeTile icon="history" title="Past workouts" onPress={() => setScreen('history')}
                sub={workoutHistory.length ? `${workoutHistory.length} logged` : 'None yet'} />
              <HomeTile icon="plus" title="My exercises" onPress={() => setScreen('addExercise')}
                sub={customExercises.length ? `${customExercises.length} added` : 'Add your own'} />
            </View>
            {trialPanel}
          </ScrollView>
        )}

        {/* ==================== SETUP ==================== */}
        {screen === 'setup' && (
          <View style={{ flex: 1 }}>
            <ScrollView contentContainerStyle={S.page}>
              <Header title="Set up your workout" onBack={() => setScreen('landing')} />

              <View style={{ flexDirection: 'row', gap: 10, marginBottom: 30 }}>
                {[
                  { id: 'strength', label: 'Strength', icon: 'dumbbell', desc: 'Dice set your reps', color: C.yellow },
                  { id: 'hiit', label: 'HIIT', icon: 'lightning-bolt', desc: 'Dice set your timer', color: C.green },
                ].map(m => {
                  const on = workoutMode === m.id;
                  return (
                    <Pressable key={m.id} onPress={() => setWorkoutMode(m.id)} accessibilityRole="button" accessibilityState={{ selected: on }}
                      style={{ flex: 1, borderRadius: R.panel, padding: 16, backgroundColor: on ? m.color : C.surface }}>
                      <Icon name={m.icon} size={30} color={on ? C.ink : C.muted} />
                      <T v="heading" color={on ? C.ink : C.text} style={{ marginTop: 10 }}>{m.label}</T>
                      <T v="small" color={on ? C.ink : C.muted}>{m.desc}</T>
                    </Pressable>
                  );
                })}
              </View>

              {!isHiit && (
                <>
                  <Section title="What are you training?"
                    note={split ? STRENGTH_SPLITS.find(s => s.id === split)?.tagline : 'Pick a split, or choose Custom to pick each muscle.'}>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                      {STRENGTH_SPLITS.map(sp => {
                        const on = split === sp.id;
                        return (
                          <Pressable key={sp.id} accessibilityRole="button" accessibilityState={{ selected: on }}
                            onPress={() => {
                              setSplit(sp.id);
                              // Custom keeps the current muscles so they can be edited
                              if (sp.id !== 'custom') setSelSubs(SPLIT_SUBS[sp.id]);
                            }}
                            style={{ flexBasis: '30%', flexGrow: 1, borderRadius: 18, paddingVertical: 14, paddingHorizontal: 10, gap: 10, backgroundColor: on ? '#FFF' : C.surface }}>
                            <T v="strong" color={on ? C.ink : C.text}>{sp.label}</T>
                            <View style={{ flexDirection: 'row', gap: 3, height: 12, alignItems: 'center' }}>
                              {sp.id === 'custom'
                                ? <Icon name="pencil" size={15} color={on ? C.ink : C.muted} />
                                : Object.keys(SPLIT_SUBS[sp.id]).map(id => (
                                  <View key={id} style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: GROUP_COLORS[id] }} />
                                ))}
                            </View>
                          </Pressable>
                        );
                      })}
                    </View>
                    {split && split !== 'custom' && (
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
                        {BODY_PART_CONFIG.flatMap(g => (selSubs[g.id] || []).map(sid => (
                          <View key={g.id + sid} style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10, backgroundColor: g.color }}>
                            <T v="small" color={C.ink}>{getSL(sid)}</T>
                          </View>
                        )))}
                      </View>
                    )}
                  </Section>

                  {split === 'custom' && (
                    <Section title="Muscles" note={`${totalSubs} selected`}>
                      <View style={{ gap: 8 }}>
                        {BODY_PART_CONFIG.map(g => {
                          const gs = selSubs[g.id] || [];
                          const some = gs.length > 0;
                          const exp = expanded[g.id];
                          return (
                            <View key={g.id} style={{ borderRadius: 18, backgroundColor: C.surface, overflow: 'hidden' }}>
                              <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: some ? g.color : C.surface }}>
                                <Pressable onPress={() => toggleGroup(g)} accessibilityRole="button" accessibilityState={{ selected: some }}
                                  style={{ flex: 1, minHeight: 54, paddingLeft: 16, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                                  <T v="strong" color={some ? C.ink : C.text}>{g.label}</T>
                                  {some && <T v="small" color={C.ink}>{gs.length === g.subs.length ? 'All' : `${gs.length} of ${g.subs.length}`}</T>}
                                </Pressable>
                                <Pressable onPress={() => setExpanded(p => ({ ...p, [g.id]: !p[g.id] }))}
                                  accessibilityRole="button" accessibilityLabel={`${exp ? 'Hide' : 'Show'} ${g.label} muscles`}
                                  style={{ width: 54, height: 54, alignItems: 'center', justifyContent: 'center' }}>
                                  <Icon name={exp ? 'chevron-up' : 'chevron-down'} color={some ? C.ink : C.muted} />
                                </Pressable>
                              </View>
                              {exp && (
                                <View style={{ padding: 12, flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                                  {g.subs.map(s => (
                                    <Chip key={s.id} on={gs.includes(s.id)} color={g.color} label={s.label} onPress={() => toggleSub(g.id, s.id)} />
                                  ))}
                                </View>
                              )}
                            </View>
                          );
                        })}
                      </View>
                    </Section>
                  )}

                  <Section title="Equipment">
                    <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                      {EQUIP.map(eq => (
                        <Chip key={eq.id} on={selEquip.includes(eq.id)} icon={eq.icon} label={eq.label}
                          onPress={() => setSelEquip(p => p.includes(eq.id) ? p.filter(e => e !== eq.id) : [...p, eq.id])} />
                      ))}
                    </View>
                  </Section>

                  <Section title="Dice per roll" note={diceMode === 'fixed'
                    ? `${diceRange(numDice)} reps each set`
                    : `${diceMixMin} to ${diceMixMax} dice, anywhere from ${diceMixMin} to ${diceMixMax * 6} reps`}>
                    <View style={{ gap: 12 }}>
                      <Segments value={diceMode} onChange={setDiceMode}
                        options={[{ value: 'fixed', label: 'Same every time' }, { value: 'mix', label: 'Surprise me' }]} />
                      {diceMode === 'fixed' ? (
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                          {[1, 2, 3, 4, 5].map(n => (
                            <Pressable key={n} onPress={() => { setNumDice(n); setDiceVals(Array(n).fill(1)); }}
                              accessibilityRole="button" accessibilityLabel={plural(n, 'die').replace('dies', 'dice')} accessibilityState={{ selected: numDice === n }}>
                              <Die value={n} size={58} face={numDice === n ? C.red : C.raised}
                                pip={numDice === n ? '#FFF' : C.muted} rim={numDice === n ? '#FFF' : C.raised} />
                            </Pressable>
                          ))}
                        </View>
                      ) : (
                        <RangePicker min={diceMixMin} max={diceMixMax} setMin={setDiceMixMin} setMax={setDiceMixMax} options={[1, 2, 3, 4, 5]} />
                      )}
                    </View>
                  </Section>
                </>
              )}

              {isHiit && (
                <>
                  <Section title="What have you got?" note="Pick everything you want in the mix.">
                    <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                      {HIIT_CATEGORIES.map(cat => (
                        <Chip key={cat.id} on={selHiitCats.includes(cat.id)} icon={cat.icon} label={cat.label}
                          onPress={() => setSelHiitCats(p => p.includes(cat.id) ? p.filter(c => c !== cat.id) : [...p, cat.id])} />
                      ))}
                    </View>
                  </Section>
                  <Section title="Rest between rounds">
                    <Segments options={[30, 45, 60, 75, 90]} suffix="s" value={restSeconds} onChange={setRestSeconds} />
                  </Section>
                </>
              )}

              <Section title="Sets per exercise" note={rotMode === 'mix' ? `${mixRotMin} to ${mixRotMax} sets, then switch`
                : fixedRot === 1 ? 'New exercise every roll' : `${fixedRot} sets, then switch`}>
                <View style={{ gap: 12 }}>
                  <Segments value={rotMode} onChange={setRotMode}
                    options={[{ value: 'fixed', label: 'Same every time' }, { value: 'mix', label: 'Surprise me' }]} />
                  {rotMode === 'fixed'
                    ? <Segments options={[1, 2, 3, 4, 5, 6, 7]} value={fixedRot} onChange={setFixedRot} />
                    : <RangePicker min={mixRotMin} max={mixRotMax} setMin={setMixRotMin} setMax={setMixRotMax} options={[1, 2, 3, 4, 5, 6, 7]} />}
                </View>
              </Section>

              <Section title={isHiit ? 'Total rounds' : 'Total rolls'} style={{ marginBottom: 8 }}>
                <Segments options={[15, 20, 30, 50, 100]} value={goalRolls} onChange={setGoalRolls} />
              </Section>
            </ScrollView>

            <View style={S.footer}>
              {!isPremium && userProfile && (
                <T v="small" center style={{ marginBottom: 8 }}>
                  {isTrialExpired ? 'Free trial used. Upgrade to keep going.' : `${plural(trialLeft, 'free workout')} left`}
                </T>
              )}
              <PushButton disabled={!hasSel} icon={hasSel ? 'dice-multiple' : undefined}
                label={hasSel ? "Let's roll" : isHiit ? 'Pick at least one option' : totalSubs === 0 ? 'Pick what to train' : 'Pick some equipment'}
                onPress={() => {
                  if (!hasSel) return;
                  if (isTrialExpired) { setShowPaywall(true); return; }
                  reset(); setScreen('workout');
                }} />
            </View>
          </View>
        )}

        {/* ==================== WORKOUT ==================== */}
        {screen === 'workout' && (
          <View style={{ flex: 1 }}>
            <ScrollView contentContainerStyle={[S.page, { gap: 14 }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                <IconButton icon={done ? 'close' : 'chevron-left'} label={done ? 'Home' : log.length > 0 ? 'Save and leave workout' : 'Back to setup'}
                  onPress={leaveWorkout} />
                <View style={{ flex: 1, gap: 6 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <T style={{ fontFamily: F.bold }}>{totalRolls} of {plural(goalRolls, isHiit ? 'round' : 'roll')}</T>
                    <T color={C.muted}>{isHiit ? fmtTime(totalReps) : plural(totalReps, 'rep')}</T>
                  </View>
                  <Bar value={totalRolls / goalRolls} color="#FFF" />
                </View>
              </View>

              {/* The tray: dice, then the result, in the muscle's color */}
              {!options && (
                <View style={{ minHeight: 330, borderRadius: R.tray, padding: 20, backgroundColor: trayColor, overflow: 'hidden',
                  alignItems: 'center', justifyContent: 'center', gap: 16 }}>
                  {(done || !curEx || rolling) && <SprayArt on={trayColor} topOnly={done} />}
                  {done ? (
                    <>
                      <PipBurst />
                      <Icon name="trophy" size={64} color={C.ink} />
                      <Tag center size={46} block={C.red}>Workout complete!</Tag>
                      <View style={{ flexDirection: 'row', alignSelf: 'stretch' }}>
                        <Stat color={C.ink} labelColor={C.ink} value={totalRolls} label={isHiit ? 'rounds' : 'rolls'} />
                        <Stat color={C.ink} labelColor={C.ink} value={isHiit ? fmtTime(totalReps) : totalReps} label={isHiit ? 'time' : 'reps'} />
                        <Stat color={C.ink} labelColor={C.ink} value={uniqueCount} label="exercises" />
                      </View>
                    </>
                  ) : timerPhase && showResult ? (
                    <>
                      <TimerRing seconds={timerSeconds} total={timerPhase === 'go' ? curEx.reps : restSeconds} label={timerPhase === 'go' ? 'Go!' : 'Ease up'} />
                      <T center color={C.ink} style={{ fontFamily: F.black, fontSize: 24, lineHeight: 30 }}>{curEx.name}</T>
                      <T center color={C.ink}>{curEx.desc}</T>
                    </>
                  ) : (
                    <>
                      <DiceRow values={diceVals} size={diceSize} rolling={rolling} />
                      {showResult && (
                        <Pop key={totalRolls} style={{ alignItems: 'center' }}>
                          {call && <Tag center size={34} block={C.red}>{call}</Tag>}
                          <T center color={C.ink} style={{ fontFamily: F.black, fontSize: 54, lineHeight: 62 }}>{amount(curEx.reps)}</T>
                          <T center color={C.ink} style={{ fontFamily: F.black, fontSize: 24, lineHeight: 30 }}>{curEx.name}</T>
                          <T center color={C.ink}>{exMeta(curEx)}</T>
                          {curEx.desc ? <T center color={C.ink} style={{ marginTop: 10 }}>{curEx.desc}</T> : null}
                        </Pop>
                      )}
                      {!curEx && !rolling && (
                        <T center color={C.muted} style={{ maxWidth: 260 }}>
                          Pick an exercise, then the dice decide {isHiit ? 'how long you go' : 'how many reps you do'}.
                        </T>
                      )}
                    </>
                  )}

                  {/* One pip per set */}
                  {rotTarget > 1 && showResult && !done && (
                    <View accessible accessibilityLabel={`Set ${rotTarget - rollsLeft} of ${rotTarget}`}
                      style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 7 }}>
                      {Array.from({ length: rotTarget }, (_, i) => (
                        <View key={i} style={{ width: 15, height: 15, borderRadius: 8, borderWidth: 2.5, borderColor: C.ink,
                          backgroundColor: i < rotTarget - rollsLeft ? C.ink : 'transparent' }} />
                      ))}
                    </View>
                  )}
                </View>
              )}

              {/* Exercise picker */}
              {options && !rolling && (
                <View style={{ gap: 10 }}>
                  <T v="title">Pick your exercise</T>
                  {options.map((opt, i) => (
                    <Pressable key={opt.name} onPress={() => selectExercise(opt)} accessibilityRole="button"
                      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14,
                        borderRadius: R.panel, backgroundColor: pressed ? C.raised : C.surface })}>
                      <Die value={i + 1} size={46} face={getGC(opt.group)} pip={C.ink} rim={null} />
                      <View style={{ flex: 1 }}>
                        <T v="strong">{opt.name}</T>
                        <T v="small" color={getGC(opt.group)}>{exMeta(opt)}</T>
                        {opt.desc ? <T v="small">{opt.desc}</T> : null}
                      </View>
                    </Pressable>
                  ))}
                  <PushButton kind="light" icon="dice-multiple" label="Let the dice pick"
                    onPress={() => selectExercise(options[Math.floor(Math.random() * options.length)])} />
                </View>
              )}

              {/* Weight (strength only) */}
              {showResult && !isHiit && (
                <Panel style={{ gap: 12 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <IconButton icon="minus" label="5 pounds less" bg={C.raised}
                      onPress={() => applyWeight(typeof selectedWeight === 'number' ? Math.max(5, selectedWeight - 5) : 5)} />
                    <View style={{ flex: 1, alignItems: 'center' }}>
                      <T v="heading" color={selectedWeight === null ? C.muted : C.text}>
                        {selectedWeight === null ? 'Add weight' : fmtWeight(selectedWeight)}
                      </T>
                      {pr ? <T v="small" color={C.yellow}>{selectedWeight === pr ? `Matches your best` : `Your best: ${pr} lbs`}</T> : null}
                    </View>
                    <IconButton icon="plus" label="5 pounds more" bg={C.raised}
                      onPress={() => applyWeight(typeof selectedWeight === 'number' ? Math.min(400, selectedWeight + 5) : 5)} />
                  </View>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                    {['BW', ...Array.from({ length: 80 }, (_, i) => (i + 1) * 5)].map(w => (
                      <Chip key={w} on={selectedWeight === w} label={w === 'BW' ? 'Bodyweight' : `${w}`}
                        onPress={() => applyWeight(selectedWeight === w ? null : w)} />
                    ))}
                  </ScrollView>
                </Panel>
              )}

              {/* Sets so far */}
              {showResult && exSets.length > 0 && (
                <Panel style={{ gap: 8 }}>
                  <T v="strong">{plural(exSets.length, 'set')} done</T>
                  {lastTime ? <T v="small">Last time: {lastTime}</T> : null}
                  {exSets.map((s, idx) => (
                    <View key={idx} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <T>{amount(s.reps)}{s.weight ? ` at ${fmtWeight(s.weight).toLowerCase()}` : ''}</T>
                      {pr && typeof s.weight === 'number' && s.weight >= pr ? <T color={C.yellow} style={{ fontFamily: F.bold }}>Best</T> : null}
                    </View>
                  ))}
                </Panel>
              )}
            </ScrollView>

            {!options && (
              <View style={[S.footer, { flexDirection: 'row', gap: 10 }]}>
                {done ? (
                  <>
                    <PushButton kind="quiet" label="Summary" onPress={() => setScreen('summary')} style={{ flex: 1 }} />
                    <PushButton label="Go again" onPress={reset} style={{ flex: 1 }} />
                  </>
                ) : (
                  <>
                    {showResult && !timerPhase && (
                      <PushButton kind="quiet" icon="plus" label="Set" style={{ flex: 2 }}
                        onPress={() => {
                          rollsLeftRef.current += 1;
                          rotTargetRef.current += 1;
                          setRollsLeft(rollsLeftRef.current);
                          setRotTarget(rotTargetRef.current);
                          setGoalRolls(g => g + 1);
                        }} />
                    )}
                    <PushButton label={rollLabel} onPress={rollDice} disabled={rolling || !!timerPhase} style={{ flex: 5 }} />
                  </>
                )}
              </View>
            )}
          </View>
        )}

        {/* ==================== SUMMARY ==================== */}
        {screen === 'summary' && (
          <View style={{ flex: 1 }}>
            <ScrollView contentContainerStyle={S.page}>
              <Header title="Workout summary" onBack={() => { reset(); setScreen('landing'); }} />

              <View style={{ flexDirection: 'row', backgroundColor: C.yellow, borderRadius: R.tray, paddingVertical: 22, paddingHorizontal: 8, marginBottom: 30 }}>
                <Stat color={C.ink} labelColor={C.ink} value={totalRolls} label={isHiit ? 'rounds' : 'rolls'} />
                <Stat color={C.ink} labelColor={C.ink} value={isHiit ? fmtTime(totalReps) : totalReps} label={isHiit ? 'time' : 'reps'} />
                <Stat color={C.ink} labelColor={C.ink} value={uniqueCount} label="exercises" />
                <Stat color={C.ink} labelColor={C.ink} value={skipLog.length} label="skipped" />
              </View>

              <Section title="Muscles worked">
                <View style={{ gap: 14 }}>
                  {BODY_PART_CONFIG.filter(g => log.some(e => e.group === g.id)).map(g => {
                    const r = log.filter(e => e.group === g.id).reduce((a, b) => a + b.reps, 0);
                    return (
                      <View key={g.id} style={{ gap: 6 }}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                          <T style={{ fontFamily: F.bold }}>{g.label}</T>
                          <T color={C.muted}>{amount(r)}</T>
                        </View>
                        <Bar value={totalReps > 0 ? r / totalReps : 0} color={g.color} height={14} track={C.surface} />
                      </View>
                    );
                  })}
                </View>
              </Section>

              {skipLog.length > 0 && (
                <Section title="You kept dodging these">
                  <Panel style={{ gap: 10 }}>
                    {Object.entries(skipLog.reduce((acc, s) => { acc[s.name] = (acc[s.name] || 0) + 1; return acc; }, {}))
                      .sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, count]) => (
                        <View key={name} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
                          <T style={{ flex: 1 }}>{name}</T>
                          <T color={C.muted}>{plural(count, 'skip')}</T>
                        </View>
                      ))}
                  </Panel>
                </Section>
              )}

              <Section title="Every roll">
                <Panel style={{ gap: 12 }}>
                  {log.map((ex, i) => (
                    <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                      <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: getGC(ex.group) }} />
                      <View style={{ flex: 1 }}>
                        <T>{ex.name}</T>
                        <T v="small">{getSL(ex.sub)}{ex.weight ? `, ${fmtWeight(ex.weight).toLowerCase()}` : ''}</T>
                      </View>
                      <T style={{ fontFamily: F.bold }}>{amount(ex.reps)}</T>
                    </View>
                  ))}
                </Panel>
              </Section>
            </ScrollView>
            <View style={[S.footer, { flexDirection: 'row', gap: 10 }]}>
              <PushButton kind="quiet" label="Home" onPress={() => { reset(); setScreen('landing'); }} style={{ flex: 1 }} />
              <PushButton label="Go again" onPress={() => { reset(); setScreen('workout'); }} style={{ flex: 1 }} />
            </View>
          </View>
        )}

        {/* ==================== HISTORY ==================== */}
        {screen === 'history' && (
          <ScrollView contentContainerStyle={S.page}>
            <Header title="Past workouts" onBack={() => setScreen('landing')} />
            {workoutHistory.length === 0 ? (
              <View style={{ alignItems: 'center', paddingVertical: 50, gap: 16 }}>
                <Die value={1} size={88} />
                <T v="heading" center>Nothing logged yet</T>
                <T center color={C.muted}>Finish a workout and it shows up here.</T>
                <PushButton label="Start first workout" onPress={startSetup} style={{ alignSelf: 'stretch' }} />
              </View>
            ) : (
              <>
                <BodyHeatmap workoutHistory={workoutHistory} />
                <Section title="Workouts">
                  <View style={{ gap: 12 }}>
                    {workoutHistory.map((w, i) => {
                      const hiit = w.mode === 'hiit';
                      const total = (w.muscles || []).reduce((a, m) => a + m.reps, 0);
                      return (
                        <Panel key={w.id || i}>
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
                            <T v="heading">{formatDate(w.date)}</T>
                            <T v="small">{w.time || formatTime(w.date)}</T>
                          </View>
                          <T color={C.muted} style={{ marginTop: 2 }}>
                            {[hiit ? `HIIT for ${fmtTime(w.totalReps)}` : plural(w.totalReps, 'rep'),
                              plural(w.totalRolls, hiit ? 'round' : 'roll'), plural(w.uniqueExercises, 'exercise')].join(', ')}
                          </T>
                          {/* Share of the workout per muscle */}
                          {total > 0 && (
                            <>
                              <View style={{ flexDirection: 'row', gap: 3, height: 14, marginTop: 14, borderRadius: 7, overflow: 'hidden' }}>
                                {w.muscles.map(m => <View key={m.id} style={{ flex: m.reps, backgroundColor: getGC(m.id) }} />)}
                              </View>
                              <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 4, marginTop: 10 }}>
                                {w.muscles.map(m => (
                                  <View key={m.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                    <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: getGC(m.id) }} />
                                    <T v="small" color={C.text}>{m.label} {hiit ? `${m.reps}s` : m.reps}</T>
                                  </View>
                                ))}
                              </View>
                            </>
                          )}
                          {w.log?.length > 0 && <HistoryLogExpander log={w.log} isHiit={hiit} getSL={getSL} getGC={getGC} />}
                        </Panel>
                      );
                    })}
                  </View>
                </Section>
                <TextButton label="Clear history" color={C.danger} onPress={() => {
                  Alert.alert('Clear history?', 'This deletes every workout you have logged. It cannot be undone.', [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Clear history', style: 'destructive', onPress: async () => {
                      // Delete all workout docs from Firestore
                      if (user) {
                        const snap = await getDocs(collection(db, 'users', user.uid, 'workouts'));
                        await Promise.all(snap.docs.map(d => deleteDoc(doc(db, 'users', user.uid, 'workouts', d.id))));
                      }
                      setWorkoutHistory([]);
                    }},
                  ]);
                }} />
              </>
            )}
          </ScrollView>
        )}

        {/* ==================== ADD EXERCISE ==================== */}
        {screen === 'addExercise' && (
          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={S.page}>
              <Header title={editingId ? 'Edit exercise' : 'My exercises'} onBack={() => { resetAddForm(); setScreen('landing'); }} />

              {addSuccess ? (
                <Pop key={addSuccess} style={{ padding: 14, borderRadius: R.control, backgroundColor: C.green, marginBottom: 18 }}>
                  <T center color={C.ink} accessibilityLiveRegion="polite" style={{ fontFamily: F.bold }}>{addSuccess}</T>
                </Pop>
              ) : null}

              <Panel style={{ marginBottom: 30 }}>
                <T style={[S.label, { marginTop: 0 }]}>Muscle group</T>
                <View style={S.wrap}>
                  {BODY_PART_CONFIG.map(g => (
                    <Chip key={g.id} on={addGroup === g.id} color={g.color} label={g.label} onPress={() => { setAddGroup(g.id); setAddSub(''); }} />
                  ))}
                </View>

                {!!addGroup && (
                  <>
                    <T style={S.label}>Specific muscle</T>
                    <View style={S.wrap}>
                      {availableSubs.map(s => (
                        <Chip key={s.id} on={addSub === s.id} color={getGC(addGroup)} label={s.label} onPress={() => setAddSub(s.id)} />
                      ))}
                    </View>
                  </>
                )}

                {!!addSub && (
                  <>
                    <T style={S.label}>Equipment</T>
                    <View style={S.wrap}>
                      {EQUIP.map(eq => (
                        <Chip key={eq.id} on={addEquip === eq.id} icon={eq.icon} label={eq.label} onPress={() => setAddEquip(eq.id)} />
                      ))}
                    </View>
                  </>
                )}

                {!!addEquip && (
                  <>
                    <T style={S.label}>Name</T>
                    <TextInput value={addName} onChangeText={setAddName} accessibilityLabel="Exercise name"
                      placeholder="Standing Arnold Press" placeholderTextColor={C.muted} style={S.input} />
                  </>
                )}

                {!!addName.trim() && (
                  <>
                    <T style={S.label}>Form tip (optional)</T>
                    <TextInput value={addDesc} onChangeText={setAddDesc} accessibilityLabel="Form tip, optional"
                      placeholder="Keep your elbows tucked" placeholderTextColor={C.muted}
                      multiline numberOfLines={2} style={[S.input, { height: 84, textAlignVertical: 'top' }]} />
                  </>
                )}

                <PushButton label={editingId ? 'Save changes' : 'Add exercise'} onPress={handleSaveExercise}
                  disabled={!addGroup || !addSub || !addEquip || !addName.trim()} style={{ marginTop: 20 }} />
                {editingId && <TextButton label="Cancel" onPress={resetAddForm} style={{ marginTop: 6 }} />}
              </Panel>

              {customExercises.length > 0 && (
                <Section title={`${plural(customExercises.length, 'exercise')} added`}>
                  <View style={{ gap: 10 }}>
                    {customExercises.map((ex) => (
                      <Panel key={ex.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <View style={{ flex: 1 }}>
                          <T v="strong">{ex.name}</T>
                          <T v="small" color={getGC(ex.group)}>{exMeta(ex)}</T>
                          {ex.desc ? <T v="small">{ex.desc}</T> : null}
                        </View>
                        <IconButton icon="pencil" label={`Edit ${ex.name}`} bg={C.raised} onPress={() => handleEditExercise(ex)} />
                        <IconButton icon="trash-can-outline" label={`Delete ${ex.name}`} bg={C.raised} color={C.danger} onPress={() => handleDeleteExercise(ex.id)} />
                      </Panel>
                    ))}
                  </View>
                </Section>
              )}
            </ScrollView>
          </KeyboardAvoidingView>
        )}

        {/* ==================== SETTINGS ==================== */}
        {screen === 'settings' && (
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[S.page, { gap: 14 }]}>
            <View style={{ marginBottom: -14 }}><Header title="Settings" onBack={() => setScreen('landing')} /></View>

            <Panel>
              <T v="strong">{user?.email}</T>
              <T color={C.muted}>{isPremium ? 'Diced Pro' : `Free trial, ${plural(trialLeft, 'workout')} left`}</T>
              <T color={C.muted}>{plural(workoutHistory.length, 'workout')} logged{userProfile?.joined ? `, joined ${formatDate(`${userProfile.joined}T12:00:00`)}` : ''}</T>
              <PushButton kind="quiet" icon="logout" label="Sign out" onPress={handleSignOut} style={{ marginTop: 18 }} />
            </Panel>

            <Panel>
              <T v="strong">Delete account</T>
              <T color={C.muted} style={{ marginTop: 4 }}>
                Permanently deletes your account, workout history and custom exercises. This can't be undone.
              </T>
              {!deleteConfirming ? (
                <TextButton label="Delete my account" color={C.danger} onPress={() => setDeleteConfirming(true)} style={{ alignSelf: 'flex-start', marginTop: 8 }} />
              ) : (
                <>
                  <T style={S.label}>Enter your password to confirm</T>
                  <TextInput value={deletePassword} onChangeText={setDeletePassword} accessibilityLabel="Password"
                    placeholder="Your password" placeholderTextColor={C.muted} secureTextEntry style={S.input} />
                  {deleteError ? <T color={C.danger} style={{ marginTop: 8 }}>{deleteError}</T> : null}
                  <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
                    <PushButton kind="quiet" label="Cancel" style={{ flex: 1 }}
                      onPress={() => { setDeleteConfirming(false); setDeletePassword(''); setDeleteError(''); }} />
                    <PushButton label="Delete" busy={deleteLoading} onPress={handleDeleteAccount} style={{ flex: 1 }} />
                  </View>
                </>
              )}
            </Panel>

            <T v="small" center style={{ marginTop: 12 }}>Diced 5.3, made with love in LA</T>
          </ScrollView>
        )}

      </SafeAreaView>

      {/* ==================== ONBOARDING ==================== */}
      {showOnboarding && (() => {
        const steps = [
          { title: 'Roll the dice', color: C.yellow,
            text: 'The number you roll is how many reps you do. In HIIT mode, it sets your timer.' },
          { title: 'Pick your exercise', color: GROUP_COLORS.chest,
            text: 'You get five random choices from the muscles and equipment you picked. Too hard to choose? Let the dice pick.' },
          { title: 'Go two ways', color: C.blue,
            text: 'Strength mode counts reps. HIIT mode runs timed rounds with rest in between.' },
          { title: 'See it add up', color: C.green,
            text: 'Every roll, rep and weight is logged, so you can see which muscles are fresh and which are slacking.' },
          { title: "Let's get diced", color: GROUP_COLORS.arms,
            text: `You've got ${TRIAL_LIMIT} free workouts to try it out.` },
        ];
        const step = steps[onboardingStep];
        const isLast = onboardingStep === steps.length - 1;
        return (
          <View style={[S.overlay, { backgroundColor: step.color }]}>
            <SprayArt on={step.color} />
            <View style={{ width: '100%', maxWidth: 400, flex: 1, justifyContent: 'center', alignItems: 'center', gap: 18 }}>
              <Pop key={onboardingStep} style={{ marginBottom: 20 }}>
                <View style={{ transform: [{ rotate: onboardingStep % 2 ? '8deg' : '-8deg' }] }}>
                  <Die value={onboardingStep + 1} size={170} />
                </View>
              </Pop>
              <Tag center size={48} block={C.red}>{step.title}</Tag>
              <T center color={C.ink} style={{ fontSize: 17, lineHeight: 25, minHeight: 100 }}>{step.text}</T>
            </View>
            <View style={{ width: '100%', maxWidth: 400 }}>
              <PushButton kind="light" label={isLast ? 'Start rolling' : 'Next'}
                onPress={() => { if (isLast) setShowOnboarding(false); else setOnboardingStep(onboardingStep + 1); }} />
              <TextButton label={isLast ? ' ' : 'Skip'} disabled={isLast} color={C.ink} onPress={() => setShowOnboarding(false)} style={{ marginTop: 6 }} />
            </View>
          </View>
        );
      })()}

      {/* ==================== PAYWALL MODAL ==================== */}
      {showPaywall && (() => {
        // TODO: integrate payment (Stripe, RevenueCat, etc.)
        const comingSoon = () => Alert.alert('Coming soon', 'Payment integration is being set up. Contact juice@dicedfitness.com for early access pricing.');
        return (
          <View style={[S.overlay, { backgroundColor: C.table }]}>
            <ScrollView style={{ width: '100%', maxWidth: 400 }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', gap: 14 }}>
              <View style={{ alignItems: 'center', backgroundColor: C.yellow, borderRadius: R.tray, padding: 24, gap: 18 }}>
                <SprayArt on={C.yellow} />
                <DiceRow values={[6, 6]} size={84} rolling={false} />
                <Tag center size={48} block={C.red}>Diced Pro</Tag>
              </View>
              <Panel style={{ gap: 12 }}>
                {['Unlimited workouts', 'Full workout history', 'Custom exercises', 'Muscle status tracking', 'Priority support'].map(f => (
                  <View key={f} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <Icon name="check" color={C.yellow} />
                    <T>{f}</T>
                  </View>
                ))}
              </Panel>
              <PushButton label="Get Pro, $9.99 a month" onPress={comingSoon} />
              <PushButton kind="quiet" label="$79.99 a year (save 33%)" onPress={comingSoon} />
              <TextButton label="Maybe later" onPress={() => setShowPaywall(false)} />
            </ScrollView>
          </View>
        );
      })()}
    </View>
  );
}

// ============================================================
// SHARED STYLES
// ============================================================
// Android draws behind the system bars and RN's SafeAreaView only covers iOS.
const ANDROID_TOP = Platform.OS === 'android' ? (NativeStatusBar.currentHeight || 0) : 0;
const ANDROID_BOTTOM = Platform.OS === 'android' ? 24 : 0;

const S = {
  root: { flex: 1, backgroundColor: C.table, paddingTop: ANDROID_TOP },
  page: { padding: 18, paddingBottom: 28 + ANDROID_BOTTOM, width: '100%', maxWidth: 520, alignSelf: 'center' },
  footer: { paddingHorizontal: 18, paddingTop: 12, paddingBottom: 12 + ANDROID_BOTTOM, width: '100%', maxWidth: 520, alignSelf: 'center' },
  overlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 999,
    alignItems: 'center', paddingHorizontal: 24, paddingTop: 60, paddingBottom: 32,
  },
  label: { fontFamily: F.bold, marginTop: 18, marginBottom: 8 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  input: {
    minHeight: 52, paddingHorizontal: 16, paddingVertical: 12, borderRadius: R.control,
    backgroundColor: C.raised, color: C.text, fontFamily: F.body, fontSize: 16,
  },
};
