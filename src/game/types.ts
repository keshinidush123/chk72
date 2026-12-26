export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';

export interface TierDefinition {
  /** 1 = outermost (Pankhadi / Rajas), 7 = center (Karnika / Duryodhana) */
  tier: number;
  labelGu: string;
  sectionGu: string;
  defendersGu: string;
  motionGu: string;
  verseRef: string;
  innerRadius: number;
  outerRadius: number;
  colorBase: string;
  colorShade: string;
  colorAccent: string;
  colorStroke: string;
  /** Angular speed in radians/sec (0 for Tier 7 Karnika — Duryodhana never moves) */
  rotSpeed: number;
  /** Total formation units on this ring (sum across all 7 tiers = 72) */
  unitCount: number;
  /** Number of breachable lotus gates / seams on the ring */
  gateCount: number;
  /** Named heroes from the Drona Parva PDF */
  heroes: {
    nameGu: string;
    hp: number;
    angleOffset: number;
    role: 'maharathi' | 'gatekeeper' | 'sovereign';
    weapon: 'bow' | 'mace' | 'spear' | 'chakra';
  }[];
  guardHp: number;
  fireInterval: number;
  projectileSpeed: number;
  gateMaxHp: number;
}

/**
 * Authentic 7-tier Chakravyuha (Padmavyuha) blueprint
 * Source: Mahabharata, Drona Parva (7.33.12; 7.34.2–3, 9–10, 15, 18–20)
 * Total Guardian Formations across all 7 tiers: 18 + 15 + 12 + 11 + 7 + 8 + 1 = 72
 */
