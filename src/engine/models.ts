/** Loading models by source key, off the main thread, with a memory cache. */
import { productById, sampleById } from "../data/products";
import { getUpload, putUpload } from "../state/uploadsDb";
import type { LoadedModel } from "./geometry";
import { MAX_FILE_MB, ModelError } from "./geometry";
import type { WorkerReply, WorkerRequest } from "./model.worker";

let worker: Worker | null = null;
let counter = 0;
const waiting = new Map<number, { resolve: (m: LoadedModel) => void; reject: (e: Error) => void }>();

type Job<T> = T extends unknown ? Omit<T, "id"> : never;

function run(request: Job<WorkerRequest>): Promise<LoadedModel> {
  if (!worker) {
    worker = new Worker(new URL("./model.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (event: MessageEvent<WorkerReply>) => {
      const job = waiting.get(event.data.id);
      waiting.delete(event.data.id);
      if ("model" in event.data) job?.resolve(event.data.model);
      else job?.reject(new ModelError(event.data.error));
    };
    worker.onerror = () => {
      for (const job of waiting.values()) job.reject(new ModelError("ניתוח המודל נכשל. נסו לרענן את העמוד"));
      waiting.clear();
      worker = null;
    };
  }
  const id = ++counter;
  return new Promise((resolve, reject) => {
    waiting.set(id, { resolve, reject });
    worker!.postMessage({ ...request, id });
  });
}

const cache = new Map<string, Promise<LoadedModel>>();

async function fetchModel(file: string): Promise<ArrayBuffer> {
  const response = await fetch(`${import.meta.env.BASE_URL}models/${file}`);
  if (!response.ok) throw new ModelError("לא הצלחנו לטעון את הדגם. בדקו את החיבור ונסו שוב");
  return response.arrayBuffer();
}

async function load(source: string): Promise<LoadedModel> {
  const product = productById(source);
  if (product) {
    const [buffer, accent] = await Promise.all([
      fetchModel(`${source}.stl`),
      product.accentBody ? fetchModel(`${source}-accent.stl`) : null,
    ]);
    return run({ kind: "file", name: `${source}.stl`, buffer, accent, designedPose: true });
  }
  const sample = sampleById(source);
  if (sample) return run({ kind: "file", name: sample.file, buffer: await fetchModel(sample.file), accent: null, designedPose: false });
  const upload = await getUpload(source);
  if (!upload) throw new ModelError("הקובץ הזה כבר לא שמור בדפדפן. אפשר להעלות אותו שוב");
  return upload.model;
}

export function loadModel(source: string): Promise<LoadedModel> {
  let hit = cache.get(source);
  if (!hit) {
    hit = load(source);
    cache.set(source, hit);
    hit.catch(() => cache.delete(source));
  }
  return hit;
}

export async function importFile(file: File): Promise<{ source: string; name: string; model: LoadedModel }> {
  if (file.size > MAX_FILE_MB * 1024 * 1024) throw new ModelError(`הקובץ גדול מ-${MAX_FILE_MB}MB. נסו לייצא ברזולוציה נמוכה יותר`);
  if (file.size === 0) throw new ModelError("הקובץ ריק");
  const model = await run({ kind: "file", name: file.name, buffer: await file.arrayBuffer(), accent: null, designedPose: false });
  const source = `u-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const name = file.name.replace(/\.[^.]+$/, "").slice(0, 60);
  cache.set(source, Promise.resolve(model));
  await putUpload({ id: source, name, model });
  return { source, name, model };
}

/** Put back an earlier version of a model, for "undo". */
export async function restoreModel(source: string, name: string, model: LoadedModel): Promise<void> {
  cache.set(source, Promise.resolve(model));
  if (source.startsWith("u-")) await putUpload({ id: source, name, model });
}

export async function convertUnits(source: string, name: string, factor: number): Promise<LoadedModel> {
  const model = await run({ kind: "rescale", model: await loadModel(source), factor });
  cache.set(source, Promise.resolve(model));
  if (source.startsWith("u-")) await putUpload({ id: source, name, model });
  return model;
}
