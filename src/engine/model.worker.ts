import { analyzeModel, parseModel, rescaleModel, type LoadedModel } from "./geometry";

export type WorkerRequest =
  | { id: number; kind: "file"; name: string; buffer: ArrayBuffer; accent: ArrayBuffer | null; designedPose: boolean }
  | { id: number; kind: "rescale"; model: LoadedModel; factor: number };
export type WorkerReply = { id: number; model: LoadedModel } | { id: number; error: string };

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const req = event.data;
  try {
    let model: LoadedModel;
    if (req.kind === "file") {
      const main = await parseModel(req.buffer, req.name);
      const accent = req.accent ? (await parseModel(req.accent, "accent.stl")).mesh : null;
      model = analyzeModel(main.mesh, accent, { designedPose: req.designedPose, warnings: main.warnings });
    } else {
      model = rescaleModel(req.model, req.factor);
    }
    self.postMessage({ id: req.id, model } satisfies WorkerReply);
  } catch (error) {
    self.postMessage({ id: req.id, error: error instanceof Error ? error.message : "שגיאה לא צפויה בקריאת המודל" } satisfies WorkerReply);
  }
};