export const TIER_DEFINITIONS: TierDefinition[] = [
  {
    tier: 1,
    labelGu: 'સ્તર ૧ · પાંખડી',
    sectionGu: 'પાંખડી (સૌથી બહારનું ઘેરું)',
    defendersGu: 'રાજાઓ',
    motionGu: 'ભ્રમણ કરતા',
    verseRef: '૭.૩૪.૨',
    innerRadius: 430,
    outerRadius: 510,
    colorBase: '#d8b0c2',
    colorShade: '#b98aa0',
    colorAccent: '#8e516e',
    colorStroke: '#6f4256',
    rotSpeed: 0.11,
    unitCount: 18,
    gateCount: 4,
    heroes: [],
    guardHp: 38,
    fireInterval: 2.35,
    projectileSpeed: 215,
    gateMaxHp: 65,
  },
  {
    tier: 2,
    labelGu: 'સ્તર ૨ · કેસર',
    sectionGu: 'કેસર (તંતુ)',
    defendersGu: 'રાજકુમારો',
    motionGu: 'ભ્રમણ કરતા',
    verseRef: '૭.૩૪.૩',
    innerRadius: 356,
    outerRadius: 430,
    colorBase: '#b1b9d1',
    colorShade: '#8c96b4',
    colorAccent: '#546188',
    colorStroke: '#465070',
    rotSpeed: -0.15,
    unitCount: 15,
    gateCount: 3,
    heroes: [],
    guardHp: 46,
    fireInterval: 2.15,
    projectileSpeed: 230,
    gateMaxHp: 78,
  },
  {
    tier: 3,
    labelGu: 'સ્તર ૩ · મધ્ય ઘેરો (બાહ્ય)',
    sectionGu: 'મધ્ય ઘેરો',
    defendersGu: 'ભૂરિશ્રવા, શલ્ય, શકુનિ',
    motionGu: 'ભ્રમણ કરતા',
    verseRef: '૭.૩૪.૧૮–૨૦',
    innerRadius: 286,
    outerRadius: 356,
    colorBase: '#97b06f',
    colorShade: '#789151',
    colorAccent: '#485d27',
    colorStroke: '#3f5222',
    rotSpeed: 0.18,
    unitCount: 12,
    gateCount: 3,
    heroes: [
      { nameGu: 'ભૂરિશ્રવા', hp: 135, angleOffset: 0, role: 'maharathi', weapon: 'spear' },
      { nameGu: 'શલ્ય', hp: 145, angleOffset: (Math.PI * 2) / 3, role: 'maharathi', weapon: 'mace' },
      { nameGu: 'શકુનિ', hp: 115, angleOffset: (Math.PI * 4) / 3, role: 'maharathi', weapon: 'bow' },
    ],
    guardHp: 56,
    fireInterval: 1.95,
    projectileSpeed: 245,
    gateMaxHp: 90,
  },
  {
    tier: 4,
    labelGu: 'સ્તર ૪ · મધ્ય ઘેરો (મધ્ય)',
    sectionGu: 'મધ્ય ઘેરો',
    defendersGu: 'અશ્વત્થામા અને ધૃતરાષ્ટ્રના ૩૦ પુત્રો',
    motionGu: 'ભ્રમણ કરતા',
    verseRef: '૭.૩૪.૧૮–૨૦',
    innerRadius: 222,
    outerRadius: 286,
    colorBase: '#7d9b52',
    colorShade: '#607a39',
    colorAccent: '#364d19',
    colorStroke: '#314417',
    rotSpeed: -0.22,
    unitCount: 11,
    gateCount: 2,
    heroes: [
      { nameGu: 'અશ્વત્થામા', hp: 185, angleOffset: Math.PI * 0.15, role: 'maharathi', weapon: 'bow' },
    ],
    guardHp: 64,
    fireInterval: 1.85,
    projectileSpeed: 255,
    gateMaxHp: 105,
  },
  {
    tier: 5,
    labelGu: 'સ્તર ૫ · દ્વાર ઘેરો',
    sectionGu: 'મધ્ય ઘેરો (દ્વાર-રક્ષક)',
    defendersGu: 'જયદ્રથ (સિંધુરાજ)',
    motionGu: 'ભ્રમણ કરતો · પાછળ દ્વાર બંધ કરે',
    verseRef: '૭.૩૪.૧૮–૨૦',
    innerRadius: 164,
    outerRadius: 222,
    colorBase: '#9e8f53',
    colorShade: '#7d703b',
    colorAccent: '#4f451d',
    colorStroke: '#453c1a',
    rotSpeed: 0.25,
    unitCount: 7,
    gateCount: 2,
    heroes: [
      { nameGu: 'જયદ્રથ', hp: 220, angleOffset: -Math.PI / 2, role: 'gatekeeper', weapon: 'mace' },
    ],
    guardHp: 74,
    fireInterval: 1.75,
    projectileSpeed: 265,
    gateMaxHp: 118,
  },
  {
    tier: 6,
    labelGu: 'સ્તર ૬ · આંતરિક ઘેરો',
    sectionGu: 'આંતરિક ઘેરો',
    defendersGu: 'કર્ણ, દુઃશાસન, કૃપ',
    motionGu: 'ભ્રમણ કરતા · કેન્દ્રની નજીક',
    verseRef: '૭.૩૪.૯',
    innerRadius: 96,
    outerRadius: 164,
    colorBase: '#de9a4c',
    colorShade: '#bc782e',
    colorAccent: '#784412',
    colorStroke: '#663a10',
    rotSpeed: -0.29,
    unitCount: 8,
    gateCount: 2,
    heroes: [
      { nameGu: 'કર્ણ', hp: 265, angleOffset: -Math.PI / 2, role: 'maharathi', weapon: 'bow' },
      { nameGu: 'દુઃશાસન', hp: 210, angleOffset: Math.PI / 6, role: 'maharathi', weapon: 'mace' },
      { nameGu: 'કૃપ', hp: 195, angleOffset: (Math.PI * 5) / 6, role: 'maharathi', weapon: 'spear' },
    ],
    guardHp: 85,
    fireInterval: 1.55,
    projectileSpeed: 280,
    gateMaxHp: 132,
  },
  {
    tier: 7,
    labelGu: 'સ્તર ૭ · કર્ણિકા (કેન્દ્ર)',
    sectionGu: 'કર્ણિકા (કેન્દ્ર)',
    defendersGu: 'દુર્યોધન',
    motionGu: 'સ્થિર · હલતો નથી',
    verseRef: '૭.૩૪.૩',
    innerRadius: 0,
    outerRadius: 96,
    colorBase: '#cf7b27',
    colorShade: '#a45b16',
    colorAccent: '#5d2e07',
    colorStroke: '#522906',
    rotSpeed: 0,
    unitCount: 1,
    gateCount: 0,
    heroes: [
      { nameGu: 'દુર્યોધન', hp: 620, angleOffset: 0, role: 'sovereign', weapon: 'chakra' },
    ],
    guardHp: 0,
    fireInterval: 1.4,
    projectileSpeed: 270,
    gateMaxHp: 0,
  },
];

