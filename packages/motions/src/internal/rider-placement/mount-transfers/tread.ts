import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBox,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import type { IPrepareMountMaterialSeatContext } from "./prepareMountMaterialSeat";
import {
  type IPrepareMountTreadCandidate,
  type IPrepareMountTreadPlate,
} from "./prepareMountTread";
import type { ITread } from "./ITread";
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
  const precision: number = 64 * Number.EPSILON * Math.max(1, width, depth);
  const shape: IAutoMoviePhysicalShapeBox | undefined = support.shapes.find(
    (item: IAutoMoviePhysicalShape): item is IAutoMoviePhysicalShapeBox => {
      if (item.kind !== "box") return false;
      const {
        min,
        max,
      }: ReturnType<ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeBounds>> =
        AutoMovieEnginePhysics.preparePhysicalShapeBounds(item)(local);
      return (
        Math.abs(min.x + width / 2) <= precision &&
        Math.abs(max.x - width / 2) <= precision &&
        Math.abs(min.z + depth / 2) <= precision &&
        Math.abs(max.z - depth / 2) <= precision &&
        Math.abs(max.y) <= precision
      );
    },
  );
  if (shape === undefined) return undefined;
  const plate: IPrepareMountTreadPlate = { pose: local, shape };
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
