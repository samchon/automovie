import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { FORWARD } from "../../reference-frames/FORWARD";
import { band as sitPlaceBand } from "../../vehicle-transfers/sit-place/band";
import type { IAnchor } from "./IAnchor";
import type { IPrepareMountMaterialSeatContext } from "./IPrepareMountMaterialSeatContext";

/**
 * Choose the nearest supported station inside both anchored leg's reach shells.
 */
export function supportedReach(
  body: IAutoMovieMotionHumanBody,
  support: IPrepareMountMaterialSeatContext,
  feet: readonly IAnchor[],
  bones: IAutoMovieResolvedBones,
): IAutoMovieVector3 {
  type Interval = readonly [number, number];
  const direction = AutoMovieEngineQuaternion.rotateVector(
    support.seat.frame.rotation,
    FORWARD,
  );
  const { point, range } = support.domain;
  let stations: Interval[] = [[range[0] - point.z, range[1] - point.z]];
  for (const { side, ankle } of feet) {
    const difference = AutoMovieEngineVector3.subtract(
      ankle.position,
      bones[
        side === "left"
          ? AutoMovieEngineBoneIndex.leftUpperLeg
          : AutoMovieEngineBoneIndex.rightUpperLeg
      ]!.worldPosition,
    );
    const along = AutoMovieEngineVector3.dot(direction, difference);
    const across = Math.max(
      0,
      AutoMovieEngineVector3.dot(difference, difference) - along ** 2,
    );
    const geometry = (side === "left"
      ? body.chains.leftLeg
      : body.chains.rightLeg)
      ?.rig?.span?.geometry;
    const [minimum, maximum] = sitPlaceBand(body, side);
    const lower =
      geometry === undefined || geometry === null
        ? minimum ** 2
        : geometry.k - geometry.span;
    const upper =
      geometry === undefined || geometry === null
        ? maximum ** 2
        : geometry.k + geometry.span;
    if (across > upper) return { x: 0, y: 0, z: 0 };
    const outside = Math.sqrt(upper - across);
    const inside = Math.sqrt(Math.max(0, lower - across));
    const reach: Interval[] =
      inside === 0
        ? [[along - outside, along + outside]]
        : [
            [along - outside, along - inside],
            [along + inside, along + outside],
          ];
    stations = stations.flatMap(([a, b]) =>
      reach.flatMap(([c, d]): Interval[] => {
        const start = Math.max(a, c);
        const end = Math.min(b, d);
        return start <= end ? [[start, end]] : [];
      }),
    );
  }
  const best = stations.reduce((nearest, [start, end]) => {
    const candidate = Math.max(start, Math.min(end, 0));
    return Math.abs(candidate) < Math.abs(nearest) ? candidate : nearest;
  }, Infinity);
  return AutoMovieEngineVector3.scale(direction, best === Infinity ? 0 : best);
}