export const TOTAL_GUARDIANS = TIER_DEFINITIONS.reduce((acc, t) => acc + t.unitCount, 0); // 72
export const AGNEYA_MAX_CHARGES = 1;

export type ArrowStyleId = 'suvarna' | 'agni' | 'vayu' | 'vajra';

export interface ArrowStyleConfig {
  id: ArrowStyleId;
  labelGu: string;
  color: string;
  glowColor: string;
  tipColor: string;
  speed: number;
  damage: number;
  cooldown: number;
  radius: number;
  gateMult: number;
}

export const ARROW_STYLES: Record<ArrowStyleId, ArrowStyleConfig> = {
  suvarna: {
    id: 'suvarna',
    labelGu: 'સુવર્ણ',
    color: '#ffd670',
    glowColor: 'rgba(255, 214, 112, 0.36)',
    tipColor: '#fff6ce',
    speed: 640,
    damage: 24,
    cooldown: 0.19,
    radius: 5,
    gateMult: 1.0,
  },
  agni: {
    id: 'agni',
    labelGu: 'અગ્નિ',
    color: '#ff6e24',
    glowColor: 'rgba(255, 110, 36, 0.5)',
    tipColor: '#ffe89e',
    speed: 605,
    damage: 28,
    cooldown: 0.21,
    radius: 6,
    gateMult: 1.18,
  },
  vayu: {
    id: 'vayu',
    labelGu: 'વાયુ',
    color: '#80e5ff',
    glowColor: 'rgba(128, 229, 255, 0.45)',
    tipColor: '#ecfbff',
    speed: 775,
    damage: 19,
    cooldown: 0.14,
    radius: 4.5,
    gateMult: 0.92,
  },
  vajra: {
    id: 'vajra',
    labelGu: 'વજ્ર',
    color: '#d49cff',
    glowColor: 'rgba(212, 156, 255, 0.48)',
    tipColor: '#fff29e',
    speed: 695,
    damage: 34,
    cooldown: 0.26,
    radius: 6.5,
    gateMult: 1.12,
  },
};

export const ARROW_STYLE_ORDER: ArrowStyleId[] = ['suvarna', 'agni', 'vayu', 'vajra'];

export type DivyastraId =
  | 'agneyastra'
  | 'brahmastra'
  | 'narayanastra'
  | 'vasavi'
  | 'nagastra'
  | 'varunastra'
  | 'vayavyastra';

export interface DivyastraConfig {
  id: DivyastraId;
  nameGu: string;
  shortLabelGu: string;
  wieldersGu: string;
  effectGu: string;
  maxCharges: number;
  color: string;
  borderColor: string;
  bgColor: string;
  hoverBgColor: string;
  glowColor: string;
}

