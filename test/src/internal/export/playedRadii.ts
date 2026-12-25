import { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieRenderPreparedModel } from "@automovie/render";
import * as THREE from "three";

import type { IPlayedModel } from "./IPlayedModel";

/**
 * Measure how far each frame of a model carries its surface.
 *
 * A frame is a link of the rig, or a rigid part of a model without one. A skin
 * bound to several frames counts for each of them.
 *
 * @returns Metres from the frame's origin to the farthest vertex it carries at
 *   rest, in the order of its `frames`. Zero for a frame that carries nothing.
 */
export function playedRadii(
  { model, frames }: Pick<IPlayedModel, "model" | "frames">,
): ReadonlyMap<string, number> {
  const radii: Map<string, number> = new Map(
    frames.map((frame: string): [string, number] => [frame, 0]),
  );
  const origins: Map<string, IAutoMovieVector3> = new Map();
  const point: THREE.Vector3 = new THREE.Vector3();
  const widen = (frame: string, radius: number): void => {
    radii.set(frame, Math.max(radii.get(frame) ?? 0, radius));
  };
  if (model.rig) {
    const { linkBones, prepareRigPoser } = AutoMovieGeometryRigPoseOperations;
    const { rig, rest } = prepareRigPoser(model.rig);
    for (const { bone, worldPosition } of linkBones(rig, rest.frames))
      origins.set(bone, worldPosition);
  }
  const rigid: string[] = [];
  for (const { id, geometry } of model.parts) {
    const mesh: IAutoMovieMesh | null = geometry.type === "mesh"
      ? geometry.mesh
      : null;
    const skin = mesh?.skin;
    if (!mesh || !skin) {
      if (!model.rig) rigid.push(id);
      continue;
    }
    const width: number = skin.boneIndices.length / (mesh.positions.length / 3);
    for (let slot: number = 0; slot < skin.boneIndices.length; ++slot) {
      if (!(skin.weights[slot]! > 0)) continue;
      const joint: number = skin.boneIndices[slot]!;
      const frame: string = skin.joints[joint]!;
      const { x, y, z } = skin.binds
        ? skin.binds[joint]!.translation
        : origins.get(frame)!;
      point.fromArray(mesh.positions, 3 * Math.floor(slot / width));
      widen(frame, Math.hypot(point.x - x, point.y - y, point.z - z));
    }
  }
  if (!rigid.length) return radii;
  const template: ReturnType<typeof AutoMovieRenderPreparedModel.prepare> =
    AutoMovieRenderPreparedModel.prepare(model);
  const instance: ReturnType<typeof template.instantiate> = template.instantiate();
  try {
    for (const id of rigid)
      instance.model.parts.get(id)?.traverse((object: THREE.Object3D): void => {
        if (!(object instanceof THREE.Mesh)) return;
        const positions: THREE.BufferAttribute = object.geometry.getAttribute("position");
        for (let i: number = 0; i < positions.count; ++i)
          widen(id, point.fromBufferAttribute(positions, i).length());
      });
  } finally {
    instance.dispose();
    template.dispose(true);
  }
  return radii;
}
