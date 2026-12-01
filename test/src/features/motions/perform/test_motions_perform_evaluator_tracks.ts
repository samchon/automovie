import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanEvaluator } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";
import { preparedCurve } from "../../internal/prepared/preparedCurve";
import { preparedMotion } from "../../internal/prepared/preparedMotion";
import { vclose } from "../../internal/vclose";

/**
 * `AutoMovieMotionHumanEvaluator.sample` reads each track's polynomial and
 * writes the tracks over one another.
 *
 * Scenarios:
 *
 * 1. A cubic joint track reads its own polynomial inside a segment, and holds
 *    its end values before its first key and after its last.
 * 2. The second of two segments owns the key they share.
 * 3. A root track turns its position and its heading with its live input.
 * 4. Adding tracks sum; a weight of one half halves an added track and blends a
 *    replacing hinge halfway.
 * 5. A track writes nothing outside its window.
 * 6. Reads in order, reversed and shuffled are equal.
 */
export async function test_motions_perform_evaluator_tracks(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  function read(
    tracks: readonly IAutoMovieMotionHumanPreparedTrack[],
    seconds: number,
  ): IAutoMovieMotionHumanPosture {
    return AutoMovieMotionHumanEvaluator.sample({
      motion: preparedMotion.of(tracks),
      body,
      seconds,
      inputs: {
        cart: {
          transform: {
            position: { x: 1, y: 0, z: 2 },
            rotation: AutoMovieEngineQuaternion.fromAxisAngle(
              { x: 0, y: 1, z: 0 },
              90,
            ),
          },
          velocity: ZERO,
          angularVelocity: ZERO,
          acceleration: ZERO,
        },
      },
    });
  }
  function knee(
    tracks: readonly IAutoMovieMotionHumanPreparedTrack[],
    seconds: number,
  ): number | undefined {
    return read(tracks, seconds).joints.rightLowerLeg?.[0];
  }

  // 1 + 2t + 3t^2 + 4t^3 over [0.25, 0.75], then 50 held to 1.
  const curved: IAutoMovieMotionHumanPreparedTrack = {
    type: "joint",
    bone: "rightLowerLeg",
    from: 0,
    to: 1,
    blend: "replace",
    angles: {
      times: [0.25, 0.75, 1],
      width: 3,
      degree: 3,
      coefficients: [1, 2, 3, 4, ...ZEROS, 50, 0, 0, 0, ...ZEROS],
    },
  };
  const t: number = 0.3;
  TestValidator.predicate(
    "a segment reads its polynomial in its own seconds",
    nclose(knee([curved], 0.55)!, 1 + 2 * t + 3 * t ** 2 + 4 * t ** 3),
  );
  TestValidator.equals("held before the first key", knee([curved], 0), 1);
  TestValidator.equals(
    "the later segment owns its key",
    knee([curved], 0.75),
    50,
  );
  TestValidator.equals("held to the end", knee([curved], 1), 50);

  // A root a metre ahead of a cart turned 90 degrees at (1, 0, 2).
  const riding: IAutoMovieMotionHumanPosture = read(
    [
      {
        type: "root",
        from: 0,
        to: 1,
        input: "cart",
        position: preparedCurve.held(0, 0, 1),
        rotation: preparedCurve.yaw(1, 60),
      },
    ],
    0.5,
  );
  TestValidator.predicate(
    "the root rides its input",
    vclose(riding.root, { x: 2, y: 0, z: 2 }) && nclose(riding.yaw, 120),
  );

  const base: IAutoMovieMotionHumanPreparedTrack = joint(40, "replace");
  TestValidator.predicate(
    "added angles sum",
    nclose(knee([base, joint(10, "add")], 0.5)!, 50),
  );
  TestValidator.predicate(
    "a weight scales an added track",
    nclose(knee([base, joint(10, "add", 0.5)], 0.5)!, 45),
  );
  TestValidator.predicate(
    "a weight blends a replacing hinge",
    nclose(knee([base, joint(60, "replace", 0.5)], 0.5)!, 50),
  );
  TestValidator.equals(
    "a track writes only inside its window",
    knee([{ ...base, from: 0.2, to: 0.4 }], 0.5),
    undefined,
  );

  const seconds: readonly number[] = [0, 0.2, 0.4, 0.55, 0.75, 0.9, 1];
  const forward: (number | undefined)[] = seconds.map(
    (s: number): number | undefined => knee([curved], s),
  );
  TestValidator.equals(
    "a reversed read is equal",
    [...seconds]
      .reverse()
      .map((s: number): number | undefined => knee([curved], s))
      .reverse(),
    forward,
  );
  const shuffled: (number | undefined)[] = [];
  for (const i of [3, 0, 6, 2, 5, 1, 4])
    shuffled[i] = knee([curved], seconds[i]!);
  TestValidator.equals("a shuffled read is equal", shuffled, forward);
}

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const ZEROS: readonly number[] = [0, 0, 0, 0, 0, 0, 0, 0];

/** A knee held at a flexion. */
function joint(
  flexion: number,
  blend: "replace" | "add",
  weight?: number,
): IAutoMovieMotionHumanPreparedTrack {
  return {
    type: "joint",
    bone: "rightLowerLeg",
    from: 0,
    to: 1,
    blend,
    angles: preparedCurve.held(flexion, 0, 0),
    ...(weight === undefined ? {} : { weight: preparedCurve.held(weight) }),
  };
}