export const DIVYASTRA_CONFIGS: Record<DivyastraId, DivyastraConfig> = {
  agneyastra: {
    id: 'agneyastra',
    nameGu: 'આગ્નેયાસ્ત્ર',
    shortLabelGu: 'આગ્નેય',
    wieldersGu: 'અર્જુન, દ્રોણ, કૃપ',
    effectGu: 'એક જ વાર — એક અગ્નિ-તીર ૭ સળગતા તીરોમાં ફાટે, ધુમાડો અને દ્વાર પર વધુ અસર',
    maxCharges: 1,
    color: '#ff6e24',
    borderColor: '#ffe28a',
    bgColor: '#cc3f12',
    hoverBgColor: '#e04816',
    glowColor: 'rgba(255, 118, 28, 0.85)',
  },
  brahmastra: {
    id: 'brahmastra',
    nameGu: 'બ્રહ્માસ્ત્ર',
    shortLabelGu: 'બ્રહ્મ',
    wieldersGu: 'અર્જુન, અશ્વત્થામા, દ્રોણ',
    effectGu: 'એક જ વાર — આકાશમાં ફરતું તેજોચક્ર, પ્રકાશનો વરસાદ અને પ્રચંડ ધડાકો',
    maxCharges: 1,
    color: '#ffd65c',
    borderColor: '#fff5b8',
    bgColor: '#b07b0a',
    hoverBgColor: '#c98e0e',
    glowColor: 'rgba(255, 224, 110, 0.9)',
  },
  narayanastra: {
    id: 'narayanastra',
    nameGu: 'નારાયણાસ્ત્ર',
    shortLabelGu: 'નારાયણ',
    wieldersGu: 'અશ્વત્થામા',
    effectGu: 'એક જ વાર — સોનેરી તીરોનો વિશાળ વરસાદ જે બધી દિશામાં શત્રુઓને ભેદે',
    maxCharges: 1,
    color: '#f7b93e',
    borderColor: '#fff0ad',
    bgColor: '#9c5a0d',
    hoverBgColor: '#b56a12',
    glowColor: 'rgba(248, 194, 72, 0.88)',
  },
  vasavi: {
    id: 'vasavi',
    nameGu: 'વાસવી શક્તિ',
    shortLabelGu: 'વાસવી',
    wieldersGu: 'કર્ણ (ઇન્દ્ર પાસેથી)',
    effectGu: 'એક જ વાર — વીજળીની ગતિએ અચૂક વાર, ઢાલ અને રક્ષકોને આરપાર ભેદે',
    maxCharges: 1,
    color: '#fff199',
    borderColor: '#ffffff',
    bgColor: '#4c599e',
    hoverBgColor: '#5e6eb8',
    glowColor: 'rgba(200, 224, 255, 0.95)',
  },
  nagastra: {
    id: 'nagastra',
    nameGu: 'નાગાસ્ત્ર',
    shortLabelGu: 'નાગ',
    wieldersGu: 'કર્ણ (અશ્વસેનનું)',
    effectGu: 'એક જ વાર — ફૂંફાડા સાથે સર્પની જેમ લહેરાતું તીર જે શત્રુ તરફ વળે',
    maxCharges: 1,
    color: '#5ad683',
    borderColor: '#c4ffd6',
    bgColor: '#1f6b41',
    hoverBgColor: '#278250',
    glowColor: 'rgba(84, 222, 128, 0.85)',
  },
  varunastra: {
    id: 'varunastra',
    nameGu: 'વારુણાસ્ત્ર',
    shortLabelGu: 'વારુણ',
    wieldersGu: 'અર્જુન, ભૂરિશ્રવા',
    effectGu: 'એક જ વાર — જળનો વરસાદ, અગ્નિ-તીર શાંત કરે અને બાષ્પ ઊઠાવે',
    maxCharges: 1,
    color: '#4fc3ff',
    borderColor: '#cceeff',
    bgColor: '#145f8c',
    hoverBgColor: '#1a75ab',
    glowColor: 'rgba(88, 196, 255, 0.85)',
  },
  vayavyastra: {
    id: 'vayavyastra',
    nameGu: 'વાયવ્યાસ્ત્ર',
    shortLabelGu: 'વાયવ્ય',
    wieldersGu: 'અર્જુન, જયદ્રથ',
    effectGu: 'એક જ વાર — ચક્રાવત અને ધૂળની આંધી, તીરોને વિખેરી નાખે',
    maxCharges: 1,
    color: '#c9e6ea',
    borderColor: '#f2fcff',
    bgColor: '#486a73',
    hoverBgColor: '#58808a',
    glowColor: 'rgba(205, 236, 242, 0.82)',
  },
};

export const DIVYASTRA_PLAYABLE_ORDER: DivyastraId[] = [
  'agneyastra',
  'brahmastra',
  'narayanastra',
  'vasavi',
  'nagastra',
  'varunastra',
  'vayavyastra',
];

export interface DivyastraLoreEntry {
  nameGu: string;
  wieldersGu: string;
  effectGu: string;
  playable: boolean;
}

