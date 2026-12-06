import { AutoMovieArchetypeBar } from "@automovie/archetypes";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanTouch,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";

/**
 * A touch's hold of a rail takes it as a grip does: the hand closes its digits
 * on the bar's surface instead of resting flat on it, and leaves the rail where
 * it stands.
 *
 * Scenarios, on an m-average performer standing at the origin facing +Z before
 * the stock rail (`AutoMovieArchetypeBar`, kind `rail`) fixed 0.35 m ahead,
 * holding its `bar` with the right hand for 0.6 s:
 *
 * 1. Midway through the hold, the index, middle and ring fingers' distal joints
 *    lie within the bar's radius and a quarter of the hand's breadth (a
 *    finger's thickness) of its axis: the digits are closed on it.
 * 2. The hold declares one right-hand grip window on the rail that does not carry
 *    it, and the rail keeps its placement through the hold.
 */
export async function test_motions_touch_hold_rail(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const rail = AutoMovieArchetypeBar.create({ kind: "rail" });
  const bar: IAutoMovieAffordance = rail.affordance("bar");
  const at: IAutoMovieVector3 = { x: 0, y: 0, z: 0.35 };
  const film: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "hold rail",
      performers: [
        {
          subject: "actor",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [
        AutoMovieMotionHumanObject.prop("rail", rail, {
          at,
          yaw: 0,
          fixed: true,
        }),
      ],
      composition: AutoMovieMotionHumanChain.subject("actor")
        .play({
          name: "stand",
          template: AutoMovieMotionHumanEveryday.stand,
          params: { hold: 0.3 },
        })
        .play({
          name: "touch",
          anchor: "hold",
          template: AutoMovieMotionHumanTouch.touch,
          params: {
            target: { kind: "prop", subject: "rail", point: "bar" },
            kind: "hold",
            hand: "right",
            hold: 0.6,
          },
        }).node,
    });

  // 1. The digits on the bar, midway through the hold.
  const ready: number = film.time({ of: "hold", event: "ready" });
  const relax: number = film.time({ of: "hold", event: "relax" });
  const mid: number = (ready + relax) / 2;
  const radius: number = (bar.aperture ?? 0) / 2;
  const axis: { y: number; z: number } = {
    y: bar.frame.translation.y,
    z: at.z + bar.frame.translation.z,
  };
  const distal: AutoMovieHumanoidBone[] = [
    "rightIndexDistal",
    "rightMiddleDistal",
    "rightRingDistal",
  ];
  const bones = film.preparePerformer("actor").prepareBones(distal)(mid);
  const off: number[] = distal.map((bone: AutoMovieHumanoidBone): number => {
    const p: IAutoMovieVector3 = bones[AutoMovieEngineBoneIndex[bone]]!.worldPosition;
    return Math.hypot(p.y - axis.y, p.z - axis.z);
  });
  const bound: number = radius + body.measure.handBreadth / 4;
  TestValidator.predicate(
    `the fingers are closed on the bar: distal joints ${off.map((d: number): string => (d * 1000).toFixed(1)).join(", ")} mm from its axis, within ${(bound * 1000).toFixed(1)} mm`,
    off.every((d: number): boolean => d <= bound),
  );

  // 2. One grip window that does not carry the rail, which stays put.
  const windows: readonly IAutoMovieMotionHumanContactWindow[] = film
    .segments("actor")
    .flatMap((segment) => segment.motion.contacts)
    .filter(
      (window: IAutoMovieMotionHumanContactWindow): boolean =>
        window.kind === "grip",
    );
  const frame: IAutoMovieRigidTransform = film.prop("rail")(mid);
  TestValidator.predicate(
    "one right-hand grip window on the rail, not carrying it, and the rail in place",
    windows.length === 1 &&
      windows[0]!.part === "rightHand" &&
      windows[0]!.support.kind === "prop" &&
      windows[0]!.support.subject === "rail" &&
      windows[0]!.support.carries === false &&
      Math.hypot(
        frame.position.x - at.x,
        frame.position.y - at.y,
        frame.position.z - at.z,
      ) <= 1e-12,
  );
}
