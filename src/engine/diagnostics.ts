import { MATERIALS, TECHS } from "../data/materials";
import type { GeometryStats, PrintConfig } from "../data/types";
import type { Estimate } from "./estimate";

export interface Finding {
  id: "fit" | "mesh" | "walls" | "overhang" | "contact" | "bodies" | "units";
  level: "ok" | "warn" | "stop";
  title: string;
  detail: string;
  /** Same thing for someone who never printed; null = not worth their attention. */
  plain: string | null;
}

const cm = (mm: number) => (mm / 10).toFixed(1);

export function diagnose(stats: GeometryStats, config: PrintConfig, e: Estimate): Finding[] {
  const tech = TECHS[config.tech];
  const material = MATERIALS[config.material];
  const out: Finding[] = [];

  if (!e.fits) {
    out.push({
      id: "fit", level: "stop",
      title: "חורג מנפח ההדפסה",
      detail: `נפח ${tech.name}: ${tech.build.x}×${tech.build.y}×${tech.build.z} מ״מ. קנה המידה המרבי: ${Math.floor(e.maxScale * 100)}%`,
      plain: `גדול מדי למכונה. הגובה המרבי: ${cm(stats.dims.z * e.maxScale)} ס״מ`,
    });
  }

  if (!stats.watertight) {
    out.push({
      id: "mesh", level: "warn", title: "הרשת עדיין לא אטומה",
      detail: `${stats.badEdges} קצוות פתוחים או כפולים אחרי תיקון. הנפח והמחיר הם הערכה`,
      plain: "בקובץ יש פגמים שלא נסגרו אוטומטית. נבדוק ידנית לפני הדפסה",
    });
  } else if (stats.repairs.length > 0) {
    out.push({ id: "mesh", level: "ok", title: "הרשת תוקנה ואטומה (Manifold)", detail: stats.repairs.join(", "), plain: "מצאנו פגמים קטנים בקובץ ותיקנו אותם" });
  } else {
    out.push({ id: "mesh", level: "ok", title: "רשת אטומה (Manifold)", detail: "כל קצה משותף לשני משולשים בדיוק", plain: null });
  }

  if (e.thinMm < material.minWall) {
    const need = Math.ceil((material.minWall / stats.thinMm) * 100);
    out.push({
      id: "walls", level: e.thinMm < material.minWall * 0.5 ? "stop" : "warn", title: "דפנות דקות",
      detail: `נמדדו ${e.thinMm.toFixed(2)} מ״מ, המינימום ל-${material.name} הוא ${material.minWall} מ״מ. קנה מידה ${need}% יפתור`,
      plain: "יש אזורים דקים שעלולים להישבר. כדאי להגדיל את המודל",
    });
  } else {
    out.push({ id: "walls", level: "ok", title: "עובי דופן תקין", detail: `הדופן הדקה: ${e.thinMm.toFixed(2)} מ״מ, מינימום ${material.minWall} מ״מ`, plain: null });
  }

  const share = e.areaCm2 > 0 ? e.overhangCm2 / e.areaCm2 : 0;
  if (!tech.supports) {
    out.push({ id: "overhang", level: "ok", title: "אין צורך בתמיכות", detail: "האבקה תומכת בחלק מכל הכיוונים", plain: null });
  } else if (share > 0.02) {
    out.push({
      id: "overhang", level: share > 0.12 ? "warn" : "ok", title: "אזורים תלויים (Overhang)",
      detail: `${e.overhangCm2.toFixed(1)} סמ״ר מעל 45°, כ-${Math.round(share * 100)}% מהשטח. תמיכות: ${e.supportCm3.toFixed(1)} סמ״ק`,
      plain: null,
    });
  } else {
    out.push({ id: "overhang", level: "ok", title: "כמעט בלי תמיכות", detail: `${e.overhangCm2.toFixed(1)} סמ״ר מעל 45°`, plain: null });
  }

  if (tech.id === "fdm") {
    const pose = stats.orientations[config.orientation];
    const contact = (pose.contactMm2 * config.scale ** 2) / 100;
    const slim = e.plate.z / Math.max(1, Math.min(e.plate.x, e.plate.y));
    if (contact < 1.2 || slim > 4) {
      out.push({ id: "contact", level: "warn", title: "אחיזה חלשה במשטח", detail: `שטח מגע ${contact.toFixed(1)} סמ״ר ביחס גובה ${slim.toFixed(1)}. נוסיף שוליים (Brim)`, plain: null });
    }
  }
  if (stats.bodies > 1) {
    out.push({ id: "bodies", level: "ok", title: `${stats.bodies} גופים נפרדים`, detail: "מודפסים יחד ומגיעים כסט אחד", plain: null });
  }
  return out;
}

export const canOrder = (findings: Finding[]) => !findings.some((f) => f.level === "stop");