export const DIVYASTRA_LORE_ENTRIES: DivyastraLoreEntry[] = [
  ...DIVYASTRA_PLAYABLE_ORDER.map((id) => ({
    nameGu: DIVYASTRA_CONFIGS[id].nameGu,
    wieldersGu: DIVYASTRA_CONFIGS[id].wieldersGu,
    effectGu: DIVYASTRA_CONFIGS[id].effectGu,
    playable: true,
  })),
  {
    nameGu: 'પાશુપતાસ્ત્ર',
    wieldersGu: 'અર્જુન (શિવ પાસેથી)',
    effectGu: 'ત્રિશૂળ જેવો પ્રકાશ અને ત્રણે દિશામાં અગ્નિ; મહાભારતના યુદ્ધમાં પ્રયોગ થયો નથી',
    playable: false,
  },
  {
    nameGu: 'વૈષ્ણવાસ્ત્ર',
    wieldersGu: 'ભગદત્ત',
    effectGu: 'સોનેરી ચક્ર; કૃષ્ણે વક્ષસ્થળે ઝીલી લીધું અને એ માળા બની ગયું',
    playable: false,
  },
];

export interface DivyastraShot {
  number: number;
  titleGu: string;
  descGu: string;
  cameraGu: string;
}

export const DIVYASTRA_SHOT_SEQUENCE: DivyastraShot[] = [
  { number: 1, titleGu: 'મંત્ર-આવાહન', descGu: 'યોદ્ધો ધનુષ્ય ખેંચે છે; તીર પર સોનેરી પ્રકાશ ચમકે છે', cameraGu: 'ક્લોઝ-અપ, ધીમો મોશન' },
  { number: 2, titleGu: 'અગ્નિ-સ્તંભ', descGu: 'તીર છૂટે છે; આકાશમાં અગ્નિનો સ્તંભ અને સેના ઊડી જાય છે', cameraGu: 'વાઈડ શોટ, ઊંચો ખૂણો' },
  { number: 3, titleGu: 'બ્રહ્માસ્ત્ર તેજોચક્ર', descGu: 'આકાશમાં ફરતું તેજોચક્ર; નીચે ધૂળ અને ધુમાડો', cameraGu: 'આકાશ તરફ ઊભું નીચેનું દૃશ્ય' },
  { number: 4, titleGu: 'નારાયણાસ્ત્ર વર્ષા', descGu: 'સોનેરી તીરોનો વરસાદ; શરણ લેવાથી અસ્ત્ર શાંત થાય છે', cameraGu: 'સાઈડ શોટ' },
  { number: 5, titleGu: 'વાસવી શક્તિ', descGu: 'વીજળીની ગતિએ ફૂટીને પર્વત જેવા શત્રુને વીંધે છે', cameraGu: 'ટ્રેકિંગ શોટ' },
  { number: 6, titleGu: 'અગ્નિ-જળ ટક્કર', descGu: 'આગ્નેયાસ્ત્ર અને વારુણાસ્ત્રની ટક્કર; બાષ્પ અને વરસાદ', cameraGu: 'વાઈડ શોટ, અંતે ક્લોઝ-અપ' },
];

export interface ShotMilestone {
  number: number;
  titleGu: string;
  descGu: string;
  cameraGu: string;
}

export const SHOT_SEQUENCE: ShotMilestone[] = [
  {
    number: 1,
    titleGu: 'વ્યૂહ દર્શન',
    descGu: 'સાત ફરતા વલય, કેન્દ્રમાં સ્થિર દુર્યોધન',
    cameraGu: 'આકાશમાંથી ઊભું નીચેનું દૃશ્ય',
  },
  {
    number: 2,
    titleGu: 'અભિમન્યુ પ્રવેશ',
    descGu: 'બહારના સ્તર સામે રથ, ધનુષ અને બાણ',
    cameraGu: 'રથની પાછળથી ટ્રેકિંગ',
  },
  {
    number: 3,
    titleGu: 'સ્તર ભેદન',
    descGu: 'સૈનિકોને ચીરીને અંદરની તરફ પ્રયાણ',
    cameraGu: 'નીચા કોણે ધીમો મોશન',
  },
  {
    number: 4,
    titleGu: 'દ્વાર બંધ',
    descGu: 'પ્રવેશ પછી પાછળ દ્વાર બંધ, ચક્ર ફરી ઘૂમે',
    cameraGu: 'પાછળથી ઊંચો શોટ',
  },
  {
    number: 5,
    titleGu: 'મહારથી યુદ્ધ',
    descGu: 'કર્ણ, દુઃશાસન, અશ્વત્થામા, જયદ્રથ સાથે સંગ્રામ',
    cameraGu: 'ક્લોઝ-અપ અને સાઈડ શોટ',
  },
  {
    number: 6,
    titleGu: 'કર્ણિકા — અંતિમ દ્વંદ્વ',
    descGu: 'કેન્દ્રના સ્થિર દુર્યોધન સામે આમને-સામને',
    cameraGu: 'બંને ચહેરા પર ક્લોઝ-અપ',
  },
];

