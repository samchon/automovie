import {
  AutoMovieCorePhysicalPlanarPolygon,
  AutoMovieCoreVector3,
  type AutoMovieCorePhysicsContactTypes,
} from "@automovie/core";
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
): AutoMovieCorePhysicsContactTypes.IPoint | undefined {
  const pose: IAutoMovieRigidTransform = {
    ...actor.pose,
    position: { ...actor.pose.position, x: actor.pose.position.x + shift },
  };
  const patch: AutoMovieCorePhysicalPlanarPolygon.IPoint[] = [];
  let selected: AutoMovieCorePhysicsContactTypes.IPoint | undefined;
  let nearest: number = Infinity;
  for (const witness of actor.patch(pose, plate.pose, DOWN)) {
    const { pointA, pointB } = witness;
    if (
      Math.abs(pointB.y) > precision ||
      AutoMovieCoreVector3.distance(pointA, pointB) > HUMAN_FOOT_BEARING
    )
      continue;

    patch.push({ x: pointB.x, y: pointB.z });
    const delta: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      pointB,
      ball,
    );
    const squared: number = AutoMovieCoreVector3.dot(delta, delta);
    if (squared >= nearest) continue;
    nearest = squared;
    selected = witness;
  }
  return AutoMovieCorePhysicalPlanarPolygon.area(
    AutoMovieCorePhysicalPlanarPolygon.hull(patch),
  ) > 0
    ? selected
    : undefined;
}
