import { Link } from "react-router-dom";
import { useStudio } from "../state/studio";
import { Icon, Num, useTitle } from "../ui/bits";
import { Dropzone } from "../ui/Dropzone";

export default function Upload() {
  useTitle("העלאת קובץ");
  const uploads = useStudio((s) => s.uploads);
  const remove = useStudio((s) => s.removeUpload);
  return (
    <div className="page narrow">
      <div className="page-head">
        <h1>מעלים קובץ, מקבלים מחיר</h1>
        <p>מודדים את המודל, מתקנים פגמים קטנים ומראים כמה זה עולה. הכול קורה אצלכם בדפדפן, בלי הרשמה.</p>
      </div>
      <Dropzone />
      {uploads.length > 0 && (
        <section className="recent">
          <h2>קבצים שהעליתם</h2>
          <ul>
            {uploads.map((u) => (
              <li key={u.id}>
                <Link to={`/studio/${u.id}`}><b><bdi>{u.name}</bdi></b><Num>{u.dims} mm</Num></Link>
                <button type="button" className="icon-btn" aria-label={`הסרת ${u.name} מהרשימה`} onClick={() => remove(u.id)}><Icon name="close" size={18} /></button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="checks">
        <h2>מה נבדק אוטומטית</h2>
        <ul>
          <li><b>המודל אטום</b><span>חורים, משולשים כפולים וכיוונים הפוכים מתוקנים במקום.</span></li>
          <li><b>הדפנות עבות מספיק</b><span>מודדים את העובי במאות נקודות ומשווים לחומר שבחרתם.</span></li>
          <li><b>המידות הגיוניות</b><span>קבצי STL לא זוכרים יחידות. אם זה נראה כמו אינץ׳, נשאל.</span></li>
          <li><b>זה נכנס למכונה</b><span>אם לא, נגיד מה הגודל המרבי.</span></li>
        </ul>
      </section>
    </div>
  );
}
