import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanGaze,
  IAutoMovieMotionHumanLayer,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { HumanGaze } from "../../../../../packages/motions/src/compose/internal/HumanGaze";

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
 * @evidence contracts/development/testing.md#behavioral-verification Applies the public gaze layer to one stored body with three person targets and sparse and overlapping cues.
 * @evidence contracts/development/testing.md#independent-expectations Fixed cue instants and the closed-form quintic and fade products determine the expected joints at each sample.
 */
export async function test_motions_everyday_gaze_timeline(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const base = motionActionContext(body, {});
  const posture: IAutoMovieMotionHumanPosture = base.entry.posture;
  const model = HumanGaze;
  const requests: IAutoMovieMotionHumanGaze.ILayer[] = [
    {
      target: { kind: "person", subject: "one", region: "face" },
      from: 0,
      to: 0.5,
      with: "head",
    },
    {
      target: { kind: "person", subject: "two", region: "face" },
      from: 0.26,
      to: 0.7,
      with: "head",
    },
    {
      target: { kind: "person", subject: "three", region: "face" },
      from: 0.28,
      to: 0.9,
      with: "head",
    },
  ];
  const points: Record<string, IAutoMovieVector3> = {
    one: { x: 1.5, y: 1.6, z: 1.5 },
    two: { x: -1, y: 1.6, z: 1 },
    three: { x: 0.8, y: 1.75, z: 1 },
  };
  const context: IAutoMovieMotionHumanLayer.IContext = {
    ...base,
    action: () => undefined,
    aim: (target, seconds) => {
      if (target.kind !== "person") throw new Error("Expected a face target");
      const face: IAutoMovieVector3 = points[target.subject]!;
      return {
        point: { ...face, y: face.y + 0.02 * seconds },
        normal: { x: 0, y: 0, z: -1 },
      };
    },
  };
  const track: IAutoMovieMotionHumanLayer = model.layer(requests);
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
    track.apply(posture, -0.1, context) === posture &&
      track.apply(posture, 1.6, context) === posture,
  );
  TestValidator.predicate(
    "the third speaker has zero weight on the cue",
    same(
      track.apply(posture, 0.28, context),
      model.layer(requests.slice(0, 2)).apply(posture, 0.28, context),
    ),
  );

  function jerk(x: number): number {
    const u: number = Math.min(1, Math.max(0, x));
    return u ** 3 * (10 + u * (-15 + 6 * u));
  }
  const t: number = 0.34;
  const starts: IAutoMovieMotionHumanGaze.IAimWeights[] = requests.map(
    (request) => {
      const point: IAutoMovieVector3 = context.aim(request.target, t).point;
      const { yaw, pitch } = model.direction(body, posture, point);
      const parts: IAutoMovieMotionHumanGaze.ISplit = model.split(
        yaw,
        pitch,
        "head",
      );
      return {
        eyes: jerk(
          (t - request.from) /
            model.saccade(Math.min(Math.hypot(yaw, pitch), 30)),
        ),
        head: jerk(
          (t - request.from) /
            model.turn(Math.hypot(parts.head.yaw, parts.head.pitch)),
        ),
        trunk: 0,
      };
    },
  );
  let expected: IAutoMovieMotionHumanPosture = posture;
  for (const [i, request] of requests.entries()) {
    const [current, next, last] = starts.slice(i);
    expected = model.aim(
      body,
      expected,
      context.aim(request.target, t).point,
      "head",
      {
        eyes: current!.eyes * (1 - (next?.eyes ?? 0)) * (1 - (last?.eyes ?? 0)),
        head: current!.head * (1 - (next?.head ?? 0)) * (1 - (last?.head ?? 0)),
        trunk: 0,
      },
    );
  }
  TestValidator.predicate(
    "overlapping target fades",
    same(track.apply(posture, t, context), expected),
  );
  TestValidator.predicate(
    "shuffled samples replay the active requests",
    same(track.apply(posture, t, context), expected) &&
      same(
        track.apply(posture, 0.8, context),
        model.layer(requests.slice(2)).apply(posture, 0.8, context),
      ) &&
      same(track.apply(posture, t, context), expected),
  );
}
