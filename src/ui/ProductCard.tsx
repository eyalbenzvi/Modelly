import { Link } from "react-router-dom";
import { swatch } from "../data/materials";
import type { Product } from "../data/products";
import prices from "../data/prices.json";
import { Num } from "./bits";
import { renderUrl } from "./Thumb";

/** Dark and grey pieces sit on their accent, so no card turns grey. */
const tint = (p: Product) =>
  ["black", "charcoal", "grey", "chalk"].includes(p.color) ? (p.accent ? swatch(p.accent).hex : "#ffb48f") : swatch(p.color).hex;

export function ProductCard({ product: p }: { product: Product }) {
  const info = (prices as Record<string, { from: number; dims: number[] }>)[p.id];
  return (
    <Link to={`/studio/${p.id}`} className="card" style={{ "--c": tint(p) } as React.CSSProperties}>
      <span className="card-art">
        <img src={renderUrl(p.id)} alt={p.name} width="720" height="720" loading="lazy" />
        <img className="cut" src={renderUrl(p.id, true)} alt="" width="720" height="720" loading="lazy" />
      </span>
      <span className="card-text">
        <b>{p.name}</b>
        <span>{p.line}</span>
      </span>
      <span className="card-foot">
        <span>מ-<Num>₪{info.from.toFixed(0)}</Num></span>
        <Num className="dims">{info.dims.join("×")} mm</Num>
      </span>
    </Link>
  );
}
