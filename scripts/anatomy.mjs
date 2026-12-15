// node scripts/anatomy.mjs <directory of Marrow GLBs>. See MODEL.md.
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
const files = [
  "organs-thorax.hi.ee0a0563ef",
  "organs-abdomen.hi.13933a38d3",
  "nervous-head.hi.ee15daae64",
  "vascular-thorax.hi.7c2bc8f922",
  "organs.lo.b0eea96f94",
  "vascular.lo.88057c03a7",
  "skeletal.lo.b602e2c58d",
  "muscular.lo.1da11560a8",
];
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
await MeshoptEncoder.ready;
function region(file, name) {
  if (file.startsWith("muscular")) return 1;
  if (file.startsWith("skeletal")) return 5;
  if (file.startsWith("nervous"))
    return name === "eye" ? 10 : /lobe|cerebellum|pons|midbrain|medulla/.test(name) ? 3 : 0;
  if (file.startsWith("vascular")) {
    if (/heart|cardiac/.test(name)) return 7;
    if (/minor|coronary|cerebral|dural|mesenteric/.test(name)) return 0;
    return /vein|vena-cava/.test(name) ? 26 : 6;
  }
  if (/intestine|duodenum|colon|appendix/.test(name)) return 4;
  if (/kidney|ureter|urinary-bladder/.test(name)) return 8;
  if (/liver|gallbladder/.test(name)) return 12;
  if (/stomach|oesophagus/.test(name)) return 16;
  if (name === "pancreas") return 18;
  if (/lungs|trachea|bronchi/.test(name)) return 25;
  return 0;
}
const seen = new Set(),
  groups = new Map();
for (const file of files) {
  const data = readFileSync(process.argv[2] + "/" + file + ".glb");
  if (!createHash("sha256").update(data).digest("hex").startsWith(file.split(".")[2]))
    throw Error(file);
  // Each file consumes substantial transient memory and high detail takes priority.
  // oxlint-disable-next-line no-await-in-loop
  const { scene } = await loader.parseAsync(
    data.buffer.slice(data.byteOffset, data.byteOffset + data.length),
    "",
  );
  scene.updateMatrixWorld();
  scene.traverse((node) => {
    if (!node.isMesh) return;
    const name = node.userData.id;
    const id = region(file, name);
    const key = name + node.userData.side;
    if (!id || seen.has(key)) return;
    seen.add(key);
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push(node);
  });
}
const header = [],
  blocks = [];
for (const [id, list] of groups) {
  const count = list.reduce((n, g) => n + g.geometry.attributes.position.count, 0);
  const indices = new Uint32Array(list.reduce((n, g) => n + g.geometry.index.count, 0));
  const vertices = new Int16Array(count * 4);
  const normals = new Float32Array(count * 4);
  let i = 0,
    j = 0;
  for (const node of list) {
    const g = node.geometry;
    if (node.quaternion.w !== 1) throw Error("Unexpected rotation");
    for (const k of g.index.array) indices[j++] = k + i;
    for (let k = 0; k < g.attributes.position.count; k++, i++)
      for (let c = 0; c < 3; c++) {
        vertices[4 * i + c] = Math.round(
          (g.attributes.position.getComponent(k, c) * node.scale.getComponent(c) +
            node.position.getComponent(c)) *
            16000,
        );
        normals[4 * i + c] = g.attributes.normal.getComponent(k, c);
      }
  }
  const oct = MeshoptEncoder.encodeFilterOct(normals, count, 4, 8);
  const pos = MeshoptEncoder.encodeVertexBuffer(new Uint8Array(vertices.buffer), count, 8);
  const norm = MeshoptEncoder.encodeVertexBuffer(oct, count, 4);
  const idx = MeshoptEncoder.encodeIndexBuffer(new Uint8Array(indices.buffer), indices.length, 4);
  header.push([id, count, indices.length, pos.length, norm.length, idx.length]);
  blocks.push(pos, norm, idx);
}
console.log(header);
writeFileSync(
  "src/atlas.bin",
  Buffer.concat([Buffer.from(JSON.stringify(header) + "\n"), ...blocks]),
);
