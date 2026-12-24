import type { PurposeId } from "./types";

export type CategoryId = "home" | "desk" | "parts" | "minis";

export const CATEGORIES: { id: CategoryId; name: string }[] = [
  { id: "home", name: "לבית" },
  { id: "desk", name: "לשולחן העבודה" },
  { id: "parts", name: "חלקי חילוף ומחברים" },
  { id: "minis", name: "מיניאטורות" },
];

export interface Product {
  id: string;
  name: string;
  category: CategoryId;
  line: string;
  story: string;
  color: string;
  accent: string | null;
  /** Has a separate accent body; otherwise the accent is a colour change by height. */
  accentBody: boolean;
  accentLabel: string;
  purpose: PurposeId;
  /** What S / M / L mean for this object. */
  sizes: { s: number; m: number; l: number };
  /** Changing the size would break the fit. */
  fixedFit?: string;
  yaw: number;
}

const std = { s: 0.75, m: 1, l: 1.3 };

export const PRODUCTS: Product[] = [
  { id: "planter", name: "עציץ פאות", category: "home", line: "עציץ עם צלחת ניקוז תואמת", story: "טבעות של תשע פאות משולשות ששוברות את האור, חמישה חורי ניקוז וצלחת בצבע שני.", color: "terracotta", accent: "chalk", accentBody: true, accentLabel: "הצלחת", purpose: "decor", sizes: std, yaw: 0.25 },
  { id: "vase", name: "אגרטל גלים", category: "home", line: "שנים עשר גלים שמסתובבים כלפי מעלה", story: "הקווים של ההדפסה עוקבים אחרי הסיבוב. לפרחים יבשים, או עם מבחנת מים בפנים.", color: "sky", accent: null, accentBody: false, accentLabel: "הבסיס", purpose: "decor", sizes: { s: 0.7, m: 1, l: 1.4 }, yaw: 0 },
  { id: "hook", name: "וו קיר כפול", category: "home", line: "לתיק, למגבת או לקסדה", story: "וו עמוק למטה ואחד קטן למעלה, עם שני חורי בורג שקועים.", color: "extruder", accent: null, accentBody: false, accentLabel: "החלק התחתון", purpose: "strong", sizes: std, yaw: 0.75 },
  { id: "headphones", name: "מעמד אוזניות", category: "desk", line: "קשת רחבה ששומרת על הכרית", story: "הקשת ברוחב 48 מ״מ כדי לא ללחוץ על הריפוד. הבסיס בצבע שני ומשקלו מייצב.", color: "chalk", accent: "extruder", accentBody: true, accentLabel: "הבסיס", purpose: "everyday", sizes: { s: 0.85, m: 1, l: 1.15 }, yaw: 0.55 },
  { id: "cables", name: "ארגונית כבלים", category: "desk", line: "חמישה חריצים, משלושה עובי כבל", story: "הכבל נכנס בלחיצה ונשאר. שני חריצים דקים, שניים בינוניים ואחד לכבל מסך.", color: "navy", accent: "sky", accentBody: true, accentLabel: "הבסיס", purpose: "everyday", sizes: std, fixedFit: "החריצים מתאימים לכבלים סטנדרטיים בגודל M", yaw: 0.5 },
  { id: "pencup", name: "כוס עטים כוורת", category: "desk", line: "מעטפת כוורת עם כוס פנימית", story: "המשושים קטנים כלפי מעלה וחושפים כוס פנימית בצבע שני.", color: "charcoal", accent: "mustard", accentBody: true, accentLabel: "הכוס הפנימית", purpose: "everyday", sizes: { s: 0.8, m: 1, l: 1.2 }, yaw: 0.1 },
  { id: "phone", name: "מעמד טלפון", category: "desk", line: "זווית נוחה לשיחת וידאו", story: "מחזיק טלפון לאורך או לרוחב, עם מעבר לכבל הטעינה.", color: "lagoon", accent: null, accentBody: false, accentLabel: "החלק התחתון", purpose: "everyday", sizes: { s: 0.85, m: 1, l: 1.5 }, yaw: 0.8 },
  { id: "bracket", name: "זווית חיזוק", category: "parts", line: "למדף, לשולחן או לתיקון זריז", story: "שתי צלעות חיזוק ושישה חורים שקועים לבורג 5 מ״מ.", color: "pine", accent: null, accentBody: false, accentLabel: "החלק התחתון", purpose: "strong", sizes: std, fixedFit: "חורי הברגים בקוטר 5 מ״מ רק בגודל M", yaw: 0.65 },
  { id: "knob", name: "כפתור לתנור", category: "parts", line: "חלק חילוף לציר D בקוטר 6 מ״מ", story: "מחליף את הכפתור שנשבר. סימון בצבע שני כדי לראות מרחוק איפה הלהבה.", color: "black", accent: "red", accentBody: true, accentLabel: "הסימון", purpose: "strong", sizes: { s: 0.85, m: 1, l: 1.2 }, fixedFit: "החור מתאים לציר 6 מ״מ רק בגודל M", yaw: 0.45 },
  { id: "adapter", name: "מתאם צינורות", category: "parts", line: "מעבר מ-34 ל-26 מ״מ", story: "שיניים מדורגות משני הצדדים ומשושה לאחיזה במפתח. לגינה, לשואב או לאקווריום.", color: "blue", accent: null, accentBody: false, accentLabel: "הצד הרחב", purpose: "strong", sizes: std, fixedFit: "הקטרים נכונים רק בגודל M", yaw: 0.3 },
  { id: "whale", name: "לווייתן כיס", category: "minis", line: "יושב על המדף או על המקלדת", story: "גוף עגול בלי תמיכות, עם בטן בהירה שמודפסת כחלק מהגוף.", color: "sky", accent: "chalk", accentBody: true, accentLabel: "הבטן", purpose: "decor", sizes: { s: 0.6, m: 1, l: 1.6 }, yaw: 0.6 },
  { id: "dino", name: "דינו שולחני", category: "minis", line: "שמונה פלטות גב בצבע שני", story: "ארבע רגליים יציבות, צוואר ארוך ופלטות שאפשר לצבוע בכל גוון.", color: "pine", accent: "extruder", accentBody: true, accentLabel: "הפלטות", purpose: "decor", sizes: { s: 0.6, m: 1, l: 1.7 }, yaw: 0.55 },
];

export const productById = (id: string) => PRODUCTS.find((p) => p.id === id);

/** One-click sample uploads: they go through the real upload pipeline. */
export const SAMPLES = [
  { id: "sample-gear", file: "sample-gear.stl", name: "גלגל שיניים", note: "קובץ STL תקין" },
  { id: "sample-case", file: "sample-case.obj", name: "מארז פגום", note: "OBJ עם חורים, לראות את התיקון" },
] as const;

export const sampleById = (id: string) => SAMPLES.find((s) => s.id === id);
