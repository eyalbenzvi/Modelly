import type { FinishId, MaterialId, TechId } from "./types";

export interface Technology {
  id: TechId;
  name: string;
  nameHe: string;
  summary: string;
  best: string;
  watch: string;
  /** 1 to 5, for the quick comparison. */
  strength: number;
  surface: number;
  detail: number;
  value: number;
  build: { x: number; y: number; z: number };
  layers: number[];
  defaultLayer: number;
  /** One-off file and machine preparation, ILS. */
  setup: number;
  /** ILS per machine hour (FDM, SLA). */
  hourly: number;
  /** ILS per cm³ of occupied powder chamber (SLS, MJF). */
  chamber: number;
  leadDays: number;
  parametric: boolean;
  supports: boolean;
}

export const TECHS: Record<TechId, Technology> = {
  fdm: {
    id: "fdm", name: "FDM", nameHe: "שיחול פילמנט",
    summary: "חוט פלסטיק מותך שנבנה שכבה על שכבה",
    best: "חלקים גדולים, הרבה צבעים, המחיר הנוח ביותר",
    watch: "קווי שכבות נראים לעין, חלש יותר בין השכבות",
    strength: 3, surface: 2, detail: 2, value: 5,
    build: { x: 350, y: 350, z: 350 }, layers: [0.12, 0.16, 0.2, 0.28], defaultLayer: 0.2,
    setup: 16, hourly: 6.2, chamber: 0, leadDays: 2, parametric: true, supports: true,
  },
  sla: {
    id: "sla", name: "SLA", nameHe: "שרף בהקשיית אור",
    summary: "שרף נוזלי שמתקשה באור, שכבות כמעט בלתי נראות",
    best: "מיניאטורות, טקסט קטן, משטח חלק",
    watch: "שביר יותר, רגיש לשמש ממושכת",
    strength: 2, surface: 5, detail: 5, value: 3,
    build: { x: 218, y: 123, z: 220 }, layers: [0.025, 0.05, 0.1], defaultLayer: 0.05,
    setup: 24, hourly: 9.5, chamber: 0, leadDays: 3, parametric: false, supports: true,
  },
  sls: {
    id: "sls", name: "SLS", nameHe: "סינטור לייזר באבקה",
    summary: "לייזר מאחה אבקת ניילון, בלי תמיכות בכלל",
    best: "חלקים מכניים, צורות מורכבות, חוזק אחיד",
    watch: "מגע מעט גרגרי, מבחר צבעים מצומצם",
    strength: 5, surface: 3, detail: 4, value: 2,
    build: { x: 340, y: 340, z: 560 }, layers: [0.1], defaultLayer: 0.1,
    setup: 32, hourly: 0, chamber: 0.052, leadDays: 5, parametric: false, supports: false,
  },
  mjf: {
    id: "mjf", name: "MJF", nameHe: "היתוך רב־סילוני",
    summary: "אבקת ניילון שמותכת בבת אחת בכל השכבה",
    best: "סדרות קטנות, חלקי קצה חזקים ומדויקים",
    watch: "אפור או שחור בלבד",
    strength: 5, surface: 4, detail: 4, value: 3,
    build: { x: 380, y: 284, z: 380 }, layers: [0.08], defaultLayer: 0.08,
    setup: 30, hourly: 0, chamber: 0.043, leadDays: 4, parametric: false, supports: false,
  },
};

export interface Material {
  id: MaterialId;
  name: string;
  tech: TechId;
  note: string;
  density: number;
  /** ILS per gram, including waste and margin. */
  perGram: number;
  /** Print-speed factor relative to PLA. */
  speed: number;
  minWall: number;
  tempC: number;
  strengthMpa: number;
  flexible?: boolean;
  /** Vapour / sanding smoothing is possible. */
  smoothing: boolean;
  /** Plain-language name for Simple Mode, no polymer names. */
  plain: string;
}

export const MATERIALS: Record<MaterialId, Material> = {
  pla: { id: "pla", name: "PLA Matte / Silk", tech: "fdm", note: "קשיח, מדויק ויפה. לא לרכב חם.", density: 1.26, perGram: 0.3, speed: 1, minWall: 0.9, tempC: 55, strengthMpa: 52, smoothing: true, plain: "פלסטיק קשיח בגוון מט, נעים למגע" },
  petg: { id: "petg", name: "PETG", tech: "fdm", note: "עמיד ללחות ולמכות יומיומיות.", density: 1.27, perGram: 0.34, speed: 0.82, minWall: 0.9, tempC: 72, strengthMpa: 48, smoothing: true, plain: "פלסטיק עמיד שמסתדר עם מים ונפילות קטנות" },
  asa: { id: "asa", name: "ABS / ASA", tech: "fdm", note: "עמיד לחום ולשמש, מתאים לחוץ.", density: 1.07, perGram: 0.42, speed: 0.85, minWall: 1.0, tempC: 96, strengthMpa: 44, smoothing: true, plain: "פלסטיק חזק שעומד בחום, בשמש ובעומס" },
  tpu: { id: "tpu", name: "TPU 95A", tech: "fdm", note: "גמיש כמו סוליה, סופג זעזועים.", density: 1.21, perGram: 0.52, speed: 0.36, minWall: 1.2, tempC: 80, strengthMpa: 39, flexible: true, smoothing: false, plain: "חומר גמיש וקפיצי" },
  resin: { id: "resin", name: "Standard Resin", tech: "sla", note: "חלק מאוד, הפרטים הכי קטנים.", density: 1.16, perGram: 0.62, speed: 1, minWall: 0.6, tempC: 50, strengthMpa: 46, smoothing: false, plain: "חומר חלק במיוחד ששומר על כל פרט קטן" },
  tough: { id: "tough", name: "Tough Resin", tech: "sla", note: "שרף עם גמישות קלה, פחות שביר.", density: 1.18, perGram: 0.9, speed: 0.85, minWall: 0.7, tempC: 58, strengthMpa: 55, smoothing: false, plain: "חומר חלק ומדויק שגם סופג מכות" },
  pa12: { id: "pa12", name: "Nylon PA12 (SLS)", tech: "sls", note: "חזק לכל הכיוונים, מתאים לצירים.", density: 0.98, perGram: 0.66, speed: 1, minWall: 0.8, tempC: 95, strengthMpa: 48, smoothing: true, plain: "ניילון הנדסי חזק" },
  pa12mjf: { id: "pa12mjf", name: "Nylon PA12 (MJF)", tech: "mjf", note: "צפוף וחזק, מידות עקביות בסדרה.", density: 1.01, perGram: 0.6, speed: 1, minWall: 0.6, tempC: 100, strengthMpa: 50, smoothing: true, plain: "ניילון הנדסי צפוף וחזק" },
};

