import * as T from "three";
import { MeshoptDecoder } from "meshoptimizer/decoder";
import source from "./atlas.bin?url&inline";

// Marrow / Z-Anatomy / BodyParts3D, CC BY-SA 4.0. See MODEL.md.
const colors: Record<number, number> = {
  1: 0xc86c54,
  3: 0xe8bda3,
  4: 0xe8a47f,
  5: 0xeadfbd,
  6: 0xd2473c,
  7: 0xd74234,
  8: 0xbd6650,
  10: 0xe9ead9,
  12: 0x9d4736,
  16: 0xf3bda4,
  18: 0xe5b35e,
  25: 0xd99489,
  26: 0x3680a3,
};
const positions = [
  [0.85, 1.83],
  [1.25, 1.04],
  [1.574, 0.41],
  [1.27, 0.61],
  [1.055, 0.58],
];
export async function createBody(canvas: HTMLCanvasElement) {
  await MeshoptDecoder.ready;
  const binary = atob(source.slice(source.indexOf(",") + 1));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  const end = bytes.indexOf(10);
  const header: number[][] = JSON.parse(new TextDecoder().decode(bytes.subarray(0, end)));
  let cursor = end + 1;
  function take(length: number) {
    const from = cursor;
    cursor += length;
    return bytes.subarray(from, cursor);
  }
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  const body = new T.Group();
  scene.add(body, new T.HemisphereLight(0xfff4e4, 0x647989, 1.25));
  const key = new T.DirectionalLight(0xfff6e7, 2.15);
  key.position.set(-3, 4, 4);
  const rim = new T.DirectionalLight(0x94e6ff, 2);
  rim.position.set(3, 2, -3);
  scene.add(key, rim);
  const parts = header.map(([id, n, m, p, q, r]) => {
    const pos = new Uint8Array(n * 8),
      normal = new Uint8Array(n * 4),
      index = new Uint8Array(m * 4);
    MeshoptDecoder.decodeVertexBuffer(pos, n, 8, take(p));
    MeshoptDecoder.decodeVertexBuffer(normal, n, 4, take(q), "OCTAHEDRAL");
    MeshoptDecoder.decodeIndexBuffer(index, m, 4, take(r));
    const geo = new T.BufferGeometry();
    geo.setAttribute(
      "position",
      new T.InterleavedBufferAttribute(
        new T.InterleavedBuffer(new Int16Array(pos.buffer), 4),
        3,
        0,
      ),
    );
    geo.setAttribute(
      "normal",
      new T.InterleavedBufferAttribute(
        new T.InterleavedBuffer(new Int8Array(normal.buffer), 4),
        3,
        0,
        true,
      ),
    );
    geo.setIndex(new T.BufferAttribute(new Uint32Array(index.buffer), 1));
    const mesh = new T.Mesh(
      geo,
      new T.MeshPhongMaterial({ color: colors[id], shininess: 19, specular: 0x27221f }),
    );
    mesh.scale.setScalar(1 / 16000);
    mesh.userData.id = id;
    body.add(mesh);
    return mesh;
  });
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  const ray = new T.Raycaster();
  return {
    draw(
      angle: number,
      zoom: number,
      layer: number,
      focus: number,
      isolate: boolean,
      tilt: number,
    ) {
      const width = canvas.clientWidth,
        screenHeight = canvas.clientHeight;
      if (!width || !screenHeight) return;
      const aspect = width / screenHeight;
      const ratio = Math.min(2, window.devicePixelRatio, 1800 / Math.max(width, screenHeight));
      const w = Math.round(width * ratio),
        h = Math.round(screenHeight * ratio);
      if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false);
      let [y, height] = positions[zoom];
      height = Math.max(height, (height * 0.62) / aspect);
      body.rotation.y = angle;
      body.position.set(0, 0, 0);
      body.updateMatrixWorld();
      const active = parts.find((part) => part.userData.id === focus);
      let center = 0,
        depth = 0;
      if (isolate && active) {
        const box = new T.Box3().setFromObject(active);
        const midpoint = box.getCenter(new T.Vector3());
        center = midpoint.x;
        depth = midpoint.z;
        y = midpoint.y;
        const size = box.getSize(new T.Vector3());
        height = Math.max(
          (size.y * Math.abs(Math.cos(tilt)) + size.z * Math.abs(Math.sin(tilt))) * 1.17,
          (size.x * 1.18) / aspect,
          0.19,
        );
      }
      camera.position.set(center, y + 3 * Math.sin(tilt), depth + 3 * Math.cos(tilt));
      camera.lookAt(center, y, depth);
      camera.left = (-height * aspect) / 2;
      camera.right = (height * aspect) / 2;
      camera.top = height / 2;
      camera.bottom = -height / 2;
      camera.updateProjectionMatrix();
      for (const part of parts) {
        const id = part.userData.id;
        const ghost = layer === 2 && id === 5;
        const highlight = focus === id;
        part.visible =
          isolate && active
            ? highlight
            : layer === 0
              ? id === 1 || id === 5
              : layer === 1
                ? id === 5
                : layer === 3
                  ? [6, 7, 26].includes(id)
                  : id !== 1;
        const faded = !isolate && focus !== 0 && !highlight && (layer === 2 || layer === 3);
        const material = part.material;
        material.opacity = isolate ? 1 : ghost ? 0.105 : faded ? 0.22 : 1;
        material.transparent = material.opacity < 1;
        material.depthWrite = !material.transparent;
        material.color.setHex(
          ghost && !isolate
            ? 0x9ed6d1
            : highlight && !isolate && (layer === 2 || layer === 3)
              ? 0xffc450
              : colors[id],
        );
      }
      renderer.render(scene, camera);
    },
    pick(x: number, y: number) {
      ray.setFromCamera(new T.Vector2(x * 2 - 1, 1 - y * 2), camera);
      return ray.intersectObjects(
        parts.filter((p) => p.visible && p.material.opacity > 0.15),
        false,
      )[0]?.object.userData.id as number | undefined;
    },
    dispose() {
      for (const part of parts) {
        part.geometry.dispose();
        part.material.dispose();
      }
      renderer.dispose();
    },
  };
}