export type DifficultyMode = 'simple' | 'medium' | 'hard';
export type LevelId = 1 | 2 | 3;

export interface DifficultyConfig {
  id: DifficultyMode;
  labelGu: string;
  playerHp: number;
  playerShieldHp: number;
  ringSpeedMult: number;
  enemyHpMult: number;
  enemyDamageMult: number;
  enemyFireIntervalMult: number;
  enemyShieldMult: number;
  scoreMult: number;
  healDropChance: number;
}

export const DIFFICULTY_CONFIGS: Record<DifficultyMode, DifficultyConfig> = {
  simple: {
    id: 'simple',
    labelGu: 'સરળ',
    playerHp: 245,
    playerShieldHp: 135,
    ringSpeedMult: 0.76,
    enemyHpMult: 0.78,
    enemyDamageMult: 0.65,
    enemyFireIntervalMult: 1.32,
    enemyShieldMult: 0.72,
    scoreMult: 0.85,
    healDropChance: 0.28,
  },
  medium: {
    id: 'medium',
    labelGu: 'મધ્યમ',
    playerHp: 185,
    playerShieldHp: 100,
    ringSpeedMult: 1.0,
    enemyHpMult: 1.0,
    enemyDamageMult: 1.0,
    enemyFireIntervalMult: 1.0,
    enemyShieldMult: 1.0,
    scoreMult: 1.0,
    healDropChance: 0.16,
  },
  hard: {
    id: 'hard',
    labelGu: 'કઠિન',
    playerHp: 150,
    playerShieldHp: 82,
    ringSpeedMult: 1.34,
    enemyHpMult: 1.3,
    enemyDamageMult: 1.38,
    enemyFireIntervalMult: 0.78,
    enemyShieldMult: 1.35,
    scoreMult: 1.5,
    healDropChance: 0.1,
  },
};

export const DIFFICULTY_ORDER: DifficultyMode[] = ['simple', 'medium', 'hard'];

export interface LevelTheme {
  groundBase: string;
  groundGrainA: string;
  groundGrainB: string;
  groundGrainC: string;
  groundStreak: string;
  sunInner: string;
  sunMid: string;
  sunOuter: string;
  vignetteEdge: string;
  shadowColor: string;
  dustColor: string;
  isDark: boolean;
  ringColors: { base: string; shade: string; accent: string; stroke: string }[];
  vanguardBg: string;
  vanguardStroke: string;
  vanguardTitle: string;
  vanguardSub: string;
  nameplateColor: string;
  torchGlow: boolean;
}

export interface LevelConfig {
  id: LevelId;
  labelGu: string;
  titleGu: string;
  subtitleGu: string;
  ringSpeedMult: number;
  enemyHpMult: number;
  gateHpMult: number;
  enemyFireIntervalMult: number;
  enemyShieldMult: number;
  scoreMult: number;
  duryodhanaPetals: number;
  theme: LevelTheme;
}

