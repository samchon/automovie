import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionTarget,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { HUMAN_LEXICON } from "../../../../../packages/motions/src/lexicon/internal/HUMAN_LEXICON";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionUnit } from "../../internal/motionActionUnit";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * The existing jab and cross rows preserve the displayed branch on an impact
 * cut.
 *
 * Scenarios:
 *
 * 1. The jab ends and the cross enters at the jab's exact impact event.
 * 2. Feet and elbows stay continuous on both sides of the cut. A foot the cut
 *    hands the cross in the air bears only once the cross sets it down; both
 *    feet keep their rates.
 * 3. Seeking to a time again yields the same placements.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Explains contact-cut continuity of the visible motion, contact roles and repeated seeking.
 * @evidence contracts/development/testing.md#behavioral-verification Builds the existing jab and cross clip rows, cuts at the emitted event and samples displayed feet and elbows on each side.
 * @evidence contracts/development/testing.md#independent-expectations The exact event time fixes the join. Left and right placement and velocity remain continuous, the landed foot keeps support, and repeated seeks return the same pose.
 */
export async function test_motions_striking_punch_impact_cut(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const target: IAutoMovieMotionTarget = {
    kind: "point",
    frame: "world",
    at: { x: 0, y: 1.56, z: 0.62 },
  };
  const performance: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "straight cut",
      laws: HUMAN_LEXICON.strike!.filter(
        (law) => law.name === "jab" || law.name === "cross",
      ),
      performers: [
        {
          subject: "a",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { level: "trained" },
        },
      ],
      composition: AutoMovieMotionHumanChain.subject("a")
        .guard({ style: "boxing", duration: 0.5 })
        .registered("jab", { at: target }, "lead")
        .until({ type: "event", event: "impact" })
        .registered("cross", { at: target }, "rear").node,
    });
  const [, lead, rear]: readonly IAutoMovieMotionHumanSegment[] =
    performance.segments("a");
  const cut: number = motionActionUnit.event(lead!, "impact");
  TestValidator.predicate(
    "the transition starts at the exact impact cut",
    nclose(lead!.end, cut, 1e-12) &&
      nclose(rear!.entryTime, cut, 1e-12) &&
      rear!.transition?.kind === "inertialize",
  );
  // A jab that stepped in still drags its rear foot at the impact, so the cut
  // may hand the cross a foot in the air; one thrown within reach hands it
  // both feet planted. Either way at most one foot is in the air, and the
  // cross sets it down: a plant after the entry and none from it.
  const feet = rear!.context.entry.feet;
  const airborne: readonly ("left" | "right")[] = (["left", "right"] as const).filter(
    (side) => !feet[side].planted,
  );
  TestValidator.predicate(
    "the cross keeps the touching foot and gives an airborne foot a landing",
    airborne.length <= 1 &&
      airborne.every(
        (side) =>
          rear!.plan.contacts.some(
            (contact) => contact.part === `${side}Foot` && contact.from > 0,
          ) &&
          rear!.plan.contacts.every(
            (contact) => contact.part !== `${side}Foot` || contact.from > 0,
          ),
      ),
  );
  function read(
    seconds: number,
  ): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> {
    return performance.bones("a", seconds);
  }
  const step: number = 1e-7;
  const after: ReturnType<typeof read> = read(cut + step);
  const before: ReturnType<typeof read> = read(cut - step);
  const exact: ReturnType<typeof read> = read(cut);
  const replay: ReturnType<typeof read> = read(cut + step);
  for (const bone of [
    "leftFoot",
    "rightFoot",
    "leftLowerArm",
    "rightLowerArm",
  ] as const)
    TestValidator.predicate(
      `${bone} keeps its place through the cut`,
      vclose(
        before.get(bone)!.worldPosition,
        exact.get(bone)!.worldPosition,
        1e-4,
      ) &&
        vclose(
          after.get(bone)!.worldPosition,
          exact.get(bone)!.worldPosition,
          1e-4,
        ) &&
        vclose(
          after.get(bone)!.worldPosition,
          replay.get(bone)!.worldPosition,
          1e-12,
        ),
    );
  for (const bone of ["leftFoot", "rightFoot"] as const) {
    const a = before.get(bone)!.worldPosition;
    const b = exact.get(bone)!.worldPosition;
    const c = after.get(bone)!.worldPosition;
    TestValidator.predicate(
      `${bone} keeps its displayed rate through the cut`,
      Math.hypot(
        (c.x - 2 * b.x + a.x) / step,
        (c.y - 2 * b.y + a.y) / step,
        (c.z - 2 * b.z + a.z) / step,
      ) < 0.01,
    );
  }
}
