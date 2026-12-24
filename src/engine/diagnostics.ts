/**
 * What is wrong with a model, why it matters, and what to do about it.
 *
 * Every problem carries ready-made fixes. A fix is a complete config that has
 * been re-estimated here, so the screen never offers one that does not work.
 */
import { MATERIALS, TECHS } from "../data/materials";
import type { GeometryStats, MaterialId, PrintConfig } from "../data/types";
import { estimate, type Estimate } from "./estimate";
import { applyPurpose, switchMaterial, switchTech } from "./simple";

export type FindingId = "units" | "fit" | "mesh" | "walls" | "overhang" | "contact" | "bodies";
export type Mark = "walls" | "mesh" | "overhang";

export interface Fix {
  id: string;
  label: string;
  /** What the customer gains and gives up. */
  note: string;
  config?: PrintConfig;
  /** Convert the file's units by this factor instead. */
  factor?: number;
}

export interface Finding {
  id: FindingId;
  /** stop: cannot be ordered yet. warn: a choice worth making. ok: fine, or handled by us. */
  level: "ok" | "warn" | "stop";
  /** Everyday words. */
  title: string;
  /** What was measured. */
  what: string;
  /** What happens if it is ignored. */
  why: string;
  fixes: Fix[];
  /** The button that accepts the risk; absent when that is not possible. */
  keep?: string;
  /** Steps for whoever prefers to change the source file. */
  diy?: string[];
  /** Can be shown on the model. */
  mark?: Mark;
  /** For the Pro diagnostics list. */
  tech: { title: string; detail: string };
}

export interface DiagnoseOptions {
  /** Our own models: designed for printing, so only size and wall problems count. */
  catalogue?: boolean;
  /** Warnings the customer has already decided to live with. */
  accepted?: string[];
}

const cm = (mm: number) => `${(mm / 10).toFixed(1)} ס״מ`;
const longest = (stats: GeometryStats) => Math.max(stats.dims.x, stats.dims.y, stats.dims.z);
/** Everyday name for a process, no acronyms. */
const PROCESS = { fdm: "פלסטיק בשכבות", sla: "שרף", sls: "ניילון באבקה", mjf: "ניילון באבקה" } as const;
const TRADE: Partial<Record<MaterialId, string>> = {
  resin: "אותו גודל בדיוק ומשטח חלק. פחות עמיד למכות ולשמש.",
  tough: "אותו גודל בדיוק, וסופג מכות טוב יותר משרף רגיל.",
  pa12mjf: "אותו גודל בדיוק וחזק מאוד. מגיע באפור או בשחור.",
  pa12: "אותו גודל בדיוק וחזק מאוד. המגע מעט גרגרי.",
};

function unitsFinding(stats: GeometryStats): Finding {
  const hint = stats.unitHint!;
  const size = longest(stats);
  const all: { id: string; name: string; factor: number }[] = [
    { id: "inch", name: "אינץ׳", factor: 25.4 },
    { id: "cm", name: "סנטימטרים", factor: 10 },
    { id: "m", name: "מטרים", factor: 1000 },
  ];
  const fixes = all
    .filter((u) => size * u.factor >= 8 && size * u.factor <= 900)
    .sort((a, b) => Number(b.factor === hint.factor) - Number(a.factor === hint.factor))
    .map((u) => ({ id: u.id, label: `${cm(size * u.factor)}, הקובץ צויר ב${u.name}`, note: `נגדיל את הכול פי ${u.factor}. הצורה לא משתנה.`, factor: u.factor }));
  return {
    id: "units", level: "stop",
    title: "מה הגודל האמיתי של המודל?",
    what: `לפי הקובץ, הצד הארוך הוא ${size.toFixed(2)} מ״מ, קטן מציפורן.`,
    why: "קובץ STL שומר מספרים בלי יחידות מידה. כנראה שציירתם ביחידה אחרת, ובלי לדעת איזו נדפיס פירור.",
    fixes,
    keep: "זה באמת כל כך קטן",
    tech: { title: "יחידות לא סבירות", detail: `ממד מרבי ${size.toFixed(2)} mm, ככל הנראה ${hint.label}` },
  };
}

