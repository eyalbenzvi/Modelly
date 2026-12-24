import { useEffect, useState } from "react";
import { productById } from "../data/products";
import type { PrintConfig } from "../data/types";
import { loadModel } from "../engine/models";

const cache = new Map<string, string>();
let queue: Promise<unknown> = Promise.resolve();

export const renderUrl = (id: string, cut = false) => `${import.meta.env.BASE_URL}renders/${id}${cut ? "-cut" : ""}.webp`;

/** The object in the colours that were actually configured. */
export function Thumb({ source, config, alt = "" }: { source: string; config: PrintConfig; alt?: string }) {
  const product = productById(source);
  const key = [source, config.color, config.accent, config.tech, config.material, config.layer, config.smooth, config.primer].join("|");
  const [ready, setReady] = useState<{ key: string; url: string } | null>(null);

  useEffect(() => {
    if (cache.has(key)) return;
    let alive = true;
    queue = queue.then(async () => {
      if (!alive) return;
      try {
        const [{ snapshot }, model] = await Promise.all([import("../three/snapshot"), loadModel(source)]);
        const url = snapshot({ mesh: model.mesh, accent: model.accent, config, size: 320, yaw: product?.yaw ?? 0.5 });
        cache.set(key, url);
        if (alive) setReady({ key, url });
      } catch {
        // Keep the catalogue still, or the placeholder.
      }
    });
    return () => { alive = false; };
    // `key` covers every config field the picture depends on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const url = cache.get(key) ?? (ready?.key === key ? ready.url : null) ?? (product ? renderUrl(source) : null);
  return <span className="thumb">{url ? <img src={url} alt={alt} width="160" height="160" /> : <span className="thumb-wait" />}</span>;
}
