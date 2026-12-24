import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { SAMPLES } from "../data/products";
import { ACCEPTED, MAX_FILE_MB } from "../engine/geometry";
import { importFile } from "../engine/models";
import { useStudio } from "../state/studio";
import { Icon, Num } from "./bits";

export function useImport() {
  const navigate = useNavigate();
  const addUpload = useStudio((s) => s.addUpload);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const take = async (file: File | undefined) => {
    if (!file || busy) return;
    setError(null);
    setBusy(file.name);
    try {
      const { source, name, model } = await importFile(file);
      addUpload(source, name, model.stats);
      navigate(`/studio/${source}`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };
  return { busy, error, take };
}

export function Dropzone({ compact }: { compact?: boolean }) {
  const { busy, error, take } = useImport();
  const [over, setOver] = useState(false);
  const [touch] = useState(() => matchMedia("(hover: none)").matches);
  const input = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  return (
    <div className="drop-wrap">
      <div
        className={`drop ${over ? "over" : ""} ${busy ? "busy" : ""} ${compact ? "compact" : ""}`}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); void take(e.dataTransfer.files[0]); }}
      >
        <span className="drop-stack" aria-hidden>{[0, 1, 2, 3, 4, 5].map((i) => <i key={i} />)}</span>
        <div>
          <p className="drop-title">{busy ? "מודדים ובודקים את הקובץ" : over ? "אפשר לשחרר" : touch ? "בחרו קובץ תלת־ממד מהמכשיר" : "גררו לכאן קובץ תלת־ממד"}</p>
          <p className="drop-note">
            {busy ? <bdi>{busy}</bdi> : <>STL, OBJ או 3MF, עד <Num>{MAX_FILE_MB}MB</Num>. הקובץ לא עוזב את הדפדפן.</>}
          </p>
        </div>
        <button type="button" className="btn primary" disabled={!!busy} onClick={() => input.current?.click()}>
          <Icon name="upload" /> בחירת קובץ
        </button>
        <input ref={input} type="file" accept={ACCEPTED.join(",")} hidden onChange={(e) => { void take(e.target.files?.[0]); e.target.value = ""; }} />
      </div>
      {error && <p className="field-error" role="alert"><Icon name="stop" size={18} /> {error}</p>}
      <div className="samples">
        <span>אין לכם קובץ? נסו דגם לדוגמה:</span>
        {SAMPLES.map((s) => (
          <button key={s.id} type="button" className="btn quiet" onClick={() => navigate(`/studio/${s.id}`)}>
            {s.name} <small>{s.note}</small>
          </button>
        ))}
      </div>
    </div>
  );
}