function fitFinding(stats: GeometryStats, config: PrintConfig, e: Estimate): Finding {
  const tech = TECHS[config.tech];
  const scale = Math.floor(e.maxScale * 100) / 100;
  const fixes: Fix[] = [];
  if (scale >= 0.1) {
    fixes.push({
      id: "shrink", label: `להקטין ל-${cm(longest(stats) * scale)} בצד הארוך`,
      note: `הגודל המרבי בשיטה הזו, ${Math.round((scale / config.scale) * 100)}% ממה שביקשתם.`, config: { ...config, scale },
    });
  }
  for (const id of ["fdm", "sls"] as const) {
    if (id === config.tech) continue;
    const next = switchTech(config, id);
    if (estimate(stats, next).fits) {
      fixes.push({ id: `tech-${id}`, label: `להשאיר את הגודל ולעבור ל${PROCESS[id]}`, note: `המכונה גדולה יותר: ${TECHS[id].build.x / 10}×${TECHS[id].build.y / 10}×${TECHS[id].build.z / 10} ס״מ.`, config: next });
    }
  }
  const d = e.plate;
  return {
    id: "fit", level: "stop",
    title: "המודל גדול מהמכונה",
    what: `ביקשתם ${[d.x, d.y, d.z].map((v) => (v / 10).toFixed(1)).join("×")} ס״מ. המקום במכונה: ${tech.build.x / 10}×${tech.build.y / 10}×${tech.build.z / 10} ס״מ.`,
    why: "אי אפשר להדפיס אותו בחתיכה אחת בגודל הזה.",
    fixes,
    diy: ["פתחו את המודל בתוכנה שבה ציירתם אותו וחתכו אותו לשני חלקים או יותר.", "הוסיפו פין וחור בין החלקים, עם מרווח של 0.2 מ״מ.", "שמרו כל חלק כ-STL נפרד והעלו אותם אחד אחרי השני."],
    tech: { title: "חורג מנפח ההדפסה", detail: `${tech.name}: ${tech.build.x}×${tech.build.y}×${tech.build.z} mm. קנה מידה מרבי ${Math.floor(e.maxScale * 100)}%` },
  };
}

function wallsFinding(stats: GeometryStats, config: PrintConfig, e: Estimate): Finding {
  const material = MATERIALS[config.material];
  const thin = e.thinMm;
  const works = (c: PrintConfig) => {
    const next = estimate(stats, c);
    return next.fits && next.thinMm >= MATERIALS[c.material].minWall;
  };
  const fixes: Fix[] = [];
  const scale = Math.ceil((material.minWall / stats.thinMm) * 100) / 100;
  const bigger = { ...config, scale };
  if (works(bigger)) {
    fixes.push({
      id: "enlarge", label: `להגדיל ל-${cm(longest(stats) * scale)} בצד הארוך`,
      note: `פי ${(scale / config.scale).toFixed(2)} מעכשיו. הדופן תגיע ל-${(stats.thinMm * scale).toFixed(1)} מ״מ. לא מתאים אם החלק צריך להתחבר למשהו.`, config: bigger,
    });
  }
  const candidates: { id: MaterialId; label: string; config: PrintConfig }[] = [
    { id: "petg", label: "לעבור לפלסטיק עמיד רגיל", config: switchMaterial(config, "petg") },
    { id: "resin", label: "להדפיס בשרף", config: applyPurpose(config, "detail", stats) },
    { id: "pa12mjf", label: "להדפיס בניילון באבקה", config: switchTech(config, "mjf") },
  ];
  for (const c of candidates) {
    if (c.config.material !== c.id || c.id === config.material || (c.id === "petg" && config.tech !== "fdm") || !works(c.config)) continue;
    fixes.push({ id: c.id, label: c.label, note: TRADE[c.id] ?? `מדפיס דפנות מ-${MATERIALS[c.id].minWall} מ״מ, באותו גודל.`, config: c.config });
  }
  const stop = thin < material.minWall * 0.5;
  return {
    id: "walls", level: stop ? "stop" : "warn",
    title: stop ? "חלק מהדפנות דקות מדי להדפסה" : "חלק מהדפנות דקות ועלולות להישבר",
    what: `מדדנו דופן של ${thin.toFixed(2)} מ״מ. בחומר שבחרתם צריך לפחות ${material.minWall} מ״מ.`,
    why: stop
      ? "בעובי כזה המדפסת מדלגת על הדופן, והחלק ייצא עם חורים או לא ייצא בכלל."
      : "האזורים האלה יודפסו, אבל יתכופפו ביד ועלולים להישבר בניקוי או בנפילה.",
    fixes,
    keep: stop ? undefined : "להדפיס כך בכל זאת",
    diy: [`פתחו את המודל בתוכנה שבה ציירתם אותו ועבו את הדפנות ל-${Math.max(1.2, material.minWall)} מ״מ לפחות.`, "ב-Fusion או ב-Tinkercad משנים את מידת הדופן. ב-Blender מוסיפים Solidify.", "שמרו כ-STL והעלו שוב."],
    mark: "walls",
    tech: { title: "דפנות דקות", detail: `${thin.toFixed(2)} mm, מינימום ל-${material.name}: ${material.minWall} mm` },
  };
}

