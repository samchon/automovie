import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { prepareHumanCurve } from "../../../../../packages/motions/src/compose/prepared/prepareHumanCurve";
import { prepareHumanJointTrack } from "../../../../../packages/motions/src/compose/prepared/prepareHumanJointTrack";
import { prepareHumanPart } from "../../../../../packages/motions/src/compose/prepared/prepareHumanPart";
import { retimeHumanCurve } from "../../../../../packages/motions/src/compose/prepared/retimeHumanCurve";
import { retimeHumanPart } from "../../../../../packages/motions/src/compose/prepared/retimeHumanPart";
import { nclose } from "../../internal/nclose";

/**
 * `retimeHumanCurve` and `retimeHumanPart` move and scale prepared data in
 * time, `t' = offset + scale t`, without a closure.
 *
 * Scenarios:
 *
 * 1. A curve scaled by 2 and moved by 1 reads at `1 + 2t` what it read at `t`.
 * 2. A part's track window, contact, cue, weapon speed and event time follow
 *    the map from a 1-second motion into a 4-second one.
 * 3. A part that launches a prop is refused under a scale, and only moved
 *    under none.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Retimes typed curves and parts and reads every mapped field.
 * @evidence contracts/development/testing.md#independent-expectations Mapped seconds and shares are computed by hand from the affine map.
 */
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
  TestValidator.equals("times", slow.times, [1, 2, 3]);
  TestValidator.predicate(
    "reads",
    [0.1, 0.3, 0.7, 0.9].every((t: number): boolean =>
      nclose(read(slow, 1 + 2 * t), read(curve, t), 1e-12),
    ),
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
  TestValidator.equals(
    "mapped",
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
  TestValidator.error("scaled launch", (): IAutoMovieMotionHumanPreparedPart =>
    retimeHumanPart(throwing, {
      offset: 0,
      scale: 2,
      sourceEnd: 1,
      targetEnd: 2,
    }),
  );
  TestValidator.equals(
    "moved launch",
    retimeHumanPart(throwing, { offset: 1, scale: 1, sourceEnd: 1, targetEnd: 2 })
      .launches[0]!.time,
    1.5,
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
