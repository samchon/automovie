import {
  AutoMovieEnginePhysicalPlanarPolygon,
  AutoMovieEngineVector3,
  type AutoMovieEnginePhysicsContactTypes,
} from "@automovie/engine";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_FOOT_BEARING } from "../../foot-support/HUMAN_FOOT_BEARING";
import { DOWN } from "../../reference-frames/DOWN";
import type { IMountTreadCell } from "./IMountTreadCell";
import type { IPrepareMountTreadPlate } from "./IPrepareMountTreadPlate";

/**
 * The paired witness nearest the ball in this cell's positive top patch.
 */
export function readMountTreadWitness(
  actor: IMountTreadCell,
  plate: IPrepareMountTreadPlate,
  ball: IAutoMovieVector3,
  shift: number,
  precision: number,
): AutoMovieEnginePhysicsContactTypes.IPoint | undefined {
  const pose: IAutoMovieRigidTransform = {
    ...actor.pose,
    position: { ...actor.pose.position, x: actor.pose.position.x + shift },
  };
  const patch: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] = [];
  let selected: AutoMovieEnginePhysicsContactTypes.IPoint | undefined;
  let nearest: number = Infinity;
  for (const witness of actor.patch(pose, plate.pose, DOWN)) {
    const { pointA, pointB } = witness;
    if (
      Math.abs(pointB.y) > precision ||
      AutoMovieEngineVector3.distance(pointA, pointB) > HUMAN_FOOT_BEARING
    )
      continue;

    patch.push({ x: pointB.x, y: pointB.z });
    const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      pointB,
      ball,
    );
    const squared: number = AutoMovieEngineVector3.dot(delta, delta);
    if (squared >= nearest) continue;
    nearest = squared;
    selected = witness;
  }
  return AutoMovieEnginePhysicalPlanarPolygon.area(
    AutoMovieEnginePhysicalPlanarPolygon.hull(patch),
  ) > 0
    ? selected
    : undefined;
}
