import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";

/** How far each gaze may miss the other's face, degrees. */
const MISS: number = 3;

/**
 * Two performers who look at each other's face at once each see the other
 * through the other's modifier stages before their own look (A3 §2.16d): the
 * performance evaluates a look that reads a partner whose own look reads it
 * back, the reads end, and both gazes land.
 *
 * Two standing performers 2 m apart, the second 0.7 m to the first's left so
 * each must turn to the other, look at each other's face from the start.
 *
 * Scenarios:
 *
 * 1. The take plays: both performers' postures and bones are read at every
 *    tenth of a second over the looks.
 * 2. Once both looks have settled, each performer's eyes point at the other's
 *    displayed face within 3 degrees. The cap leaves out the partner's own
 *    head aim, which moves the face by a few millimetres at 2 m, far inside
 *    3 degrees.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the two looks at each other, the offset that makes each turn, the play and the landing.
 * @evidence contracts/development/testing.md#behavioral-verification Plans two stock looks at each other in one performance and reads the displayed eye bones and the face site.
 * @evidence contracts/development/testing.md#independent-expectations Each eye's line is its bone's forward axis; the face is where the performance displays the other's face, so a landing within 3 degrees is the look's own aim.
 */
export async function test_motions_perform_mutual_gaze(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const a = AutoMovieMotionHumanChain.subject("a").look(
    { target: { kind: "person", subject: "b", region: "face" }, duration: 1.4 },
    "seeA",
  );
  const b = AutoMovieMotionHumanChain.subject("b").look(
    { target: { kind: "person", subject: "a", region: "face" }, duration: 1.4 },
    "seeB",
  );
  const performance: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "mutual-gaze",
      performers: [
        {
          subject: "a",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
        {
          subject: "b",
          body,
          at: { x: 0.7, y: 0, z: 2 },
          yaw: 180,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [],
      composition: a.with(b).node,
    });

  // 1. It plays.
  let read: number = 0;
  for (let tenth: number = 0; tenth <= 14; ++tenth)
    for (const subject of ["a", "b"]) {
      performance.posture(subject, tenth / 10);
      performance.bones(subject, tenth / 10);
      ++read;
    }
  TestValidator.predicate("the take plays", read === 30);

  // 2. Both gazes land.
  const settled: number = Math.max(
    performance.instant({ of: "seeA", event: "settled" }),
    performance.instant({ of: "seeB", event: "settled" }),
  );
  const miss = (who: string, at: string): number => {
    const bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
      performance.bones(who, settled);
    // The other's face: its region's point on the bone it rides, posed.
    const region = body.surfaces.regions.face;
    const carrier: IAutoMovieResolvedBone = performance
      .bones(at, settled)
      .get(region.bone)!;
    const face: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      carrier.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(carrier.worldRotation, region.point),
    );
    let most: number = 0;
    for (const eye of ["leftEye", "rightEye"] as const) {
      const bone: IAutoMovieResolvedBone = bones.get(eye)!;
      const line: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        bone.worldRotation,
        { x: 0, y: 0, z: 1 },
      );
      const want: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(face, bone.worldPosition),
      );
      most = Math.max(
        most,
        (Math.acos(
          Math.min(1, Math.max(-1, AutoMovieEngineVector3.dot(line, want))),
        ) *
          180) /
          Math.PI,
      );
    }
    return most;
  };
  TestValidator.predicate(
    "each gaze lands on the other's face",
    miss("a", "b") < MISS && miss("b", "a") < MISS,
  );
}