export const materialsFor = (tech: TechId) => Object.values(MATERIALS).filter((m) => m.tech === tech);

export interface Swatch {
  id: string;
  name: string;
  hex: string;
  finish: FinishId;
  materials: MaterialId[];
}

export const FINISHES: Record<FinishId, { name: string; note: string }> = {
  matte: { name: "Matte", note: "מט ורך, מסתיר קווי שכבות" },
  silk: { name: "Silk", note: "מבריק כמו משי, תופס אור" },
  translucent: { name: "Translucent", note: "חצי שקוף, יפה מול אור" },
  industrial: { name: "Industrial", note: "גוון טכני אחיד ועמיד" },
};

export const SWATCHES: Swatch[] = [
  { id: "chalk", name: "לבן גיר", hex: "#efece6", finish: "matte", materials: ["pla", "petg"] },
  { id: "charcoal", name: "פחם", hex: "#34302f", finish: "matte", materials: ["pla", "petg"] },
  { id: "extruder", name: "כתום אקסטרודר", hex: "#ff5a1f", finish: "matte", materials: ["pla", "petg", "asa", "tpu"] },
  { id: "terracotta", name: "טרקוטה", hex: "#c25a3a", finish: "matte", materials: ["pla", "petg"] },
  { id: "mustard", name: "חרדל", hex: "#dba326", finish: "matte", materials: ["pla", "petg"] },
  { id: "blush", name: "אפרסק", hex: "#f0a998", finish: "matte", materials: ["pla"] },
  { id: "sage", name: "מרווה", hex: "#8fab8c", finish: "matte", materials: ["pla"] },
  { id: "pine", name: "ירוק אורן", hex: "#1f6150", finish: "matte", materials: ["pla", "petg", "asa"] },
  { id: "sky", name: "תכלת", hex: "#7db4da", finish: "matte", materials: ["pla", "petg"] },
  { id: "navy", name: "כחול לילה", hex: "#25427a", finish: "matte", materials: ["pla", "petg", "tpu"] },
  { id: "copper", name: "נחושת", hex: "#bb6a3e", finish: "silk", materials: ["pla"] },
  { id: "gold", name: "זהב", hex: "#cfa23e", finish: "silk", materials: ["pla"] },
  { id: "silver", name: "כסף", hex: "#b7bcc2", finish: "silk", materials: ["pla"] },
  { id: "emerald", name: "אמרלד", hex: "#128a64", finish: "silk", materials: ["pla"] },
  { id: "ice", name: "קרח", hex: "#cfe3ea", finish: "translucent", materials: ["petg", "resin", "tpu"] },
  { id: "amber", name: "ענבר", hex: "#f39a2e", finish: "translucent", materials: ["petg", "resin"] },
  { id: "lagoon", name: "לגונה", hex: "#3fb6bd", finish: "translucent", materials: ["petg", "resin"] },
  { id: "black", name: "שחור", hex: "#1e1d1f", finish: "industrial", materials: ["asa", "tpu", "resin", "tough", "pa12", "pa12mjf"] },
  { id: "grey", name: "אפור טכני", hex: "#868a8e", finish: "industrial", materials: ["asa", "petg", "resin", "tough", "pa12", "pa12mjf"] },
  { id: "white", name: "לבן טכני", hex: "#ecebe7", finish: "industrial", materials: ["asa", "tpu", "resin", "tough", "pa12"] },
  { id: "red", name: "אדום בטיחות", hex: "#c8262c", finish: "industrial", materials: ["asa", "petg", "tpu", "pa12"] },
  { id: "blue", name: "כחול הנדסי", hex: "#1c62b4", finish: "industrial", materials: ["asa", "petg", "pa12"] },
];

const byId = new Map(SWATCHES.map((s) => [s.id, s]));
export const swatch = (id: string): Swatch => byId.get(id) ?? SWATCHES[0];
export const swatchesFor = (material: MaterialId) => SWATCHES.filter((s) => s.materials.includes(material));

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}

/** The closest colour this material is actually stocked in. */
export function nearestSwatch(colorId: string, material: MaterialId): string {
  const options = swatchesFor(material);
  if (options.some((s) => s.id === colorId)) return colorId;
  const [r, g, b] = rgb(swatch(colorId).hex);
  let best = options[0];
  let bestD = Infinity;
  for (const s of options) {
    const [r2, g2, b2] = rgb(s.hex);
    const d = 2 * (r - r2) ** 2 + 4 * (g - g2) ** 2 + 3 * (b - b2) ** 2;
    if (d < bestD) [best, bestD] = [s, d];
  }
  return best.id;
}
