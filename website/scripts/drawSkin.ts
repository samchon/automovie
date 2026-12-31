import type { IAutoMovieModel, IAutoMovieRigJoint } from "@automovie/interface";
import { AutoMovieRenderPreparedModel } from "@automovie/render";
import { AutoMovieViewer } from "@automovie/viewer";
import * as THREE from "three";

import { checkCutout } from "./checkCutout";
import { checkSkinPrecision } from "./checkSkinPrecision";

type Method = "linear" | "dual-quaternion";

/** A square centred 0.75 m from the common pivot of two equally weighted joints. */
function square(method: Method): IAutoMovieModel {
  const frame = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const joints = ["a", "b"];
  return {
    id: "square", name: null, origin: "generated", body: null, asset: null,
    rig: {
      root: frame,
      rig: {
        type: "rig", id: "hinges",
        links: ["root", ...joints].map((id) => ({ id, mass: null, solids: [] })),
        joints: joints.map((child): IAutoMovieRigJoint => ({
          id: child, parent: "root", child, frame,
          motion: { type: "axes", axes: [
            { id: "bend", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0 },
          ] },
        })),
      },
    },
    parts: [{
      id: "skin", name: null, material: "white", attachedBone: null, transform: null,
      geometry: { type: "mesh", mesh: {
        positions: [0.65, -0.1, 0, 0.85, -0.1, 0, 0.85, 0.1, 0, 0.65, 0.1, 0],
        indices: [0, 1, 2, 0, 2, 3], normals: null, uvs: null,
        skin: {
          method, joints,
          boneIndices: [0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0],
          weights: [0.5, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0.5, 0.5, 0, 0],
        },
      } },
    }],
    materials: [{
      id: "white", name: null, baseColor: { r: 1, g: 1, b: 1, a: null, hex: null },
      metallic: 0, roughness: 1, emissive: null, opacity: 1, baseColorTexture: null,
    }],
  };
}

// The camera sees two metres across 128 pixels. At 120 degrees of separation,
// linear blending halves the radius. The dual quaternion rotates by 60 degrees
// and preserves the radius. Read both centres and the two unblended controls.
const centres = [[112, 64], [76, 85], [88, 106], [64, 112]] as const;

function checkPixels(canvas: HTMLCanvasElement, expected: number, label: string): void {
  const gl = canvas.getContext("webgl2");
  if (!gl || gl.drawingBufferWidth !== 128 || gl.drawingBufferHeight !== 128)
    throw new Error(`${label} needs a 128 by 128 WebGL2 drawing buffer`);
  const pixel = new Uint8Array(4);
  for (const [i, [x, y]] of centres.entries()) {
    gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    const lit = pixel[0]! > 0 && pixel[1]! > 0 && pixel[2]! > 0;
    if (lit !== (expected === i))
      throw new Error(`${label} at (${x}, ${y}) expected ${expected === i ? "white" : "black"}, got ${pixel}`);
  }
  const error = gl.getError();
  if (error !== gl.NO_ERROR) throw new Error(`${label} WebGL error ${error}`);
}

async function draw(canvas: HTMLCanvasElement, method: Method): Promise<void> {
  const prepared = AutoMovieRenderPreparedModel.prepare(square(method));
  let handle: AutoMovieViewer.IHandle | undefined;
  let releases = 0;
  try {
    const instance = prepared.instantiate();
    const mesh = instance.model.parts.get("skin");
    if (!(mesh instanceof THREE.SkinnedMesh)) throw new Error("The square has no skinned mesh");
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0);
    scene.add(new THREE.AmbientLight(0xffffff, 3), instance.model.object);
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    camera.position.z = 3;
    const mixed = method === "linear" ? 1 : 2;
    const poses = [[0, 0, 0], [0, 120, mixed], [90, 90, 3], [0, 120, mixed], [0, 0, 0]] as const;
    let next = 0;
    await new Promise<void>((resolve, reject) => {
      handle = AutoMovieViewer.mount(canvas, scene, camera, () => {
        const [a, b] = poses[next]!;
        const faults = instance.applyPose({ root: null, values: [
          { coordinate: { of: "a", axis: "bend" }, value: a },
          { coordinate: { of: "b", axis: "bend" }, value: b },
        ] });
        if (faults.length) throw new Error(JSON.stringify(faults));
        return false;
      }, {
        antialias: false, pixelRatio: 1, onError: reject,
        onDrawn({ index }): void {
          if (index !== next) throw new Error(`Unexpected frame ${index} of ${method}`);
          const texture = mesh.skeleton.boneTexture;
          if (!texture) throw new Error(`Missing joint texture for ${method}`);
          if (index === 0) texture.addEventListener("dispose", () => { ++releases; });
          if (method === "dual-quaternion" && mesh.skeleton.boneMatrices?.at(-1) !== 2)
            throw new Error("Missing dual quaternion texture header");
          checkPixels(canvas, poses[index]![2], `${method} frame ${index}`);
          if (++next === poses.length) resolve();
        },
      });
    });
    instance.dispose();
    instance.dispose();
    if (prepared.liveInstanceCount !== 0 || releases !== 1)
      throw new Error(`${method} released its bone texture ${releases} times`);
  } finally {
    try {
      handle?.stop();
    } finally {
      prepared.dispose(true);
    }
  }
}

/**
 * Remount on the same canvas to exercise both shader variants in one context.
 *
 * @returns What the precision check measured, one line for each pose.
 */
export async function check(): Promise<string[]> {
  const canvas = document.createElement("canvas");
  canvas.style.width = "128px";
  canvas.style.height = "128px";
  document.body.append(canvas);
  try {
    await draw(canvas, "dual-quaternion");
    await draw(canvas, "linear");
    await draw(canvas, "dual-quaternion");
    checkCutout();
    return checkSkinPrecision();
  } finally {
    canvas.remove();
  }
}
