import type { IAutoMovieModel, IAutoMovieRigJoint } from "@automovie/interface";
import {
  AutoMovieRenderPreparedModel,
  AutoMovieRenderSkinReadback,
  AutoMovieRenderSkinnedMesh,
} from "@automovie/render";
import * as THREE from "three";

type Method = "linear" | "dual-quaternion";
const identity = { x: 0, y: 0, z: 0, w: 1 };
const metres = [0, 10, 100, 1000] as const;

/**
 * A sheet of 2 m whose vertices all follow `width` joints with equal weights.
 * Every second joint has its pivot on the other side, so the ways of the joints
 * differ and a short sum of rotations enlarges the difference.
 */
function sheet(method: Method, width: number): IAutoMovieModel {
  const joints = Array.from({ length: width }, (_, i) => "j" + i);
  const positions: number[] = [];
  const indices: number[] = [];
  const steps = 4;
  for (let y = 0; y <= steps; ++y)
    for (let x = 0; x <= steps; ++x) {
      positions.push(2 * x / steps - 0.9, 2 * y / steps - 1.1, 0.1 * (x - y) / steps);
      const at = y * (steps + 1) + x;
      if (x < steps && y < steps)
        indices.push(at, at + 1, at + steps + 1, at + 1, at + steps + 2, at + steps + 1);
    }
  const count = positions.length / 3;
  return {
    id: "sheet", name: null, origin: "generated", body: null, asset: null,
    rig: {
      root: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
      rig: {
        type: "rig", id: "hinges",
        links: ["root", ...joints].map((id) => ({ id, mass: null, solids: [] })),
        joints: joints.map((child, i): IAutoMovieRigJoint => ({
          id: child, parent: "root", child,
          frame: { position: { x: i % 2 ? -0.3 : 0.3, y: 0.1 * i, z: 0 }, rotation: identity },
          motion: { type: "axes", axes: [
            { id: "bend", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0 },
          ] },
        })),
      },
    },
    parts: [{
      id: "skin", name: null, material: "white", attachedBone: null, transform: null,
      geometry: { type: "mesh", mesh: {
        positions, indices, normals: null, uvs: null,
        skin: {
          method, joints, influences: width,
          boneIndices: Array.from({ length: count * width }, (_, i) => i % width),
          weights: Array.from({ length: count * width }, () => 1 / width),
        },
      } },
    }],
    materials: [{
      id: "white", name: null, baseColor: { r: 1, g: 1, b: 1, a: null, hex: null },
      metallic: 0, roughness: 1, emissive: null, opacity: 1, baseColorTexture: null,
    }],
  };
}

/**
 * Compare the vertices that the shader makes with the pose on the CPU, near the
 * origin of the world and up to 1 km from it.
 *
 * These are samples on one compiler. They can refute the bound that the mesh
 * states, and cannot prove its worst case.
 *
 * @returns One line for each pose: the greatest miss, the stated bound and what is decided.
 */
export function checkSkinPrecision(): string[] {
  const renderer = new THREE.WebGLRenderer({ antialias: false });
  const lines: string[] = [];
  try {
    // Four influences fill the attributes. Six also read the texture of the others.
    for (const method of ["dual-quaternion", "linear"] as const)
      for (const width of [4, 6]) compare(renderer, method, width, lines);
    const gl = renderer.getContext();
    const error = gl.getError();
    if (error !== gl.NO_ERROR) throw new Error(`Skin precision WebGL error ${error}`);
  } finally {
    renderer.dispose();
  }
  return lines;
}

function compare(renderer: THREE.WebGLRenderer, method: Method, width: number, lines: string[]): void {
  const prepared = AutoMovieRenderPreparedModel.prepare(sheet(method, width));
  let reader: ReturnType<typeof AutoMovieRenderSkinReadback.prepare> | undefined;
  try {
    const instance = prepared.instantiate();
    const mesh = instance.model.parts.get("skin");
    if (!(mesh instanceof AutoMovieRenderSkinnedMesh)) throw new Error("The sheet has no skinned mesh");
    reader = AutoMovieRenderSkinReadback.prepare(instance.model);
    const place = new THREE.Vector3();
    for (const metre of metres) {
      // Neighbours stand twice the angle apart. The sum of their dual quaternions is as long
      // as the cosine of half of it: 0.87, 0.09, and then on both sides of the limit where the
      // vertex follows one joint alone. A linear blend has no such limit.
      for (const angle of [60, 170, 179.999, 179.9999, 179.99999]) {
        const label = `${method} with ${width} influences at ${metre} m and ${angle} degrees`;
        const faults = instance.applyPose({
          // The three coordinates fill the bits of a binary32 number.
          root: { position: { x: 0.6 * metre, y: 0.48 * metre, z: 0.64 * metre }, rotation: identity },
          values: Array.from({ length: width }, (_, i) => ({
            coordinate: { of: "j" + i, axis: "bend" }, value: i % 2 ? -angle : angle,
          })),
        });
        if (faults.length) throw new Error(JSON.stringify(faults));
        // Three brings the inverse bind of an attached skin to its new place in this call alone.
        instance.model.object.updateMatrixWorld(true);
        mesh.invalidatePose();
        const tolerance = mesh.tolerance();
        const decided = mesh.decides("picture");
        let miss = 0;
        let seen = 0;
        reader.read(renderer, (_part, _mesh, values) => {
          for (let i = 0; i < values.length; i += 3) {
            const [x, y, z] = [values[i]!, values[i + 1]!, values[i + 2]!];
            if (![x, y, z].every(Number.isFinite)) throw new Error(`${label} drew vertex ${i / 3} nowhere`);
            mesh.getVertexPosition(i / 3, place);
            miss = Math.max(miss, Math.hypot(x - place.x, y - place.y, z - place.z));
            ++seen;
          }
        });
        if (seen !== mesh.geometry.getAttribute("position").count)
          throw new Error(`${label} read ${seen} vertices`);
        reader.readNormals(renderer, (_part, _mesh, values) => {
          if (!values.every(Number.isFinite)) throw new Error(`${label} drew no finite normal`);
        });
        lines.push(`${label}: off by ${miss} m, bound ${tolerance} m, ${decided ? "decided" : "undecided"}`);

        const cancels = method === "dual-quaternion" && angle > 179;
        if (cancels) {
          // No agreement is claimed here, whatever the miss is.
          if (decided) throw new Error(`${label} claims a decided picture`);
          continue;
        }
        if (!Number.isFinite(tolerance) || miss > tolerance)
          throw new Error(`${label} is off by ${miss} m, beyond ${tolerance} m`);
        // The bound must stay useful where productions stand.
        if (metre <= 100 && !decided) throw new Error(`${label} leaves its picture undecided`);
      }
    }
    instance.dispose();
  } finally {
    reader?.dispose();
    prepared.dispose(true);
  }
}
