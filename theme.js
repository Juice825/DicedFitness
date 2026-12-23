// Diced design tokens. Screens should pull colors and type from here.

export const C = {
  table: '#23104D',    // the wall behind everything
  mortar: '#2D1760',   // brick lines on the wall
  surface: '#3A1D78',  // panels
  raised: '#51309A',   // controls sitting on panels
  text: '#FFFFFF',
  muted: '#D3C2F7',
  ink: '#170833',      // text on any bright color
  red: '#E0261B',      // the dice; primary actions
  redEdge: '#8F120B',
  yellow: '#FFE22E',
  green: '#A4EE2F',
  blue: '#19D3E6',
  danger: '#FFA39B',   // error text on dark
};

// Each muscle group owns a color. Red is reserved for dice and primary actions.
export const GROUP_COLORS = {
  chest: '#FF5FAB',
  back: '#19D3E6',
  shoulders: '#BE95FF',
  arms: '#FF9330',
  legs: '#A4EE2F',
  core: '#FFE22E',
};

export const F = {
  body: 'Rubik_500Medium',
  bold: 'Rubik_700Bold',
  black: 'Rubik_900Black',
  tag: 'SedgwickAveDisplay_400Regular', // graffiti handstyle: logo, titles, dice calls
};

export const R = { tray: 32, panel: 22, control: 14 };

// What the table calls a two-dice total.
const CALLS = {
  2: 'Snake eyes!', 3: 'Ace deuce!', 4: 'Little Joe!', 5: 'Fever five!',
  6: 'Easy six!', 7: 'Lucky seven!', 8: 'Easy eight!', 9: 'Nina!',
  10: 'Big ten!', 11: 'Yo-leven!', 12: 'Boxcars!',
};

export const callRoll = (vals) => {
  const sum = vals.reduce((a, b) => a + b, 0);
  if (vals.length === 2) {
    if (vals[0] === vals[1] && sum >= 4 && sum <= 10) {
      return { 4: 'Hard four!', 6: 'Hard six!', 8: 'Hard eight!', 10: 'Hard ten!' }[sum];
    }
    return CALLS[sum];
  }
  if (sum === vals.length * 6) return 'Max roll!';
  if (sum === vals.length) return 'Got off easy!';
  if (vals.length > 2 && vals.every(v => v === vals[0])) return 'All matching!';
  return null;
};
