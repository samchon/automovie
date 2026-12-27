import type {
  IAutoMovieGeometry,
  IAutoMovieGeometryError,
  IAutoMovieModelPart,
  IAutoMovieResolvedRig,
  IAutoMovieResult,
  IAutoMovieRigLink,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderBody } from "../../scene/mesh/IAutoMovieRenderBody";
import { stagedLinkFrames } from "../skeletal-pose/stagedLinkFrames";
import { drawRigSolid } from "./drawRigSolid";

/**
 * Make a model of the solids of a rig, each where its link holds it at rest.
 *
 * A rig states no colour, so no part has a material, and all are drawn in the neutral
 * default.
 *
 * @returns The model. Where a solid is drawn in part or not at all, it comes with an
 *   error for each.
 */
export function modelRigSolids(
  rig: IAutoMovieResolvedRig,
): IAutoMovieResult<IAutoMovieRenderBody.ISolids, IAutoMovieGeometryError> {
  const errors: IAutoMovieGeometryError[] = [];
  const declared: ReadonlyMap<string, IAutoMovieRigLink> = new Map(
    rig.rig.links.map((link) => [link.id, link]),
  );
  const frames: Float64Array = stagedLinkFrames(rig, {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  });
  const parts: IAutoMovieModelPart[] = [];
  const joints = rig.links.map(({ id }, link) => ({
    id,
    parts: declared.get(id)!.solids.flatMap((solid): readonly string[] => {
      const geometry: IAutoMovieGeometry | null = drawRigSolid(
        solid,
        (error): void => {
          errors.push(error);
        },
      );
      if (geometry === null) return [];
      const place: THREE.Vector3 = new THREE.Vector3();
      const turn: THREE.Quaternion = new THREE.Quaternion();
      if (solid.kind !== "terrain") {
        place.copy(solid.transform.position);
        turn.copy(solid.transform.rotation);
      }
      const held: THREE.Quaternion = new THREE.Quaternion().fromArray(
        frames,
        7 * link + 3,
      );
      place.applyQuaternion(held).add(
        new THREE.Vector3().fromArray(frames, 7 * link),
      );
      turn.premultiply(held).normalize();
      parts.push({
        id: solid.id,
        name: null,
        geometry,
        material: null,
        attachedBone: null,
        transform: {
          translation: { x: place.x, y: place.y, z: place.z },
          rotation: { x: turn.x, y: turn.y, z: turn.z, w: turn.w },
          scale: { x: 1, y: 1, z: 1 },
        },
      });
      return [solid.id];
    }),
  }));
  const value: IAutoMovieRenderBody.ISolids = {
    model: {
      id: rig.rig.id,
      name: null,
      origin: "generated",
      parts,
      body: null,
      materials: [],
      asset: null,
    },
    joints,
  };
  return errors.length === 0
    ? { success: true, value }
    : { success: false, value, errors };
}