function meshFinding(stats: GeometryStats): Finding {
  if (!stats.watertight) {
    return {
      id: "mesh", level: "warn",
      title: "נשארו פתחים בפני השטח של המודל",
      what: `תיקנו מה שאפשר אוטומטית, ונשארו ${stats.badEdges} קצוות שלא מתחברים.`,
      why: "המדפסת צריכה גוף סגור, כמו קופסה בלי חורים, כדי לדעת איפה למלא חומר. באזורים האלה ייתכן שיחסר חומר או שיתווסף מיותר, והמחיר הוא הערכה.",
      fixes: [],
      keep: "להזמין ולתת לכם לבדוק לפני ההדפסה",
      diy: ["ב-Blender: מפעילים את התוסף 3D Print Toolbox ולוחצים Make Manifold.", "ב-Meshmixer: פותחים Analysis, אחר כך Inspector, ולוחצים Auto Repair All.", "בתוכנת תכנון: בודקים שכל החלקים הם גוף מלא (Solid) ולא משטח, ומייצאים שוב.", "שמרו כ-STL והעלו שוב."],
      mark: "mesh",
      tech: { title: "הרשת לא אטומה", detail: `${stats.badEdges} קצוות פתוחים או כפולים אחרי תיקון` },
    };
  }
  const fixed = stats.repairs.length > 0;
  return {
    id: "mesh", level: "ok",
    title: fixed ? "היו פגמים בקובץ ותיקנו אותם" : "המודל סגור ותקין",
    what: fixed ? `${stats.repairs.join(", ")}.` : "אין חורים בפני השטח.",
    why: stats.holes > 0 ? "סובבו את המודל וודאו שלא סגרנו פתח שרציתם להשאיר." : "",
    fixes: [],
    tech: { title: fixed ? "הרשת תוקנה ואטומה (Manifold)" : "רשת אטומה (Manifold)", detail: fixed ? stats.repairs.join(", ") : "כל קצה משותף לשני משולשים בדיוק" },
  };
}

