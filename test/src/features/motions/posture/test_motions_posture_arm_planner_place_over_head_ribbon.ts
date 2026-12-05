import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanArmGeometry,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import {
  prepareAdmittedHumanArmTrajectory,
} from "../../../../../packages/motions/src/internal/arm-trajectory/solver/prepareAdmittedHumanArmTrajectory";
import type {
  IAdmittedHumanArmTrajectory,
} from "../../../../../packages/motions/src/internal/arm-trajectory/solver/IAdmittedHumanArmTrajectory";
import {
  readmitHumanArmTrajectory,
} from "../../../../../packages/motions/src/internal/arm-trajectory/solver/readmitHumanArmTrajectory";
import { armPlannerAuthored } from "../../internal/armPlanner/armPlannerAuthored";
import { armPlannerPlayback } from "../../internal/armPlanner/armPlannerPlayback";
import { armTrajectoryReading } from "../../internal/armTrajectoryReading";
import { motionHumanBody } from "../../internal/motionHumanBody";
import type { ISite as IHumanArmTrajectoryModelSite } from "../../../../../packages/motions/src/internal/arm-trajectory/human-arm-trajectory-model/ISite";

/**
 * Both hands place a ribbon around a moving head. One end has a world cue,
 * and the other end moves with the first hand during the hold.
 *
 * Scenarios:
 *
 * 1. Holding the second hand at its previous pose misses the coupled site.
 * 2. The corrected pose is admitted. Both displayed pads meet their cues,
 *    both forearms clear the head, and both paths keep their ranges and C2 joins.
 */
export function test_motions_posture_arm_planner_place_over_head_ribbon(): void {
  const body = motionHumanBody("m-average");
  const sides = ["right", "left"] as const;
  const arms = sides.map((side) => armPlannerAuthored(body, side, false));
  const base = arms[0]!.base();
  const frame = arms.map((arm) => arm.place(base));
  const clock = [0, 0.4, 0.8, 1.2, 1.6];
  const hold = [1, 2, 3];
  const contact = { x: 0, y: 0.03, z: 0 };
  const disc = 0.002;
  const radius = 0.07;

  const pose = (flexion: number): IAutoMovieMotionHumanArmClearance.IArm => ({
    upper: [0, 25, 0],
    lower: [flexion, 0, -25],
    hand: [0, 10, 0],
  });
  const pad = ({
    wrist,
    hand,
  }: Pick<IAutoMovieMotionHumanArmGeometry.IPlaced, "wrist" | "hand">) =>
    AutoMovieEngineVector3.add(
      wrist,
      AutoMovieEngineQuaternion.rotateVector(hand, contact),
    );
  const poses = [
    [75, 87, 100, 92, 75].map(pose),
    [78, 89, 102, 94, 78].map(pose),
  ];
  const placed = poses.map((path, a) =>
    path.map((q) => frame[a]!(arms[a]!.encode(q))),
  );
  const middle = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.add(placed[0]![2]!.wrist, placed[1]![2]!.wrist),
    0.5,
  );
  const head = (t: number) => ({ ...middle, z: middle.z + 0.1 * (t - 0.8) });
  const shape = armTrajectoryReading.sphere(radius);
  const rotation = AutoMovieEngineQuaternion.identity();
  const sites = placed.map((path, a) =>
    path.map((at, k): IHumanArmTrajectoryModelSite | undefined => {
      if (!hold.includes(k)) return undefined;
      const point = pad(at);
      if (a === 0) return { point, contact, disc };
      const carrier = placed[0]![k]!;
      return {
        // The captured world point stays at the first hold. The cue rides the hand.
        point: pad(path[hold[0]!]!),
        contact,
        disc,
        on: {
          arm: 0,
          owner: "hand",
          point: AutoMovieEngineQuaternion.rotateVector(
            AutoMovieEngineQuaternion.inverse(carrier.hand),
            AutoMovieEngineVector3.subtract(point, carrier.wrist),
          ),
        },
      };
    }),
  );
  const held = poses.map((path) =>
    path.map((q, k) => (hold.includes(k) ? q : undefined)),
  );
  const lagging = held[1]!.map((q, k) => (k === 2 ? held[1]![1] : q));
  const refused = prepareAdmittedHumanArmTrajectory(
    {
      body,
      times: clock,
      bases: clock.map((t) => ({
        ...base,
        others: [
          {
            bone: "head",
            pose: { position: head(t), rotation },
            shapes: [shape],
          },
        ],
      })),
      arms: sides.map((side, a) => ({
        side,
        rest: poses[a]![0]!,
        sites: sites[a]!,
      })),
      ratio: (t) => Math.min(1, t / 0.4, (1.6 - t) / 0.4),
    },
    [held[0]!, lagging],
    1,
    () => 2,
  );
  TestValidator.equals(
    "the lagging hand fails the middle site's admission",
    [refused.admitted, refused.refused, refused.read.evaluation?.worst.at],
    [false, "site", 2],
  );
  const miss = (a: number, k: number, laid: IAdmittedHumanArmTrajectory) =>
    AutoMovieEngineVector3.distance(
      pad(frame[a]!(arms[a]!.encode(laid.trajectories[a]!(clock[k]!)))),
      pad(placed[a]![k]!),
    );
  TestValidator.predicate(
    "the lagging pad is over 20 mm from its cue",
    miss(1, 2, refused) > 0.02,
  );

  const corrected = readmitHumanArmTrajectory(refused, held);
  TestValidator.predicate(
    "the corrected ribbon is admitted",
    corrected.admitted,
  );
  arms.forEach((arm, a) => {
    TestValidator.predicate(
      `${sides[a]} pad meets each authored cue`,
      hold.every((k) => miss(a, k, corrected) <= disc),
    );
    const play = corrected.trajectories[a]!;
    TestValidator.predicate(
      `${sides[a]} forearm clears the moving head`,
      Array.from({ length: 17 }, (_, i) => i / 10).every(
        (t) =>
          armPlannerAuthored.forearmDistance(
            frame[a]!(arm.encode(play(t))),
            head(t),
          ) > radius,
      ),
    );
    TestValidator.equals(
      `${sides[a]} playback stays in range with C2 joins`,
      armPlannerPlayback(arm.setup, play, clock),
      [],
    );
  });
}
