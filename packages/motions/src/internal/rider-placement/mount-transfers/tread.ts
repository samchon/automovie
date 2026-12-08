import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IPrepareMountMaterialSeatContext } from "./IPrepareMountMaterialSeatContext";
import type { IPrepareMountTreadCandidate } from "./IPrepareMountTreadCandidate";
import type { IPrepareMountTreadPlate } from "./IPrepareMountTreadPlate";
import type { ITread } from "./ITread";
import { MOUNT_FRAME_ROUNDOFF } from "./MOUNT_FRAME_ROUNDOFF";
import { footprint } from "./footprint";

export function tread(
  body: IAutoMovieMotionHumanBody,
  support: IPrepareMountMaterialSeatContext,
  pose: IAutoMoviePose,
  side: AutoMovieHumanSide,
): ITread | undefined {
  const { affordance, frame } = support.treads[side];
  if (affordance.width === undefined || affordance.depth === undefined)
    return undefined;
  const local: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareRelative(frame)(support.frame);
  const width: number = affordance.width;
  const depth: number = affordance.depth;
  // Named dimensions and placed solid differ only by rigid-frame roundoff.
  const precision: number = MOUNT_FRAME_ROUNDOFF * Math.max(1, width, depth);
  let plate: IPrepareMountTreadPlate | undefined;
  for (const shape of support.shapes) {
    if (shape.kind !== "box") continue;
    const bounds: IPrepareMountTreadPlate["bounds"] =
      AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape)(local);
    const { min, max } = bounds;
    if (
      Math.abs(min.x + width / 2) <= precision &&
      Math.abs(max.x - width / 2) <= precision &&
      Math.abs(min.z + depth / 2) <= precision &&
      Math.abs(max.z - depth / 2) <= precision &&
      Math.abs(max.y) <= precision
    ) {
      plate = { pose: local, shape, bounds };
      break;
    }
  }
  if (plate === undefined) return undefined;
  const { shape } = plate;
  const iron: ITread["iron"] = support.shapes
    .filter((item) => item !== shape)
    .map((item) => ({ pose: local, shape: item }));
  const candidate: IPrepareMountTreadCandidate | undefined = footprint(
    body,
    pose,
    { side, plate, iron },
    AutoMovieEngineQuaternion.identity(),
  );
  return candidate === undefined
    ? undefined
    : { side, frame, plate, iron, candidate };
}