function overhangFinding(stats: GeometryStats, config: PrintConfig, e: Estimate): Finding {
  const tech = TECHS[config.tech];
  const share = e.areaCm2 > 0 ? e.overhangCm2 / e.areaCm2 : 0;
  const base = { id: "overhang" as const, fixes: [] as Fix[], why: "" };
  if (!tech.supports) {
    return { ...base, level: "ok", title: "אין צורך בתמיכות", what: "האבקה מחזיקה את המודל מכל הכיוונים.", tech: { title: "אין צורך בתמיכות", detail: "האבקה תומכת בחלק מכל הכיוונים" } };
  }
  const detail = `${e.overhangCm2.toFixed(1)} cm² מעל 45°, ${Math.round(share * 100)}% מהשטח. תמיכות: ${e.supportCm3.toFixed(1)} cm³`;
  if (share <= 0.12) {
    return { ...base, level: "ok", title: share > 0.02 ? "מעט תמיכות, אנחנו מסירים אותן" : "כמעט בלי תמיכות", what: "הסרה בסיסית כלולה במחיר.", tech: { title: "אזורים תלויים (Overhang)", detail } };
  }
  const fixes: Fix[] = [];
  const turned = { ...config, orientation: "beauty" as const };
  const now = stats.orientations[config.orientation].overhangMm2;
  if (stats.orientations.beauty.overhangMm2 < now * 0.8 && estimate(stats, turned).fits) {
    fixes.push({ id: "turn", label: "לסובב את המודל בהדפסה", note: `פחות תמיכות ב-${Math.round((1 - stats.orientations.beauty.overhangMm2 / now) * 100)}%. המוצר שתקבלו זהה.`, config: turned });
  }
  if (!config.cleanup) fixes.push({ id: "cleanup", label: "להוסיף ליטוש של הסימנים", note: "ליטוש ידני בנקודות שבהן התמיכות נגעו.", config: { ...config, cleanup: true } });
  const powder = switchTech(config, "sls");
  if (estimate(stats, powder).fits) fixes.push({ id: "powder", label: "להדפיס בניילון באבקה, בלי תמיכות", note: "בלי סימנים וחזק יותר. המגע מעט גרגרי ומבחר הצבעים קטן.", config: powder });
  return {
    id: "overhang", level: "warn",
    title: "יש חלקים שתלויים באוויר",
    what: `כ-${Math.round(share * 100)}% מפני השטח פונים כלפי מטה בלי משהו מתחתיהם.`,
    why: "המדפסת בונה מלמטה למעלה, אז נוסיף שם עמודי תמיכה ונסיר אותם בסוף. המודל ייצא שלם, אבל יישארו סימנים קטנים מלמטה.",
    fixes,
    keep: "בסדר, הסימנים לא מפריעים לי",
    mark: "overhang",
    tech: { title: "אזורים תלויים (Overhang)", detail },
  };
}

export function diagnose(stats: GeometryStats, config: PrintConfig, e: Estimate, options: DiagnoseOptions = {}): Finding[] {
  const accepted = options.accepted ?? [];
  // Nothing else can be judged until the size is known.
  if (stats.unitHint && !accepted.includes("units")) return [unitsFinding(stats)];

  const out: Finding[] = [];
  const material = MATERIALS[config.material];
  if (!e.fits) out.push(fitFinding(stats, config, e));
  if (e.thinMm < material.minWall) out.push(wallsFinding(stats, config, e));
  out.push(meshFinding(stats));
  const overhang = overhangFinding(stats, config, e);
  out.push(options.catalogue && overhang.level === "warn"
    ? { ...overhang, level: "ok", title: "יש תמיכות, אנחנו מסירים אותן", what: "הסרה בסיסית כלולה במחיר.", why: "", fixes: [], keep: undefined }
    : overhang);
  if (e.thinMm >= material.minWall) {
    out.push({
      id: "walls", level: "ok", title: "הדפנות עבות מספיק", what: `הדופן הדקה שמדדנו: ${e.thinMm.toFixed(1)} מ״מ.`, why: "", fixes: [],
      tech: { title: "עובי דופן תקין", detail: `${e.thinMm.toFixed(2)} mm, מינימום ${material.minWall} mm` },
    });
  }
  if (config.tech === "fdm") {
    const contact = (stats.orientations[config.orientation].contactMm2 * config.scale ** 2) / 100;
    const slim = e.plate.z / Math.max(1, Math.min(e.plate.x, e.plate.y));
    if (contact < 1.2 || slim > 4) {
      out.push({
        id: "contact", level: "ok", title: "בסיס קטן, נוסיף לו שוליים", what: "שוליים דקים שמחזיקים את המודל בזמן ההדפסה. אנחנו מסירים אותם.", why: "", fixes: [],
        tech: { title: "אחיזה חלשה במשטח", detail: `מגע ${contact.toFixed(1)} cm², יחס גובה ${slim.toFixed(1)}. יתווסף Brim` },
      });
    }
  }
  if (stats.bodies > 1) {
    out.push({ id: "bodies", level: "ok", title: `${stats.bodies} חלקים נפרדים בקובץ`, what: "מודפסים יחד ומגיעים כסט אחד.", why: "", fixes: [], tech: { title: `${stats.bodies} גופים נפרדים`, detail: "מודפסים יחד" } });
  }
  return out.map((f) => (f.level === "warn" && accepted.includes(f.id) ? { ...f, level: "ok" as const } : f));
}

