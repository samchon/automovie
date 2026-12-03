import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { humanBaseUnder } from "../../../../../packages/motions/src/compose/internal/humanBaseUnder";
import { prepareReadHumanSupports } from "../../../../../packages/motions/src/perform/internal/prepareReadHumanSupports";
import { nclose } from "../../internal/nclose";
import { preparedMotion } from "../../internal/prepared/preparedMotion";

/**
 * The base used by an upper-body act keeps the support at its entry cut.
 *
 * Scenarios:
 *
 * 1. Enter before the preceding seat bears and keep only the grounded foot.
 * 2. Enter on the seat's first bearing instant and keep it in the same frame
 *    throughout the next act, including an out-of-order posture read.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Distinguishes entry before a preceding seat bears and entry exactly at the seat contact, including reverse-time reads.
 * @evidence contracts/development/testing.md#behavioral-verification Builds the held upper-body base at two entry instants of a synthetic preceding action, then reads active contacts and queries the clamped posture.
 * @evidence contracts/development/testing.md#independent-expectations Before the seat starts, only the fixture's left foot bears. At its first bearing instant the prop stool's disc becomes support for the whole one-second hold, and all reads return the supplied posture.
 */
export function test_motions_compose_seat_entry_base(): void {
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0.45, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  };
  const supports = prepareReadHumanSupports({
    offset: 2,
    motion: {
      ...preparedMotion.of([]),
      end: 4,
      contacts: [
        {
          part: "leftFoot",
          kind: "plant",
          support: { kind: "ground" },
          start: 0,
          end: 1,
        },
        {
          part: "seat",
          kind: "seat",
          support: { kind: "prop", subject: "stool", point: "disc" },
          start: 0.75,
          end: 1,
        },
      ],
    },
  });
  function enter(seconds: number): IAutoMovieMotionHumanActionPlan {
    return humanBaseUnder(
      {
        entry: {
          posture,
          supports: supports(seconds),
        },
      },
      2,
    );
  }
  const before: IAutoMovieMotionHumanActionPlan = enter(4.5);
  const bearing: IAutoMovieMotionHumanActionPlan = enter(5);
  TestValidator.predicate(
    "only the foot bears before the seat's contact",
    before.contacts.length === 1 && before.contacts[0]?.part === "leftFoot",
  );
  const contact:
    | IAutoMovieMotionHumanActionPlan["contacts"][number]
    | undefined = bearing.contacts.find(
      (window): boolean => window.part === "seat",
    );
  TestValidator.predicate(
    "the seat bears in its own material frame for the entire held base",
    contact?.kind === "seat" &&
      contact.support.kind === "prop" &&
      contact.support.subject === "stool" &&
      contact.support.point === "disc" &&
      nclose(contact.start, 0, 1e-9) &&
      nclose(contact.end, 1, 1e-9) &&
      [2, 0, 1, 2].every(
        (seconds): boolean => bearing.posture(seconds) === posture,
      ),
  );
}
