import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { HumanSegmentEntry } from "../../../../../packages/motions/src/perform/internal/HumanSegmentEntry";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/** A contact window over shares of the plan. */
function window(
  part: IAutoMovieMotionHumanContactWindow["part"],
  kind: IAutoMovieMotionHumanContactWindow["kind"],
  from: number,
  to: number,
): IAutoMovieMotionHumanContactWindow {
  return { part, kind, from, to, support: { kind: "ground" } };
}

/**
 * `HumanSegmentEntry.supports` is what the body rests on as an action is left
 * at a second: the contact windows open at the second's share of the plan, `(t
 * − start) / duration` held within [0, 1], ends included, a grip and a strike
 * aside. Each open contact keeps its support frame and optional anatomical
 * region, sole socket and weight share. Before any action both feet are planted
 * on the ground.
 *
 * A plan from 2 s lasting 4 s: the left foot planted over shares 0 to 0.5, the
 * right foot from 0.25 to 1, the right hand gripping and the left hand striking
 * throughout.
 *
 * Scenarios:
 *
 * 1. Before any action, both feet on the ground.
 * 2. At 3 s, share 0.25: both feet, not the grip or the strike.
 * 3. At 4 s, share 0.5, the left foot's last share: both feet still.
 * 4. At 5 s, share 0.75: the right foot alone.
 * 5. At 1 s and 9 s the share is held at 0 and 1: the left foot, then the right.
 * 6. The left foot keeps the named stirrup, sole region, ball socket and zero
 *    load. The right foot keeps its explicit foot-local offset and leaves its
 *    other optional fields unassigned.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names default feet, inclusive and clamped plan shares, grip and strike exclusion, and retained support frame and contact metadata.
 * @evidence contracts/development/testing.md#behavioral-verification Calls `HumanSegmentEntry.supports` with no prior action and with a typed contact plan at five film seconds. It compares exact support membership and then reads the stirrup, offsets, region, socket, and load fields directly.
 * @evidence contracts/development/testing.md#independent-expectations With plan start 2 s and duration 4 s, film seconds 3, 4, and 5 give shares 0.25, 0.5, and 0.75. They include both feet, both feet again, and only the right foot. Times 1 and 9 clamp to shares 0 and 1.
 */
export function test_motions_perform_segment_entry_supports(): void {
  // 1. No action.
  TestValidator.equals(
    "both feet on the ground before any action",
    HumanSegmentEntry.supports(undefined, 0),
    [
      { part: "leftFoot", kind: "plant", support: { kind: "ground" } },
      { part: "rightFoot", kind: "plant", support: { kind: "ground" } },
    ],
  );

  // 2 to 5. The windows open at a share.
  const previous: HumanSegmentEntry.ISupportsPrevious = {
    start: 2,
    plan: {
      duration: 4,
      contacts: [
        {
          ...window("leftFoot", "plant", 0, 0.5),
          support: { kind: "prop", subject: "horse", point: "leftStirrup" },
          region: "soleLeft",
          socket: "ball",
          load: 0,
        },
        {
          ...window("rightFoot", "plant", 0.25, 1),
          socket: { x: 0, y: -1 / 16, z: 1 / 8 },
        },
        window("rightHand", "grip", 0, 1),
        window("leftHand", "strike", 0, 1),
      ],
    },
  };
  function parts(seconds: number): string[] {
    return HumanSegmentEntry.supports(previous, seconds).map(
      (s: ReturnType<typeof HumanSegmentEntry.supports>[number]): string =>
        s.part,
    );
  }
  TestValidator.equals(
    "the open windows at each share",
    [parts(3), parts(4), parts(5), parts(1), parts(9)],
    [
      ["leftFoot", "rightFoot"],
      ["leftFoot", "rightFoot"],
      ["rightFoot"],
      ["leftFoot"],
      ["rightFoot"],
    ],
  );

  const [left, right] = HumanSegmentEntry.supports(previous, 3);
  TestValidator.predicate(
    "entry retains the material frame and the optional contact metadata",
    left !== undefined &&
      left.support.kind === "prop" &&
      left.support.subject === "horse" &&
      left.support.point === "leftStirrup" &&
      left.region === "soleLeft" &&
      left.socket === "ball" &&
      left.load !== undefined &&
      nclose(left.load, 0, 0) &&
      right !== undefined &&
      right.region === undefined &&
      right.load === undefined &&
      right.socket !== undefined &&
      right.socket !== "heel" &&
      right.socket !== "ball" &&
      right.socket !== "toe" &&
      right.socket.type === undefined &&
      vclose(right.socket, { x: 0, y: -1 / 16, z: 1 / 8 }, 0),
  );
}
