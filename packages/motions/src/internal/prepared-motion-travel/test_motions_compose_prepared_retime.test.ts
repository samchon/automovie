import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";
import { assert } from "../../../../../test/src/support/unit";

import { prepareHumanCurve } from "../prepared-tracks/prepareHumanCurve";
import { prepareHumanJointTrack } from "../prepared-tracks/prepareHumanJointTrack";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { retimeHumanCurve } from "./retimeHumanCurve";
import { retimeHumanPart } from "./retimeHumanPart";
import { nclose } from "../../../../../test/src/features/internal/nclose";

export function test_motions_compose_prepared_retime(): void {
  // 1. A curve.
  const curve: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
    type: "scalar",
    keys: [
      { type: "stop", time: 0, value: 0 },
      { type: "pass", time: 0.5, value: 0.8 },
      { type: "stop", time: 1, value: 1 },
    ],
  });
  const slow: IAutoMovieMotionHumanPreparedCurve = retimeHumanCurve(
    curve,
    1,
    2,
  );
  assert.deepEqual(slow.times, [1, 2, 3], "times");
  assert.ok(
    [0.1, 0.3, 0.7, 0.9].every((t: number): boolean => nclose(read(slow, 1 + 2 * t), read(curve, t), 1e-12)),
    "reads",
  );

  // 2. A part.
  const joint: IAutoMovieMotionHumanPreparedJoint = prepareHumanJointTrack({
    start: 0,
    end: 1,
    bone: "head",
    blend: "add",
    angles: [{ type: "stop", time: 0, value: { x: 10, y: 0, z: 0 } }],
  });
  const part: IAutoMovieMotionHumanPreparedPart = retimeHumanPart(
    prepareHumanPart({
      tracks: [joint],
      events: [{ name: "hit", time: 0.5 }],
      cues: [{ entity: "bob", name: "flinch", time: 0.5 }],
      weapons: [
        {
          id: "fist",
          bone: "rightHand",
          tip: { x: 0, y: 0, z: 0 },
          tail: { x: 0, y: 0.1, z: 0 },
          radius: 0.05,
          start: 0.25,
          end: 0.75,
          speed: 6,
        },
      ],
    }),
    { offset: 1, scale: 2, sourceEnd: 1, targetEnd: 4 },
  );
  assert.deepEqual(
    [
    part.tracks[0]!.start,
    part.tracks[0]!.end,
    part.events[0]!.time,
    part.cues[0]!.time,
    part.weapons[0]!.start,
    part.weapons[0]!.end,
    part.weapons[0]!.speed,
],
    [1, 3, 2, 2, 1.5, 2.5, 3],
    "mapped",
  );

  // 3. A launch.
  const throwing: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({
    launches: [
      {
        prop: "ball",
        time: 0.5,
        point: { x: 0, y: 1.5, z: 0 },
        velocity: { x: 0, y: 2, z: 5 },
      },
    ],
  });
  assert.throws(
    (): IAutoMovieMotionHumanPreparedPart => retimeHumanPart(throwing, {
    offset: 0,
    scale: 2,
    sourceEnd: 1,
    targetEnd: 2,
}),
    "scaled launch",
  );
  assert.deepEqual(
    retimeHumanPart(throwing, { offset: 1, scale: 1, sourceEnd: 1, targetEnd: 2 })
    .launches[0]!.time,
    1.5,
    "moved launch",
  );
}

/* A scalar curve's value at a second inside its keys. */
function read(curve: IAutoMovieMotionHumanPreparedCurve, t: number): number {
  let segment: number = 0;
  while (t > curve.times[segment + 1]!) ++segment;
  const u: number = t - curve.times[segment]!;
  const stride: number = curve.degree + 1;
  let value: number = 0;
  for (let p: number = curve.degree; p >= 0; --p)
    value = value * u + curve.coefficients[segment * stride + p]!;
  return value;
}
