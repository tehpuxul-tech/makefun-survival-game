// Pulau Bertahan — every tuning number and colour in one place.
// The island is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** One full day (daylight) and one night, in seconds. */
export const DAY_LENGTH = 60;
export const NIGHT_LENGTH = 30;

/** The player walks this fast, in pixels per second. */
export const PLAYER = {
  radius: 16,
  speed: 230,
  gatherRange: 100,
  gatherTime: 0.6,
  hitRange: 90,
  hitCooldown: 0.45,
};

export const VITALS = {
  healthMax: 100,
  hungerMax: 100,
  /** Hunger drained per second while awake. */
  hungerDrain: 100 / 150,
  /** Hunger drained per second extra during a storm. */
  stormHungerDrain: 0.6,
  /** Health drained per second while starving. */
  starveDrain: 2.5,
  /** Health restored per second while resting by your shelter. */
  shelterHeal: 3,
  /** Hunger restored by eating one berry. */
  berryFood: 25,
};

/** What each resource node gives, and how many hits it takes. */
export const NODE = {
  tree: { kind: 'tree', yield: 'wood', amount: 3, hits: 3, radius: 22, score: 10 },
  rock: { kind: 'rock', yield: 'stone', amount: 2, hits: 3, radius: 20, score: 10 },
  bush: { kind: 'bush', yield: 'berries', amount: 3, hits: 2, radius: 18, score: 10 },
};

/** Building costs and scores. */
export const BUILD = {
  campfire: { wood: 5, stone: 3, score: 50, lightRadius: 170 },
  shelter: { wood: 8, stone: 4, score: 150, healRadius: 130 },
};

/** The boar: how it moves, hits and dies. */
export const BOAR = {
  radius: 18,
  speed: 150,
  hp: 3,
  damage: 12,
  attackCooldown: 1.1,
  /** Boars keep this far from a lit campfire. */
  fireKeepOut: 150,
  /** Meat and score for driving one off. */
  meat: 2,
  score: 30,
};

/** Score for surviving a whole day. */
export const DAY_SCORE = 100;

/** How many nodes of each kind the island starts with (seeded). */
export const SPAWN = { tree: 14, rock: 10, bush: 9 };

/** A few nodes regrow each dawn so the island never runs dry. */
export const REGROW_PER_DAWN = { tree: 2, rock: 1, bush: 2 };

export const PALETTE = {
  waterDeep: '#14506e',
  water: '#1e6f8e',
  sand: '#e0c98f',
  sandDark: '#cbb27a',
  grass: '#5da24a',
  grassDark: '#4c8a3d',
  grassLight: '#74b45e',
  treeTrunk: '#7a5230',
  treeTop: '#2f7a33',
  treeTopLight: '#3f9a3f',
  rock: '#8d8d94',
  rockDark: '#6f6f76',
  berryBush: '#2e6b2f',
  berry: '#d43d5e',
  player: '#f2b544',
  playerDark: '#b97f22',
  boar: '#6b4a3a',
  boarDark: '#4e342a',
  fireCore: '#ffcf4d',
  fireMid: '#ff8a3d',
  fireOuter: '#e5533d',
  shelterWood: '#8a5a33',
  shelterRoof: '#5d7a45',
  panel: 'rgba(16, 24, 18, 0.78)',
  panelEdge: 'rgba(255, 255, 255, 0.18)',
  text: '#f4f1e6',
  muted: '#c9c4ae',
  danger: '#ff6b5e',
  night: 'rgba(8, 12, 40, 0.55)',
  storm: 'rgba(10, 14, 30, 0.62)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'pulau-bertahan.best';
