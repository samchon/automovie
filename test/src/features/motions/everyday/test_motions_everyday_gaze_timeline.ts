import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanGaze,
  IAutoMovieMotionHumanLayer,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import {
  prepareHumanGazeLayer,
} from "../../../../../packages/motions/src/compose/internal/prepareHumanGazeLayer";
import { prepareHumanGazeAim } from "../../../../../packages/motions/src/compose/internal/prepareHumanGazeAim";
import { prepareHumanGazeDirection } from "../../../../../packages/motions/src/compose/internal/prepareHumanGazeDirection";
import { prepareHumanGazeSaccade } from "../../../../../packages/motions/src/compose/internal/prepareHumanGazeSaccade";
import { prepareHumanGazeTurn } from "../../../../../packages/motions/src/compose/internal/prepareHumanGazeTurn";
import { prepareSplitHumanGaze } from "../../../../../packages/motions/src/compose/internal/prepareSplitHumanGaze";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * A conversation's gaze track keeps its previous active target while taking
 * over part by part, and releases when the last request stops turning back.
 *
 * Scenarios:
 *
 * 1. Before the first target and after the last return, keep the incoming pose.
 * 2. At an exact cue, the preceding gaze continues with zero new weight.
 * 3. Three overlapping requests compose in order. Their minimum-jerk weights use
 *    each part's timing and the product of later fades.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios state the unchanged entry, exact cue and layered takeovers.
 * @evidence contracts/development/testing.md#behavioral-verification Applies the prepared gaze modifier to one stored body with three person targets and sparse and overlapping cues.
 * @evidence contracts/development/testing.md#independent-expectations Fixed cue instants and the closed-form quintic and fade products determine the expected joints at each sample.
 */
export async function test_motions_everyday_gaze_timeline(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const base = motionActionContext(body, {});
  const posture: IAutoMovieMotionHumanPosture = base.entry.posture;
  const requests: IAutoMovieMotionHumanGaze.ILayer[] = [
    {
      target: { kind: "person", subject: "one", region: "face" },
      start: 0,
      end: 0.5,
      with: "head",
    },
    {
      target: { kind: "person", subject: "two", region: "face" },
      start: 0.26,
      end: 0.7,
      with: "head",
    },
    {
      target: { kind: "person", subject: "three", region: "face" },
      start: 0.28,
      end: 0.9,
      with: "head",
    },
  ];
  const points: Record<string, IAutoMovieVector3> = {
    one: { x: 1.5, y: 1.6, z: 1.5 },
    two: { x: -1, y: 1.6, z: 1 },
    three: { x: 0.8, y: 1.75, z: 1 },
  };
  const context: Pick<IAutoMovieMotionHumanLayer.IContext, "body" | "prepareAim"> = {
    body,
    prepareAim: (target) => {
      if (target.kind !== "person") throw new Error("Expected a face target");
      const face: IAutoMovieVector3 = points[target.subject]!;
      return (seconds) => ({
        point: { ...face, y: face.y + 0.02 * seconds },
        normal: { x: 0, y: 0, z: -1 },
      });
    },
  };
  const track = prepareHumanGazeLayer(requests).apply(context);
  const firstTwo = prepareHumanGazeLayer(requests.slice(0, 2)).apply(context);
  const lastOnly = prepareHumanGazeLayer(requests.slice(2)).apply(context);
  function same(
    a: IAutoMovieMotionHumanPosture,
    b: IAutoMovieMotionHumanPosture,
  ): boolean {
    const bones: AutoMovieHumanoidBone[] = [
      "head",
      "neck",
      "leftEye",
      "rightEye",
      "chest",
      "spine",
    ];
    return bones.every((bone): boolean =>
      ([0, 1, 2] as const).every((axis): boolean =>
        nclose(a.joints[bone]?.[axis] ?? 0, b.joints[bone]?.[axis] ?? 0, 1e-10),
      ),
    );
  }
  TestValidator.predicate(
    "outside the track",
    track(posture, -0.1) === posture && track(posture, 1.6) === posture,
  );
  TestValidator.predicate(
    "the third speaker has zero weight on the cue",
    same(
      track(posture, 0.28),
      firstTwo(posture, 0.28),
    ),
  );

  function jerk(x: number): number {
    const u: number = Math.min(1, Math.max(0, x));
    return u ** 3 * (10 + u * (-15 + 6 * u));
  }
  const t: number = 0.34;
  const direction = prepareHumanGazeDirection(body);
  const split = prepareSplitHumanGaze("head");
  const saccade = prepareHumanGazeSaccade();
  const turn = prepareHumanGazeTurn();
  const aim = prepareHumanGazeAim(body, "head");
  const stages = requests.map((request) => {
    const point: IAutoMovieVector3 = context.prepareAim(request.target)(t).point;
    const { yaw, pitch } = direction(posture, point);
    const { head } = split(yaw, pitch);
    return {
      point,
      eyes: jerk((t - request.start) / saccade(Math.min(Math.hypot(yaw, pitch), 30))),
      head: jerk((t - request.start) / turn(Math.hypot(head.yaw, head.pitch))),
    };
  });
  let expected: IAutoMovieMotionHumanPosture = posture;
  for (const [i, current] of stages.entries()) {
    const next = stages[i + 1];
    const last = stages[i + 2];
    expected = aim(expected, current.point, {
      eyes: current.eyes * (1 - (next?.eyes ?? 0)) * (1 - (last?.eyes ?? 0)),
      head: current.head * (1 - (next?.head ?? 0)) * (1 - (last?.head ?? 0)),
      trunk: 0,
    });
  }
  TestValidator.predicate(
    "overlapping target fades",
    same(track(posture, t), expected),
  );
  TestValidator.predicate(
    "shuffled samples replay the active requests",
    same(track(posture, t), expected) &&
      same(track(posture, 0.8), lastOnly(posture, 0.8)) &&
      same(track(posture, t), expected),
  );
}