export const canOrder = (findings: Finding[]) => !findings.some((f) => f.level === "stop");


// ----------------------------------------------------------- unreadable files

export interface Failure {
  title: string;
  steps: string[];
}

const CAD = [".step", ".stp", ".iges", ".igs", ".f3d", ".sldprt", ".sldasm", ".ipt", ".skp", ".blend", ".fbx", ".3dm", ".scad", ".dwg", ".dxf", ".max", ".ma", ".glb", ".gltf", ".ply", ".amf"];

/** A file we could not open: say which case it is and how to get a good one. */
export function explainFailure(fileName: string, message: string): Failure {
  const dot = fileName.lastIndexOf(".");
  const ext = dot < 0 ? "" : fileName.slice(dot).toLowerCase();
  if (CAD.includes(ext)) {
    return {
      title: `זה קובץ ${ext.slice(1).toUpperCase()}, ואנחנו צריכים STL, OBJ או 3MF`,
      steps: ["פתחו אותו בתוכנה שבה הוא נוצר.", "בחרו ייצוא (Export או Save as) ואז STL או 3MF.", "אם שואלים על יחידות, בחרו מילימטרים. העלו את הקובץ החדש."],
    };
  }
  if ([".gcode", ".bgcode", ".gco"].includes(ext)) {
    return { title: "זה קובץ הוראות למדפסת מסוימת, לא מודל", steps: ["חזרו לתוכנת ההכנה (Slicer) שבה יצרתם אותו.", "ייצאו משם את המודל כ-STL או כ-3MF והעלו אותו."] };
  }
  if ([".zip", ".rar", ".7z"].includes(ext)) {
    return { title: "זה קובץ דחוס", steps: ["פתחו אותו במחשב.", "העלו את קובץ ה-STL, ה-OBJ או ה-3MF שבפנים, אחד בכל פעם."] };
  }
  if ([".jpg", ".jpeg", ".png", ".webp", ".heic", ".pdf", ".svg"].includes(ext)) {
    return { title: "זו תמונה, וכדי להדפיס צריך מודל תלת־ממדי", steps: ["אפשר למצוא מודל מוכן באתרי שיתוף כמו Printables או Thingiverse.", "אפשר גם לבחור דגם מהקטלוג שלנו ולהתאים אותו."] };
  }
  if (message.includes("גדול מ-")) {
    return { title: message, steps: ["בתוכנת התכנון ייצאו שוב ברזולוציה Medium. בהדפסה לא רואים הבדל.", "ב-Blender: מוסיפים Decimate ביחס 0.3 ומייצאים.", "קובץ STL בפורמט Binary קטן פי חמישה בערך מ-ASCII."] };
  }
  if (message.includes("ריק מנפח")) {
    return { title: "המודל הוא משטח דק בלי עובי", steps: ["כדי להדפיס צריך גוף עם נפח.", "ב-Blender: מוסיפים Solidify בעובי 2 מ״מ. ב-Fusion: משתמשים ב-Thicken.", "ייצאו כ-STL והעלו שוב."] };
  }
  if (message.includes("הקובץ ריק")) {
    return { title: "הקובץ ריק", steps: ["כנראה שההורדה או השמירה נקטעו.", "ייצאו או הורידו אותו שוב ובדקו שהגודל שלו גדול מאפס."] };
  }
  if ([".stl", ".obj", ".3mf"].includes(ext)) {
    return { title: "הקובץ פגום ולא נפתח", steps: ["אם הורדתם אותו, הורידו שוב. אולי ההורדה נקטעה.", "אם ציירתם אותו, ייצאו שוב כ-STL בפורמט Binary.", "אם הוא נפתח אצלכם בתוכנה אחרת, שמרו אותו ממנה כ-3MF ונסו שוב."] };
  }
  return { title: "את הסוג הזה אנחנו לא יודעים לפתוח", steps: ["אנחנו קוראים STL, OBJ ו-3MF.", "ייצאו את המודל לאחד מהם והעלו שוב."] };
}
