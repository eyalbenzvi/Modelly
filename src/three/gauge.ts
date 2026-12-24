/**
 * The digital height gauge: a caliper standing on the plate, its jaw resting
 * on top of the model. It is a real control, dragging the head changes a value.
 */
import * as THREE from "three";

const STEEL = { color: "#c9c6c4", metalness: 0.5, roughness: 0.42 } as const;

export class HeightGauge {
  readonly group = new THREE.Group();
  readonly head = new THREE.Group();
  private readonly lcd = document.createElement("canvas");
  private readonly lcdTexture: THREE.CanvasTexture;
  private readonly beam: THREE.Mesh;
  private readonly jaw: THREE.Mesh;
  private readonly trash: { dispose(): void }[] = [];
  private text = "";

  constructor() {
    const steel = new THREE.MeshStandardMaterial(STEEL);
    const dark = new THREE.MeshStandardMaterial({ color: "#3a2f2b", roughness: 0.55 });
    const orange = new THREE.MeshStandardMaterial({ color: "#ff5a1f", roughness: 0.5 });
    const box = (w: number, h: number, d: number, m: THREE.Material | THREE.Material[]) => {
      const g = new THREE.BoxGeometry(w, h, d);
      this.trash.push(g);
      const mesh = new THREE.Mesh(g, m);
      mesh.castShadow = true;
      return mesh;
    };

    const scale = document.createElement("canvas");
    scale.width = 64;
    scale.height = 2048;
    const g = scale.getContext("2d")!;
    g.fillStyle = "#dedad7";
    g.fillRect(0, 0, 64, 2048);
    g.fillStyle = "#3a2f2b";
    for (let i = 0; i <= 200; i++) {
      const y = 2048 - (i / 200) * 2048;
      g.fillRect(0, y - 1.5, i % 10 === 0 ? 40 : i % 5 === 0 ? 27 : 16, 3);
    }
    const scaleTexture = new THREE.CanvasTexture(scale);
    scaleTexture.colorSpace = THREE.SRGBColorSpace;
    scaleTexture.anisotropy = 8;
    const face = new THREE.MeshStandardMaterial({ map: scaleTexture, metalness: 0.1, roughness: 0.5 });
    // Unit beam, stretched in layout().
    this.beam = box(8, 1, 2.4, [steel, steel, steel, steel, face, steel]);
    this.group.add(this.beam);

    const foot = box(22, 7, 18, dark);
    foot.position.set(-2, 3.5, -4);
    this.group.add(foot);

    const body = box(17, 24, 6, dark);
    body.position.set(-1, 10, 1);
    this.lcd.width = 384;
    this.lcd.height = 160;
    this.lcdTexture = new THREE.CanvasTexture(this.lcd);
    this.lcdTexture.colorSpace = THREE.SRGBColorSpace;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(14.4, 6), new THREE.MeshBasicMaterial({ map: this.lcdTexture, toneMapped: false }));
    screen.position.set(-1, 16, 4.1);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 2.4, 28), orange);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(-1, 6, 4.6);
    this.jaw = box(1, 2, 3, orange);
    this.head.add(body, screen, wheel, this.jaw);
    this.group.add(this.head);
    this.trash.push(steel, dark, orange, face, scaleTexture, this.lcdTexture, screen.geometry, screen.material, wheel.geometry);
    this.draw("0.0");
    void document.fonts?.load("500 80px 'IBM Plex Mono'").then(() => {
      const t = this.text;
      this.text = "";
      this.draw(t);
    }).catch(() => undefined);
  }

  /** `size` scales the tool with the scene; `reach` is how far the jaw goes. */
  layout(size: number, height: number, beamTop: number, reach: number) {
    this.group.scale.setScalar(size);
    this.head.position.y = height / size;
    this.beam.scale.y = beamTop / size;
    this.beam.position.y = beamTop / size / 2;
    const r = reach / size;
    this.jaw.scale.x = r;
    this.jaw.position.set(7 + r / 2, 1, 0);
  }

  draw(text: string, unit = "mm") {
    if (text === this.text) return;
    this.text = text;
    const g = this.lcd.getContext("2d")!;
    g.fillStyle = "#d5dccb";
    g.fillRect(0, 0, 384, 160);
    g.fillStyle = "#27301f";
    g.textBaseline = "middle";
    g.textAlign = "right";
    g.font = "500 100px 'IBM Plex Mono', monospace";
    g.fillText(text, 306, 86);
    g.font = "500 38px 'IBM Plex Mono', monospace";
    g.fillText(unit, 372, 112);
    this.lcdTexture.needsUpdate = true;
  }

  dispose() {
    for (const t of this.trash) t.dispose();
  }
}
