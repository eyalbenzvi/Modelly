import type { PurposeId } from "./types";

export type CategoryId = "home" | "kitchen" | "garden" | "desk" | "tools" | "parts" | "games" | "minis" | "gifts";

export const CATEGORIES: { id: CategoryId; name: string }[] = [
  { id: "home", name: "לבית" },
  { id: "kitchen", name: "למטבח" },
  { id: "garden", name: "לגינה" },
  { id: "desk", name: "לשולחן העבודה" },
  { id: "tools", name: "כלי עבודה" },
  { id: "parts", name: "חלקים ותיקונים" },
  { id: "games", name: "משחקים" },
  { id: "minis", name: "חיות ודמויות" },
  { id: "gifts", name: "מתנות וחגים" },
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
  /** Extra words people may search for. */
  tags?: string;
}

const std = { s: 0.75, m: 1, l: 1.3 };

const FIRST: Product[] = [
  { id: "planter", name: "עציץ פאות", category: "garden", line: "עציץ עם צלחת ניקוז תואמת", story: "טבעות של תשע פאות משולשות ששוברות את האור, חמישה חורי ניקוז וצלחת בצבע שני.", color: "terracotta", accent: "chalk", accentBody: true, accentLabel: "הצלחת", purpose: "decor", sizes: std, yaw: 0.25 },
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

/** Short form for the wider catalogue; single-body models default to one colour. */
const item = (
  id: string, name: string, category: CategoryId, line: string, story: string,
  purpose: PurposeId, color: string, yaw: number,
  more: Partial<Pick<Product, "accent" | "accentLabel" | "sizes" | "fixedFit" | "tags">> = {},
): Product => ({
  id, name, category, line, story, purpose, color, yaw,
  accent: more.accent ?? null, accentBody: !!more.accent, accentLabel: more.accentLabel ?? "החלק התחתון",
  sizes: more.sizes ?? std, fixedFit: more.fixedFit, tags: more.tags,
});
const big = { s: 0.7, m: 1, l: 1.2 };
const toy = { s: 0.6, m: 1, l: 1.6 };

const MORE: Product[] = [
  item("bowl", "קערת גלים", "home", "עשרה גלים רכים, לפירות יבשים או למפתחות", "הדופן מסתובבת מעט כלפי מעלה, והגלים מקשיחים אותה.", "decor", "terracotta", 0.2, { sizes: big, tags: "קערה צלחת מרכז שולחן" }),
  item("candle", "פמוט מסולסל", "home", "לנר דק בקוטר 22 מ״מ", "רגל רחבה שלא מתהפכת. להשתמש עם כוסית מתכת או עם נר LED, הפלסטיק לא עמיד ללהבה.", "decor", "gold", 0.3, { fixedFit: "הקוטר מתאים לנר 22 מ״מ רק בגודל M", tags: "נר נרות שבת" }),
  item("lampshade", "אהיל קפלים", "home", "קפלים שמסננים את האור", "טבעת לבית מנורה E27. לנורות LED בלבד.", "decor", "chalk", 0.2, { sizes: { s: 0.85, m: 1, l: 1.25 }, tags: "מנורה תאורה אור" }),
  item("doorstop", "מעצור דלת", "home", "טריז רחב עם חריצי אחיזה", "חור בקצה כדי לתלות אותו כשלא צריך.", "strong", "extruder", 0.9, { tags: "דלת טריז" }),
  item("coaster", "תחתית פרח", "home", "עלי כותרת משובצים בצבע שני", "שפה מוגבהת שעוצרת טיפות. הדוגמה חלק מהגוף ולא מתקלפת.", "everyday", "navy", 0.3, { accent: "chalk", accentLabel: "הפרח", tags: "כוס קפה תחתיות" }),
  item("soapdish", "סבונייה מתנקזת", "home", "צלעות מורמות וחריצי ניקוז", "הסבון נשאר יבש והמים יורדים לכיור.", "everyday", "sky", 0.5, { tags: "סבון אמבטיה מקלחת" }),
  item("toothbrush", "מעמד מברשות שיניים", "home", "ארבע מברשות, מגש שאוסף מים", "הבסיס נפרד בצבע, עם שקע רדוד לטיפות.", "everyday", "chalk", 0.45, { accent: "lagoon", accentLabel: "המגש", tags: "אמבטיה מברשת" }),
  item("keyrack", "מתלה מפתחות", "home", "חמישה ווים לקיר הכניסה", "שני חורי בורג שקועים. מתאים גם לרצועות ולמסכות.", "strong", "pine", 0.45, { tags: "וו קיר מפתח כניסה" }),
  item("bookend", "תומך ספרים קשתות", "home", "שלוש קשתות זו בתוך זו", "הספרים עומדים על הבסיס והמשקל שלהם מייצב אותו.", "decor", "blush", 0.6, { sizes: { s: 0.75, m: 1, l: 1.25 }, tags: "ספר מדף ספרייה" }),
  item("lantern", "עששית מעוינים", "home", "אור מנוקד על הקיר", "לנר LED קטן. הפתחים גדלים וקטנים לסירוגין.", "decor", "mustard", 0.1, { tags: "נר תאורה אור מנורה" }),

  item("eggcup", "כוס ביצה", "kitchen", "רגל רחבה, שפה מעוגלת", "מתאימה לביצה בגודל L. לשטוף ביד במים פושרים.", "everyday", "mustard", 0.2, { tags: "ביצה ארוחת בוקר" }),
  item("napkins", "מעמד מפיות לבבות", "kitchen", "שתי קשתות עם לבבות חתוכים", "לערימה של עד 34 מ״מ.", "everyday", "sky", 0.3, { tags: "מפית שולחן" }),
  item("spoonrest", "מנוחת כף", "kitchen", "הכף נחה והשיש נקי", "שקע עמוק לראש הכף ופתח לידית.", "everyday", "terracotta", 0.5, { tags: "כף בישול כיריים" }),
  item("trivet", "תחתית כוורת לסיר", "kitchen", "משושים פתוחים שמפזרים חום", "ASA עומד עד 96°C בערך. לסירים חמים מהכיריים, לא מהתנור.", "strong", "extruder", 0.4, { sizes: big, tags: "סיר חם תחתית" }),
  item("cutterstar", "חותכן כוכב", "kitchen", "לעוגיות ולבצק סוכר", "שפה רחבה למעלה כדי ללחוץ בנוחות. לשטוף ביד.", "everyday", "lagoon", 0.4, { sizes: { s: 0.8, m: 1, l: 1.3 }, tags: "עוגיות אפייה בצק חותכנים" }),
  item("cutterheart", "חותכן לב", "kitchen", "לעוגיות ולבצק סוכר", "שפה רחבה למעלה כדי ללחוץ בנוחות. לשטוף ביד.", "everyday", "red", 0.4, { sizes: { s: 0.8, m: 1, l: 1.3 }, tags: "עוגיות אפייה בצק אהבה חותכנים" }),
  item("funnel", "משפך", "kitchen", "פייה של 15 מ״מ ולולאה לתלייה", "לבקבוקים, לתבלינים וגם למוסך.", "everyday", "amber", 0.5, { tags: "מילוי בקבוק" }),
  item("juicer", "מסחטת לימון", "kitchen", "חרוט מצולע וצלחת עם פייה", "הצלחת אוספת את המיץ ומוזגת אותו ישר לכוס.", "everyday", "mustard", 0.7, { tags: "לימון תפוז מיץ הדרים" }),
  item("scoops", "סט כפות מידה", "kitchen", "שלוש כפות: כ-33, 16 ו-8 מ״ל", "ידית שטוחה עם חור לתלייה.", "everyday", "sky", 0.4, { fixedFit: "הנפחים נכונים רק בגודל M", tags: "מדידה כפית אפייה" }),
  item("stopper", "פקק יהלום", "kitchen", "ראש פאות על פקק מצולע", "לבקבוק יין רגיל. ב-TPU הוא גם אוטם טוב יותר.", "everyday", "charcoal", 0.3, { accent: "amber", accentLabel: "היהלום", fixedFit: "הפקק מתאים לבקבוק רק בגודל M", tags: "יין בקבוק" }),

  item("plantlabels", "שלטים לצמחים", "garden", "שלישייה: עלה, נבט ופרח", "הסימן משובץ בצבע שני ולא נמחק בשמש.", "strong", "white", 0, { accent: "pine", accentLabel: "הסימן", tags: "ערוגה עציץ תבלינים" }),
  item("hangingpot", "עציץ תלוי", "garden", "עשר פאות ושלושה חורים לחוט", "ארבעה חורי ניקוז. מתאים לפוטוס ולצמחים נשפכים.", "strong", "white", 0.2, { tags: "אדנית צמח תלייה" }),
  item("spike", "זונדת השקיה", "garden", "בקבוק הפוך שמשקה לאט", "ננעצת באדמה ומשחררת מים בתשעה חורים קטנים.", "strong", "pine", 0.3, { fixedFit: "הצוואר מתאים לבקבוק רק בגודל M", tags: "השקיה מים חופשה" }),
  item("flutedpot", "עציץ עמודים", "garden", "חריצים אנכיים וצלחת תואמת", "חמישה חורי ניקוז, והצלחת בצבע שני.", "decor", "sage", 0.2, { accent: "chalk", accentLabel: "הצלחת", tags: "אדנית צמח" }),
  item("birdfeeder", "מאכיל ציפורים", "garden", "גג רחב ומגש עם שפה", "הגג מגן על הזרעים מגשם. חור למעלה לחוט תלייה.", "strong", "white", 0.4, { accent: "red", accentLabel: "הגג", sizes: big, tags: "ציפור זרעים מרפסת" }),
  item("seedtray", "מגש הנבטה", "garden", "שישה תאים עם ניקוז", "דפנות אלכסוניות שמשחררות את השתיל בשלמותו.", "everyday", "charcoal", 0.5, { sizes: { s: 0.8, m: 1, l: 1.2 }, tags: "זרעים שתיל נבטים" }),

  item("laptop", "מגביה למחשב נייד", "desk", "זוג רגליים, 6 ס״מ למעלה מאחור", "מרימות את המסך לגובה העיניים ומשאירות אוויר מתחת.", "strong", "grey", 0.8, { sizes: { s: 0.85, m: 1, l: 1.15 }, tags: "לפטופ מחשב ארגונומי" }),
  item("cardholder", "מעמד כרטיסי ביקור", "desk", "שתי שורות בהטיה נוחה", "לכרטיסים עד 90 מ״מ, כשלושים בכל שורה.", "everyday", "charcoal", 0.5, { fixedFit: "החריצים מתאימים לכרטיס רק בגודל M", tags: "כרטיס ביקור משרד" }),
  item("tray", "מגש שולחני", "desk", "ארבעה תאים לדברים הקטנים", "תא ארוך לעטים, תא רחב לטלפון ושניים לכל השאר.", "everyday", "navy", 0.5, { sizes: { s: 0.75, m: 1, l: 1.2 }, tags: "ארגונית תאים סדר" }),
  item("gamepad", "מעמד לשלט משחק", "desk", "השלט יושב בזווית ולא נשרט", "מתאים לשלטים נפוצים. הבסיס הרחב בצבע שני.", "everyday", "charcoal", 0.7, { accent: "extruder", accentLabel: "הבסיס", sizes: { s: 0.9, m: 1, l: 1.2 }, tags: "קונסולה גיימינג פלייסטיישן אקסבוקס" }),
  item("tablet", "מעמד טאבלט", "desk", "למטבח, לשרטוט או לסדרה", "שתי רגליים מחוברות בשלושה מוטות, יציב גם במגע.", "everyday", "lagoon", 0.7, { sizes: { s: 0.8, m: 1, l: 1.15 }, tags: "אייפד טאבלט מתכון" }),
  item("clamphook", "וו נצמד לשולחן", "desk", "לשולחן בעובי עד 26 מ״מ", "אוזניות או תיק, בלי לקדוח. מגיע עם בורג ידני.", "strong", "black", 0.8, { accent: "extruder", accentLabel: "הבורג", fixedFit: "הבורג מתאים רק בגודל M", tags: "אוזניות תיק מלחציים" }),
  item("lidbox", "קופסה עם מכסה", "desk", "מכסה מצולע שנכנס פנימה", "הקופסה והמכסה מודפסים זה ליד זה, מוכנים לשימוש.", "everyday", "sky", 0.5, { accent: "mustard", accentLabel: "המכסה", tags: "אחסון קופסא" }),
  item("pentower", "שלישיית כוסות עטים", "desk", "שלושה גבהים מחוברים", "לעטים, למברשות ולסרגל קצר.", "everyday", "terracotta", 0.3, { sizes: { s: 0.8, m: 1, l: 1.2 }, tags: "עט עיפרון ארגונית" }),
  item("watchstand", "עמדת שעון חכם", "desk", "שקע למטען עגול ומעבר לכבל", "השעון נטען בזווית קריאה ליד המיטה.", "everyday", "chalk", 0.5, { fixedFit: "השקע מתאים למטען 32 מ״מ רק בגודל M", tags: "אפל ווטש טעינה מטען" }),

  item("herringbone", "גלגל שיניים דו־כיווני", "parts", "22 שיניים, חור לציר 8 מ״מ", "השיניים האלכסוניות שקטות ולא דוחפות הצידה.", "strong", "grey", 0.4, { fixedFit: "המודול והחור נכונים רק בגודל M", tags: "מכניקה מנגנון שיניים" }),
  item("pulley", "גלגלת", "parts", "חריץ לחבל עד 8 מ״מ", "שקע למיסב 608 וחמישה חורי הקלה.", "strong", "blue", 0.5, { fixedFit: "המיסב מתאים רק בגודל M", tags: "חבל מיסב גלגל" }),
  item("spacers", "סט דיסקיות מרווח", "parts", "12 חלקים לברגים 5 עד 10 מ״מ", "ארבעה קטרים בשלושה גבהים: 4, 8 ו-14 מ״מ.", "strong", "black", 0.4, { fixedFit: "הקטרים נכונים רק בגודל M", tags: "שייבה דיסקית בורג" }),
  item("furniturefoot", "רגלית לרהיט", "parts", "מגביהה ב-5 ס״מ", "מתחברת בבורג אחד מלמטה, הראש נעלם בפנים.", "strong", "black", 0.3, { tags: "ספה ארון רגל" }),
  item("pipeclamp", "חבק לצינור", "parts", "לצינור 28 מ״מ, נסגר בלחיצה", "שני חורי בורג שקועים בבסיס.", "strong", "grey", 0.6, { fixedFit: "החבק מתאים לצינור 28 מ״מ רק בגודל M", tags: "אינסטלציה צינור תפס" }),
  item("grommet", "טבעת מעבר לכבלים", "parts", "לחור 60 מ״מ בשולחן", "מכסה מסתובב עם פתח לכבלים.", "everyday", "charcoal", 0.3, { accent: "grey", accentLabel: "המכסה", fixedFit: "מתאימה לחור 60 מ״מ רק בגודל M", tags: "כבל שולחן חור" }),
  item("starknob", "ידית כוכב", "parts", "שקע לאום M8", "שש אונות נוחות גם עם כפפות.", "strong", "red", 0.4, { fixedFit: "האום נכנס רק בגודל M", tags: "בורג אום כוונון" }),
  item("handle", "ידית למגירה", "parts", "מרחק ברגים 124 מ״מ", "פינות רכות ואחיזה של 38 מ״מ.", "strong", "pine", 0.6, { fixedFit: "מרחק הברגים נכון רק בגודל M", tags: "ארון מגירה מטבח" }),
  item("hinge", "ציר מודפס במקום", "parts", "יוצא מהמדפסת כבר מורכב", "שתי כנפיים וציר פנימי, שישה חורי בורג שקועים.", "strong", "blue", 0.5, { accent: "white", accentLabel: "הכנף השנייה", fixedFit: "המרווח בציר נכון רק בגודל M", tags: "דלת ארון ציר" }),
  item("cornerguard", "מגני פינות", "parts", "ארבעה, לשולחן או למדף", "ב-TPU הם רכים וסופגים מכה.", "everyday", "extruder", 0.5, { tags: "בטיחות ילדים תינוק פינה" }),

  item("dice", "קובייה ענקית", "games", "54 מ״מ, נקודות בצבע שני", "פינות מעוגלות שמתגלגלות יפה על שטיח.", "everyday", "chalk", 0.6, { accent: "charcoal", accentLabel: "הנקודות", sizes: toy, tags: "קוביה משחק ילדים" }),
  item("chess", "סט כלי שחמט", "games", "ששת הכלים בצבע אחד", "רגלי, צריח, פרש, רץ, מלכה ומלך. לסט שלם מזמינים כמה יחידות.", "detail", "white", 0.35, { sizes: { s: 0.75, m: 1, l: 1.3 }, tags: "שח מט מלך מלכה" }),
  item("tictactoe", "איקס עיגול", "games", "לוח עם תשעה כלים", "כל כלי יושב בשקע שלו, אפשר לקחת לנסיעה.", "everyday", "navy", 0.5, { accent: "mustard", accentLabel: "הכלים", tags: "משחק לוח ילדים" }),
  item("tangram", "טנגרם", "games", "שבעה חלקים, אלף צורות", "החלקים בשני צבעים ובעובי נוח לידיים קטנות.", "decor", "terracotta", 0.3, { accent: "mustard", accentLabel: "שלושה חלקים", tags: "פאזל חשיבה ילדים" }),
  item("dreidel", "סביבון", "games", "נ, ג, ה, פ בצבע שני", "האותיות משובצות בגוף ולא נמחקות.", "decor", "sky", 0.45, { accent: "chalk", accentLabel: "האותיות", sizes: toy, tags: "חנוכה חג משחק" }),
  item("rocket", "טיל לחלל", "games", "שלושה סנפירים וחלון", "עומד לבד על הסנפירים, מוכן לשיגור.", "everyday", "chalk", 0.3, { accent: "red", accentLabel: "האף והסנפירים", sizes: { s: 0.7, m: 1, l: 1.6 }, tags: "חללית צעצוע ילדים" }),
  item("car", "מכונית קלאסית", "games", "גלגלים בצבע שני", "צורה עגולה בלי פינות חדות. הגלגלים קבועים.", "everyday", "extruder", 1.05, { accent: "charcoal", accentLabel: "הגלגלים", sizes: { s: 0.7, m: 1, l: 1.6 }, tags: "אוטו רכב צעצוע ילדים" }),
  item("castle", "מגדל טירה", "games", "שיניים, שער וחרכי ירי", "חלול מבפנים, אז הוא גם כוס לעפרונות.", "everyday", "grey", 0.25, { sizes: { s: 0.7, m: 1, l: 1.5 }, tags: "טירה אביר צעצוע ילדים" }),

  item("cat", "חתול יושב", "minis", "זנב מקופל ומבט סקרן", "יושב על מדף, על צג או על ערימת ספרים.", "decor", "charcoal", 0.45, { accent: "mustard", accentLabel: "העיניים והאף", sizes: toy, tags: "חיה חתולה" }),
  item("rabbit", "ארנב", "minis", "אוזניים זקופות וזנב עגול", "גוף חלק ונעים ליד.", "decor", "blush", 0.4, { accent: "charcoal", accentLabel: "העיניים והאף", sizes: toy, tags: "חיה ארנבת פסחא" }),
  item("owl", "ינשוף", "minis", "עיניים גדולות וכנפיים צמודות", "שומר על המדף גם בלילה.", "decor", "terracotta", 0.35, { accent: "chalk", accentLabel: "העיניים והמקור", sizes: toy, tags: "ציפור לילה" }),
  item("penguin", "פינגווין", "minis", "בטן בהירה שמודפסת כחלק מהגוף", "עומד יציב על שתי כפות רחבות.", "decor", "navy", 0.4, { accent: "chalk", accentLabel: "הבטן והמקור", sizes: toy, tags: "ציפור קרח" }),
  item("turtle", "צב פאות", "minis", "שריון חתוך כמו אבן חן", "הפאות תופסות אור מכל כיוון.", "decor", "sage", 0.6, { accent: "copper", accentLabel: "השריון", sizes: toy, tags: "חיה ים" }),
  item("octopus", "תמנון", "minis", "שמונה זרועות לכל כיוון", "הזרועות פרושות, אז הוא לא נופל אף פעם.", "decor", "extruder", 0.3, { accent: "chalk", accentLabel: "העיניים", sizes: toy, tags: "ים דיונון" }),
  item("cactus", "קקטוס שלא צריך להשקות", "minis", "שתי זרועות ועציץ בצבע שני", "הצלעות הן חלק מהגוף, בלי קוצים.", "decor", "emerald", 0.15, { accent: "terracotta", accentLabel: "העציץ", sizes: toy, tags: "צמח מדבר עציץ" }),
  item("mushroom", "פטרייה מנוקדת", "minis", "כובע עם שמונה נקודות", "הנקודות והרגל באותו צבע, הכובע בצבע שני.", "decor", "chalk", 0.3, { accent: "terracotta", accentLabel: "הכובע", sizes: toy, tags: "יער פטריה" }),
  item("elephant", "פיל קטן", "minis", "חדק ארוך ואוזניים רחבות", "ארבע רגליים עבות, עומד יציב.", "decor", "sky", 0.6, { accent: "charcoal", accentLabel: "העיניים", sizes: toy, tags: "חיה ספארי" }),
  item("hedgehog", "קיפוד", "minis", "קוצים בצבע שני, קצה קהה", "אפשר לבחור לו גוון אחר לקוצים.", "decor", "blush", 0.7, { accent: "charcoal", accentLabel: "הקוצים", sizes: toy, tags: "חיה יער" }),

  item("menorah", "חנוכיית קשתות", "gifts", "תשעה קנים, השמש מורם", "לנרות חנוכה עם כוסיות מתכת, או לנרות LED. הפלסטיק לא עמיד ללהבה.", "decor", "gold", 0.25, { accent: "navy", accentLabel: "הבסיס", sizes: { s: 0.8, m: 1, l: 1.3 }, tags: "חנוכה חנוכיה נרות חג" }),
  item("mezuzah", "בית מזוזה", "gifts", "שין משובצת בצבע שני", "לקלף עד 10 ס״מ, עם שני חורים למסמרים.", "strong", "white", 0.4, { accent: "blue", accentLabel: "האות שין", fixedFit: "הקלף נכנס רק בגודל M ומעלה", tags: "יהדות דלת בית חדש" }),
  item("heartbox", "קופסת לב", "gifts", "עם מכסה שנסגר פנימה", "לתכשיט, לשוקולד או לפתק.", "decor", "terracotta", 0.2, { accent: "blush", accentLabel: "המכסה", tags: "אהבה יום הולדת קופסא" }),
  item("trophy", "גביע", "gifts", "כוכב בחזית, בסיס כבד", "לאליפות הפלאפל במשרד או לילד שניצח.", "decor", "gold", 0.3, { accent: "charcoal", accentLabel: "הבסיס והכוכב", sizes: { s: 0.7, m: 1, l: 1.5 }, tags: "פרס תחרות ניצחון" }),
  item("ringdish", "צלחת לטבעות", "gifts", "חרוט לטבעות ושקע לשאר", "שפה מנוקדת, יושבת יפה ליד הכיור.", "decor", "copper", 0.3, { tags: "תכשיטים טבעת עגילים" }),
  item("ornament", "קישוט כוכב", "gifts", "כוכב בתוך כוכב, עם לולאה", "לסוכה, לחלון או לעטיפת מתנה.", "decor", "silver", 0.35, { accent: "gold", accentLabel: "הכוכב הפנימי", sizes: { s: 0.7, m: 1, l: 1.6 }, tags: "סוכות מגן דוד תלייה חג" }),
  item("photoframe", "מסגרת לתמונה", "gifts", "לתמונה 10×15, עומדת לבד", "נכנסת מאחור ונשענת בזווית נוחה.", "decor", "chalk", 0.5, { fixedFit: "התמונה 10×15 נכנסת רק בגודל M", tags: "תמונה צילום" }),
  item("keychain", "מחזיק מפתחות בית", "gifts", "לב משובץ בצבע שני", "מתנה קטנה לבית חדש, עמידה בכיס.", "everyday", "navy", 0.3, { accent: "red", accentLabel: "הלב", sizes: { s: 0.8, m: 1, l: 1.3 }, tags: "מפתח בית חדש" }),

  item("bitholder", "מעמד ביטים", "tools", "27 שקעים למברגה, שלוש קומות", "שקע משושה 6.6 מ״מ לביט רבע אינץ׳. כל שורה גבוהה מהקודמת.", "strong", "extruder", 0.4, { fixedFit: "הביטים נכנסים רק בגודל M", tags: "ביט מברגה מברג סדנה" }),
  item("drillstand", "מעמד מקדחים", "tools", "21 מקדחים, מ-1.5 עד 10 מ״מ", "מדרגות לפי עובי, הדקים מקדימה והעבים מאחור.", "strong", "pine", 0.4, { fixedFit: "הקטרים נכונים רק בגודל M", tags: "מקדח מקדחה סדנה" }),
  item("screwdriverrack", "מתלה למברגים", "tools", "שבעה מברגים על הקיר", "חורים בארבעה גדלים ותומכות בצדדים.", "strong", "red", 0.5, { fixedFit: "החורים מתאימים רק בגודל M", tags: "מברג קיר סדנה ארגון" }),
  item("hexkeys", "מעמד מפתחות אלן", "tools", "שמונה מידות, 1.5 עד 8 מ״מ", "כל מפתח בשקע שלו, חסר אחד רואים מיד.", "strong", "blue", 0.5, { fixedFit: "השקעים נכונים רק בגודל M", tags: "אלן משושה מפתח" }),
  item("batterybox", "מעמד סוללות", "tools", "12 סוללות AA ו-8 סוללות AAA", "נשלפות בקלות ולא מתגלגלות במגירה.", "everyday", "charcoal", 0.45, { fixedFit: "הסוללות נכנסות רק בגודל M", tags: "סוללה בטריה אחסון" }),
  item("screwtray", "מגש ברגים כוורת", "tools", "שבעה תאים משושים", "דפנות אלכסוניות, קל לאסוף בורג עם אצבע אחת.", "everyday", "mustard", 0.3, { sizes: { s: 0.7, m: 1, l: 1.3 }, tags: "בורג אום מסמר ארגונית סדנה" }),
  item("pegboard", "ווים ללוח מחורר", "tools", "שישה ווים בשלושה אורכים", "ללוח עם חורי 6 מ״מ במרווח 25 מ״מ. מודפסים שוכבים ולכן חזקים.", "strong", "black", 0.2, { fixedFit: "מתאימים ללוח רק בגודל M", tags: "וו לוח קיר סדנה" }),
  item("square", "זוויתן", "tools", "90° ו-45°, עם שנתות", "גדר עבה שנצמדת לשפת הקרש. שנתות כל 5 מ״מ.", "strong", "red", 0.4, { fixedFit: "השנתות נכונות רק בגודל M", tags: "זווית סרגל נגרות מדידה" }),
  item("drillguide", "מוביל קידוח", "tools", "חורים ישרים בלי מעמד", "שש מידות, 3 עד 10 מ״מ, וחריץ בתחתית לקידוח בצינורות.", "strong", "grey", 0.5, { fixedFit: "הקטרים נכונים רק בגודל M", tags: "מקדחה קדיחה נגרות" }),
  item("centerfinder", "מאתר מרכז", "tools", "למצוא מרכז של עיגול בשני קווים", "מצמידים לשפה, מסמנים, מסובבים ומסמנים שוב.", "strong", "extruder", 0.3, { tags: "נגרות מדידה עיגול מרכז" }),
  item("radiusgauge", "מדי רדיוס", "tools", "שישה עלים, 5 עד 16 מ״מ", "כל עלה בודק פינה פנימית וחיצונית.", "detail", "white", 0.2, { fixedFit: "הרדיוסים נכונים רק בגודל M", tags: "מדידה רדיוס פינה" }),
  item("wrench", "מפתח פתוח 13/17", "tools", "קל, לא שורט, צף במים", "לאומים של פלסטיק, אופניים ואינסטלציה. לא למומנט גבוה.", "strong", "blue", 0.6, { fixedFit: "הפתחים נכונים רק בגודל M", tags: "מפתח ברגים אום אופניים" }),
  item("gclamp", "מלחציים", "tools", "פתח עד 5 ס״מ", "מסגרת רחבה ובורג ידני בצבע שני. להדבקות קלות.", "strong", "black", 0.6, { accent: "extruder", accentLabel: "הבורג", fixedFit: "הבורג מתאים למסגרת רק בגודל M", tags: "כליבה הדבקה נגרות קלמפ" }),
  item("mallet", "פטיש רך", "tools", "לא משאיר סימנים בעץ", "ראש רחב וידית שמתעבה לאחיזה. להרכבת רהיטים ולאוהל.", "strong", "black", 0.5, { accent: "red", accentLabel: "הראש", sizes: { s: 0.8, m: 1, l: 1.2 }, tags: "פטיש גומי נגרות קמפינג" }),
  item("sandingblock", "ידית שיוף", "tools", "לנייר זכוכית ברוחב 11 ס״מ", "שני חריצים שתופסים את קצות הנייר.", "strong", "pine", 0.6, { fixedFit: "הנייר נכנס בחריצים רק בגודל M", tags: "נייר זכוכית שיוף ליטוש נגרות" }),
  item("scraper", "מרית", "tools", "להב 84 מ״מ משופע", "לשפכטל, לדבק ולקרח. לא שורטת זכוכית או רצפה.", "strong", "red", 0.5, { tags: "שפכטל צבע גירוד" }),
  item("plumbbob", "אנך", "tools", "משקולת לקו אנכי ישר", "חור לחוט בראש. מומלץ מילוי 100% במצב המקצועי.", "strong", "grey", 0.3, { tags: "בנייה מדידה חוט" }),

  item("twistvase", "אגרטל מסתובב", "home", "משושה שמתפתל ונסגר", "שישים שכבות של סיבוב מהבסיס לשפה.", "decor", "emerald", 0.3, { sizes: { s: 0.7, m: 1, l: 1.5 }, tags: "פרחים אגרטל" }),
  item("shelflet", "מדפון קיר", "home", "15 ס״מ, עם שפה", "לצמח קטן, לרמקול או לטלפון ליד השקע.", "strong", "white", 0.6, { sizes: { s: 0.8, m: 1, l: 1.5 }, tags: "מדף קיר" }),
  item("incense", "מעמד לקטורת", "home", "עלה ארוך שאוסף את האפר", "המקלון עומד בהטיה מעל השקע.", "strong", "black", 0.4, { tags: "קטורת ריח" }),
  item("remotes", "מעמד שלטים", "home", "שישה תאים בשתי שורות", "לשלטים של הטלוויזיה, המזגן וכל השאר.", "everyday", "navy", 0.5, { sizes: { s: 0.85, m: 1, l: 1.15 }, tags: "שלט טלוויזיה סלון" }),

  item("sponge", "מתקן לספוג", "kitchen", "חריצים מכל הצדדים", "הספוג מתייבש מהר, והמים יורדים לכיור.", "everyday", "lagoon", 0.5, { tags: "ספוג כיור כלים" }),
  item("cutterdavid", "חותכן מגן דוד", "kitchen", "לעוגיות של חג", "שפה רחבה למעלה כדי ללחוץ בנוחות. לשטוף ביד.", "everyday", "blue", 0.4, { sizes: { s: 0.8, m: 1, l: 1.3 }, tags: "עוגיות אפייה חותכנים חנוכה" }),
  item("cutterflower", "חותכן פרח", "kitchen", "שישה עלי כותרת", "שפה רחבה למעלה כדי ללחוץ בנוחות. לשטוף ביד.", "everyday", "mustard", 0.4, { sizes: { s: 0.8, m: 1, l: 1.3 }, tags: "עוגיות אפייה חותכנים" }),
  item("pastameter", "מד ספגטי", "kitchen", "מנה לאחד, לשניים, לשלושה או לארבעה", "ממלאים את החור המתאים ויודעים כמה לבשל.", "everyday", "terracotta", 0.4, { fixedFit: "הכמויות נכונות רק בגודל M", tags: "פסטה ספגטי מדידה" }),
  item("chopsticks", "מנוחות לצ׳ופסטיקס", "kitchen", "ארבעה גלים קטנים", "מחזיקות גם מזלג או סכין.", "everyday", "navy", 0.5, { tags: "סושי מקלות" }),

  item("hosehook", "מתלה לצינור גינה", "garden", "אוכף רחב שלא מקפל את הצינור", "שלושה חורי בורג. לצינור חצי צול עד 15 מ׳.", "strong", "pine", 0.6, { sizes: { s: 0.8, m: 1, l: 1.3 }, tags: "צינור השקיה קיר" }),
  item("potfeet", "רגליות לעציץ", "garden", "ארבע, מרימות ב-2 ס״מ", "המים מתנקזים והמרפסת נשארת נקייה.", "strong", "extruder", 0.5, { tags: "אדנית מרפסת ניקוז" }),
  item("trellis", "סולם לצמח מטפס", "garden", "נעוץ בעציץ, 19 ס״מ מעל האדמה", "לפוטוס, להויה או לאפונה ריחנית.", "strong", "white", 0.3, { sizes: { s: 0.7, m: 1, l: 1.4 }, tags: "צמח מטפס תמיכה" }),

  item("usbholder", "מעמד לזיכרונות", "desk", "USB, SD ו-microSD", "שישה התקני USB, שישה כרטיסי SD וחמישה קטנים.", "everyday", "charcoal", 0.5, { fixedFit: "החריצים נכונים רק בגודל M", tags: "דיסק און קי כרטיס זיכרון צילום" }),
  item("cablespool", "גליל לכבל", "desk", "מלפפים, תוקעים את הקצה וזהו", "שני חריצים שתופסים את המחבר. לכבל עד 2 מ׳.", "everyday", "extruder", 0.5, { tags: "כבל אוזניות מטען" }),
  item("letters", "מעמד מכתבים גלי", "desk", "ארבע מחיצות בגובה עולה", "למכתבים, למחברות ולטאבלט דק.", "everyday", "sky", 0.5, { sizes: { s: 0.7, m: 1, l: 1.2 }, tags: "דואר מסמכים ניירות" }),
  item("clips", "קערית לאטבים", "desk", "עם עמוד באמצע", "הטבעות והגומיות על העמוד, האטבים מסביב.", "everyday", "chalk", 0.4, { accent: "extruder", accentLabel: "העמוד", tags: "אטב משרד סיכות" }),

  item("tubetee", "מחבר T לצינור", "parts", "לצינור 20 מ״מ", "עומק כניסה 24 מ״מ. לשלדות קלות, לא ללחץ מים.", "strong", "blue", 0.6, { fixedFit: "הקוטר נכון רק בגודל M", tags: "צינור מחבר שלדה" }),
  item("tubeelbow", "מחבר ברך לצינור", "parts", "90°, לצינור 20 מ״מ", "חור לבורג נעילה בכל צד.", "strong", "blue", 0.6, { fixedFit: "הקוטר נכון רק בגודל M", tags: "צינור מחבר שלדה זווית" }),
  item("coupler", "מצמד גמיש", "parts", "מציר 5 לציר 8 מ״מ", "חריצים שסופגים סטייה קלה בין מנוע לבורג הובלה.", "strong", "red", 0.4, { fixedFit: "הקטרים נכונים רק בגודל M", tags: "מנוע ציר מכניקה" }),
  item("ventgrille", "רשת אוורור", "parts", "לפתח 11×11 ס״מ", "שבעה להבים בהטיה וארבעה חורי בורג.", "strong", "white", 0.4, { sizes: { s: 0.8, m: 1, l: 1.3 }, tags: "אוויר איוורור מאוורר" }),
  item("bearing", "מיסב גלילים", "parts", "תשעה גלילים, מודפס מורכב", "מסתובב ישר מהמדפסת, בלי שמן.", "strong", "grey", 0.4, { accent: "extruder", accentLabel: "הגלילים", fixedFit: "המרווחים נכונים רק בגודל M", tags: "מכניקה גלגל סיבוב" }),

  item("train", "קטר", "games", "ארובה, תא נהג ושמונה גלגלים", "הגלגלים קבועים, אפשר לדחוף אותו על השטיח.", "everyday", "navy", 0.9, { accent: "extruder", accentLabel: "הגלגלים, הגג והארובה", sizes: toy, tags: "רכבת צעצוע ילדים" }),
  item("plane", "מטוס מדחף", "games", "כנפיים רחבות וחרטום עגול", "עומד על שני גלגלים וזנב.", "everyday", "extruder", 0.8, { accent: "chalk", accentLabel: "הכנפיים והמדחף", sizes: toy, tags: "אווירון צעצוע ילדים" }),
  item("boat", "סירה", "games", "תא היגוי וארובה", "לאמבטיה ולשלולית. לבחור מילוי נמוך כדי שתצוף.", "everyday", "red", 0.9, { accent: "chalk", accentLabel: "התא והארובה", sizes: toy, tags: "ספינה אמבטיה צעצוע ילדים" }),
  item("yoyo", "יו־יו", "games", "כוכב משובץ בכל צד", "ציר חלק וקצוות מעוגלים. החוט לא כלול.", "strong", "blue", 1.2, { accent: "white", accentLabel: "הכוכבים", sizes: { s: 0.85, m: 1, l: 1.15 }, tags: "יויו צעצוע ילדים" }),
  item("domino", "אבני דומינו", "games", "שמונה אבנים עם נקודות משובצות", "לסט מלא של 28 מזמינים ארבע יחידות ומשלימים.", "everyday", "chalk", 0.3, { accent: "charcoal", accentLabel: "הנקודות", tags: "משחק לוח" }),

  item("bear", "דובי", "minis", "יושב עם הרגליים קדימה", "אוזניים עגולות וחוטם בולט.", "decor", "copper", 0.35, { accent: "chalk", accentLabel: "הפנים והכפות", sizes: toy, tags: "חיה דוב" }),
  item("duck", "ברווז", "minis", "מקור רחב וזנב מורם", "מי שמסביר לו את הבאג בדרך כלל מוצא אותו.", "decor", "mustard", 0.6, { accent: "extruder", accentLabel: "המקור והעיניים", sizes: toy, tags: "ברווזון אמבטיה מתכנת" }),
  item("snail", "חילזון", "minis", "קונכייה מסתלסלת", "איטי, אבל מגיע בזמן.", "decor", "blush", 1.05, { accent: "copper", accentLabel: "הקונכייה", sizes: toy, tags: "חיה שבלול גינה" }),
  item("robot", "רובוט", "minis", "אנטנה, מסך וחיוך", "זוויות רכות ורגליים יציבות.", "decor", "sky", 0.4, { accent: "charcoal", accentLabel: "הפנים והמסך", sizes: toy, tags: "צעצוע ילדים" }),
  item("ghost", "רוח רפאים ידידותית", "minis", "שוליים גליים וידיים למעלה", "יפה במיוחד בגוון בהיר.", "decor", "chalk", 0.3, { accent: "charcoal", accentLabel: "הפנים", sizes: toy, tags: "פורים ליל כל הקדושים" }),
  item("snowman", "איש שלג", "minis", "כובע, צעיף וגזר", "לא נמס, לפחות עד 55°C.", "decor", "chalk", 0.35, { accent: "extruder", accentLabel: "הכובע, הצעיף והגזר", sizes: toy, tags: "חורף שלג" }),
  item("fish", "דג על מעמד", "minis", "סנפירים רכים, עומד לבד", "המעמד והעיניים בצבע שני.", "decor", "lagoon", 1.1, { accent: "chalk", accentLabel: "המעמד והעיניים", sizes: toy, tags: "ים אקווריום" }),

  item("hamsa", "חמסה", "gifts", "עין משובצת בצבע שני", "לולאה למטה לשרשרת או לחוט.", "decor", "navy", 0.3, { accent: "gold", accentLabel: "העין", sizes: { s: 0.6, m: 1, l: 1.5 }, tags: "מזל יהדות קיר" }),
  item("pomegranate", "רימון", "gifts", "שש צלעות וכתר בצבע שני", "לשולחן ראש השנה או למדף.", "decor", "terracotta", 0.4, { accent: "gold", accentLabel: "הכתר", sizes: toy, tags: "ראש השנה חג פרי" }),
  item("bookmark", "סימנייה לבבות", "gifts", "בעובי 2.4 מ״מ", "חמישה לבבות משובצים וחור לסרט.", "decor", "sage", 0.3, { accent: "terracotta", accentLabel: "הלבבות", sizes: { s: 0.8, m: 1, l: 1.2 }, tags: "ספר קריאה אהבה" }),
  item("caketopper", "קישוט לעוגה", "gifts", "שני לבבות שלובים", "ננעץ בעוגה בשתי רגליים.", "decor", "gold", 0.2, { tags: "חתונה יום הולדת אהבה" }),
  item("giftbox", "קופסת פאות", "gifts", "מכסה עם כדור לאחיזה", "שמונה פאות שמחזירות אור. לתכשיט או למתנה קטנה.", "decor", "emerald", 0.3, { accent: "gold", accentLabel: "המכסה", tags: "תכשיטים קופסא יום הולדת" }),
];

export const PRODUCTS: Product[] = [...FIRST, ...MORE];

const BY_ID = new Map(PRODUCTS.map((p) => [p.id, p]));
export const productById = (id: string) => BY_ID.get(id);

/** One-click sample uploads: they go through the real upload pipeline. */
export const SAMPLES = [
  { id: "sample-gear", file: "sample-gear.stl", name: "גלגל שיניים", note: "קובץ STL תקין" },
  { id: "sample-case", file: "sample-case.obj", name: "מארז פגום", note: "OBJ עם חורים, לראות את התיקון" },
] as const;

export const sampleById = (id: string) => SAMPLES.find((s) => s.id === id);