export const LEVEL_CONFIGS: Record<LevelId, LevelConfig> = {
  1: {
    id: 1,
    labelGu: 'લેવલ ૧',
    titleGu: 'બપોરનું કુરુક્ષેત્ર',
    subtitleGu: 'પ્રથમ પદ્મવ્યૂહ · સૂર્યપ્રકાશ',
    ringSpeedMult: 1.0,
    enemyHpMult: 1.0,
    gateHpMult: 1.0,
    enemyFireIntervalMult: 1.0,
    enemyShieldMult: 1.0,
    scoreMult: 1.0,
    duryodhanaPetals: 8,
    theme: {
      groundBase: '#e7d6b6',
      groundGrainA: 'rgba(138, 102, 62, 0.11)',
      groundGrainB: 'rgba(255, 245, 224, 0.18)',
      groundGrainC: 'rgba(104, 72, 42, 0.08)',
      groundStreak: 'rgba(145, 108, 65, 0.08)',
      sunInner: 'rgba(255, 245, 210, 0.35)',
      sunMid: 'rgba(232, 208, 165, 0.08)',
      sunOuter: 'rgba(130, 88, 44, 0.2)',
      vignetteEdge: 'rgba(66, 40, 18, 0.34)',
      shadowColor: 'rgba(72, 46, 20, 0.16)',
      dustColor: '232, 206, 158',
      isDark: false,
      ringColors: [
        { base: '#d8b0c2', shade: '#b98aa0', accent: '#8e516e', stroke: '#6f4256' },
        { base: '#b1b9d1', shade: '#8c96b4', accent: '#546188', stroke: '#465070' },
        { base: '#97b06f', shade: '#789151', accent: '#485d27', stroke: '#3f5222' },
        { base: '#7d9b52', shade: '#607a39', accent: '#364d19', stroke: '#314417' },
        { base: '#9e8f53', shade: '#7d703b', accent: '#4f451d', stroke: '#453c1a' },
        { base: '#de9a4c', shade: '#bc782e', accent: '#784412', stroke: '#663a10' },
        { base: '#cf7b27', shade: '#a45b16', accent: '#5d2e07', stroke: '#522906' },
      ],
      vanguardBg: 'rgba(244, 232, 206, 0.78)',
      vanguardStroke: 'rgba(110, 74, 42, 0.45)',
      vanguardTitle: '#3b2412',
      vanguardSub: '#6b4728',
      nameplateColor: '#2b180a',
      torchGlow: false,
    },
  },
  2: {
    id: 2,
    labelGu: 'લેવલ ૨',
    titleGu: 'સંધ્યા રણભૂમિ',
    subtitleGu: 'ગોધૂલિ મહારથી સંગ્રામ · તીવ્ર વેગ',
    ringSpeedMult: 1.24,
    enemyHpMult: 1.28,
    gateHpMult: 1.22,
    enemyFireIntervalMult: 0.88,
    enemyShieldMult: 1.25,
    scoreMult: 1.5,
    duryodhanaPetals: 10,
    theme: {
      groundBase: '#cb9978',
      groundGrainA: 'rgba(102, 46, 30, 0.14)',
      groundGrainB: 'rgba(255, 210, 160, 0.15)',
      groundGrainC: 'rgba(72, 28, 22, 0.1)',
      groundStreak: 'rgba(128, 56, 32, 0.11)',
      sunInner: 'rgba(255, 198, 122, 0.34)',
      sunMid: 'rgba(196, 110, 68, 0.12)',
      sunOuter: 'rgba(76, 28, 24, 0.32)',
      vignetteEdge: 'rgba(48, 18, 14, 0.44)',
      shadowColor: 'rgba(54, 22, 16, 0.24)',
      dustColor: '238, 168, 118',
      isDark: false,
      ringColors: [
        { base: '#c9888b', shade: '#9e5d64', accent: '#6d2d37', stroke: '#57222b' },
        { base: '#b594aa', shade: '#8d6d83', accent: '#553a4e', stroke: '#442e3e' },
        { base: '#9e8c57', shade: '#7a6939', accent: '#4e421d', stroke: '#3e3416' },
        { base: '#b2744a', shade: '#8c5330', accent: '#5b3016', stroke: '#4a2610' },
        { base: '#9f6a4f', shade: '#794932', accent: '#4e2918', stroke: '#3e2012' },
        { base: '#d47f3a', shade: '#a95a20', accent: '#6c320b', stroke: '#592808' },
        { base: '#c45721', shade: '#913810', accent: '#521d05', stroke: '#421604' },
      ],
      vanguardBg: 'rgba(246, 222, 196, 0.82)',
      vanguardStroke: 'rgba(104, 42, 24, 0.52)',
      vanguardTitle: '#3a180d',
      vanguardSub: '#6b321d',
      nameplateColor: '#2c1108',
      torchGlow: true,
    },
  },
  3: {
    id: 3,
    labelGu: 'લેવલ ૩',
    titleGu: 'રાત્રિ ચક્રવ્યૂહ',
    subtitleGu: 'ચંદ્રપ્રકાશ · અંતિમ મહાસંગ્રામ',
    ringSpeedMult: 1.44,
    enemyHpMult: 1.52,
    gateHpMult: 1.42,
    enemyFireIntervalMult: 0.78,
    enemyShieldMult: 1.5,
    scoreMult: 2.0,
    duryodhanaPetals: 12,
    theme: {
      groundBase: '#1f2538',
      groundGrainA: 'rgba(148, 168, 220, 0.08)',
      groundGrainB: 'rgba(245, 225, 170, 0.07)',
      groundGrainC: 'rgba(10, 12, 24, 0.22)',
      groundStreak: 'rgba(130, 152, 204, 0.06)',
      sunInner: 'rgba(218, 228, 255, 0.16)',
      sunMid: 'rgba(72, 86, 134, 0.08)',
      sunOuter: 'rgba(10, 12, 26, 0.42)',
      vignetteEdge: 'rgba(8, 10, 22, 0.62)',
      shadowColor: 'rgba(6, 8, 18, 0.45)',
      dustColor: '198, 178, 130',
      isDark: true,
      ringColors: [
        { base: '#6e5070', shade: '#513754', accent: '#996d9c', stroke: '#c7a474' },
        { base: '#415578', shade: '#2f3f5d', accent: '#6d8abf', stroke: '#b89b6e' },
        { base: '#3d5c52', shade: '#2b433b', accent: '#6ca18d', stroke: '#c4a66a' },
        { base: '#4d5d3f', shade: '#37442c', accent: '#8ca36a', stroke: '#c8a665' },
        { base: '#6e573b', shade: '#503d27', accent: '#b89056', stroke: '#d8b468' },
        { base: '#8c4c2d', shade: '#66341c', accent: '#df8b46', stroke: '#f0c46c' },
        { base: '#a65c1f', shade: '#733c0f', accent: '#f4bc58', stroke: '#ffe08a' },
      ],
      vanguardBg: 'rgba(36, 40, 62, 0.88)',
      vanguardStroke: 'rgba(218, 178, 104, 0.55)',
      vanguardTitle: '#fae9c2',
      vanguardSub: '#d4be8e',
      nameplateColor: '#fff2cc',
      torchGlow: true,
    },
  },
};

