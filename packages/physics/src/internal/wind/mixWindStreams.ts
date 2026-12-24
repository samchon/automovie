import {
  AutoMovieGeometryUnitStepOperations as Step,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieVector3,
  IAutoMovieWindStream,
} from "@automovie/interface";

import type { AutoMoviePhysicsWind } from "../../physics/dynamics/AutoMoviePhysicsWind";

/**
 * Add local streams of air to a wind.
 *
 * @reference Blender d812e0543394 (GPL-2.0), `source/blender/blenkernel/intern/effect.cc`,
 * `effector_falloff` with `PFIELD_FALL_TUBE`: a field reaches along its axis and across
 * it, by the product of an axial and a radial falloff. The edge here is a smoothstep.
 */
export function mixWindStreams(
  field: AutoMoviePhysicsWind.IField,
  streams: readonly IAutoMovieWindStream[],
): AutoMoviePhysicsWind.IField {
  const rows = streams.flatMap((stream) => {
    const speed: number = V.length(stream.velocity);
    return speed
      ? [{ ...stream, speed, axis: V.scale(stream.velocity, 1 / speed) }]
      : [];
  });
  if (!rows.length) return field;
  const share = (ratio: number, fade: number): number =>
    Step.smoothstep(Math.min(1, Math.max(0, (1 - ratio) / fade)));
  return {
    peak: rows.reduce((sum, { speed }) => sum + speed, field.peak),
    at: (point, seconds): IAutoMovieVector3 => {
      let air: IAutoMovieVector3 = field.at(point, seconds);
      for (const { origin, velocity, axis, length, radius, fade } of rows) {
        const way: IAutoMovieVector3 = V.subtract(point, origin);
        const along: number = V.dot(way, axis);
        if (along < 0 || along >= length) continue;
        const across: number = V.length(V.addScaled(way, axis, -along));
        air = V.addScaled(air, velocity, share(along / length, fade) * share(across / radius, fade));
      }
      return air;
    },
  };
}
