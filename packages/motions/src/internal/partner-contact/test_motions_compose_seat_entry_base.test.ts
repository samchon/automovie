import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { assert } from "../../../../../test/src/support/unit";

import { humanBaseUnder } from "./humanBaseUnder";
import { prepareReadHumanSupports } from "../human-contact-windows/prepareReadHumanSupports";
import { nclose } from "../../../../../test/src/features/internal/nclose";
import { preparedMotion } from "../../../../../test/src/features/internal/prepared/preparedMotion";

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
  assert.ok(
    before.contacts.length === 1 && before.contacts[0]?.part === "leftFoot",
    "only the foot bears before the seat's contact",
  );
  const contact:
    | IAutoMovieMotionHumanActionPlan["contacts"][number]
    | undefined = bearing.contacts.find(
      (window): boolean => window.part === "seat",
    );
  assert.ok(
    contact?.kind === "seat" &&
    contact.support.kind === "prop" &&
    contact.support.subject === "stool" &&
    contact.support.point === "disc" &&
    nclose(contact.start, 0, 1e-9) &&
    nclose(contact.end, 1, 1e-9) &&
    [2, 0, 1, 2].every((seconds): boolean => bearing.posture(seconds) === posture),
    "the seat bears in its own material frame for the entire held base",
  );
}