export const LEVEL_ORDER: LevelId[] = [1, 2, 3];

export interface HudSnapshot {
  state: GameState;
  difficulty: DifficultyMode;
  level: LevelId;
  hp: number;
  maxHp: number;
  shieldHp: number;
  shieldMaxHp: number;
  shieldActive: boolean;
  shieldBroken: boolean;
  shieldRecoverPct: number; // 0..1 when reforging after break
  dashCharge: number; // 0..1
  agneyaCharges: number;
  agneyaMaxCharges: number;
  activeDivyastra: DivyastraId;
  divyastraCharges: Record<DivyastraId, number>;
  enemyDivyastraLeft: number;
  arrowStyle: ArrowStyleId;
  score: number;
  bestScore: number;
  currentTier: number; // 0 = outside, 1..7 = inside that ring
  deepestTier: number; // 0..7
  defeatedCount: number;
  totalGuardians: number;
  elapsedSec: number;
  sealedTier: number; // highest tier whose gate has slammed shut behind player
  shotNumber: number; // 1..6
  eventBannerGu: string | null;
  activeBoss: {
    nameGu: string;
    tier: number;
    hp: number;
    maxHp: number;
    shieldHp: number;
    shieldMaxHp: number;
    shieldBroken: boolean;
  } | null;
  muted: boolean;
  combo: number;
}

export interface SavedStats {
  bestScore: number;
  bestTimeSec: number | null;
  highestTier: number;
  victories: number;
  highestLevelCleared: number;
}

export const STORAGE_KEY = 'chakravyuh72_stats_v1';
export const PDF_ASSET_URL = '/assets/aistudio/Chakravyuha_7_star_prompt_73dc0118.pdf';
