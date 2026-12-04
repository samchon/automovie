import type {
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { prepareHumanAuditFloors } from "../../../../../packages/motions/src/internal/floor-contact-audit/prepareHumanAuditFloors";
import { readHumanAuditContactWindows } from "../../../../../packages/motions/src/internal/floor-contact-audit/readHumanAuditContactWindows";

/**
 * `prepareHumanAuditFloors` reads the floor under a person from
 * the supports their bearing windows declare: the lowest ground bearing at an
 * instant; none while only a prop bears them; between contacts the ground the
 * last one ended on; the world plane before any; and a raised rest a socket
 * bears on gives no floor plane. Water takes the floor away where no ground
 * contact declares one.
 *
 * Scenarios, one 4 s action holding the person to the film's end:
 *
 * 1. At 0.1 s, before the first plant (the raised rest at 0.5 m a ball bears on
 *    does not count), the floor is the world plane, 0.
 * 2. At 0.4 s the left foot bears on a 0.3 m bank: 0.3.
 * 3. At 0.75 s the right foot bears on 0.1 m as well: the lower, 0.1.
 * 4. At 1.5 s, between contacts, the floor is the bank the first plant ended on,
 *    0.3, the earlier of the two that ended together.
 * 5. At 2.5 s a prop seat bears the person and at 3.5 s it was the last contact:
 *    no floor.
 * 6. Without any contact, in water there is no floor, out of it the world plane.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names pre-contact ground, active support minima, a tie on previous contacts, prop support and water without declared plants.
 * @evidence contracts/development/testing.md#behavioral-verification Calls AuditMotion.floors on authored support windows and on water and dry motions without contacts, reading values at fixed film seconds.
 * @evidence contracts/development/testing.md#independent-expectations The world plane starts at 0, active bank and tread at 0.3 and 0.1 m select the lower, and after both end the earlier declared bank is retained. A current or previous prop seat supplies no ground plane.
 */
export function test_motions_audit_auto_movie_motion_human_audit_motion_floors(): void {
  const contacts: IAutoMovieMotionHumanContactWindow[] = [
    {
      part: "leftFoot",
      kind: "plant",
      start: 0.0625,
      end: 0.25,
      support: { kind: "ground", height: 0.3 },
    },
    {
      part: "rightFoot",
      kind: "plant",
      start: 0.125,
      end: 0.25,
      support: { kind: "ground", height: 0.1 },
    },
    {
      part: "rightFoot",
      kind: "plant",
      start: 0,
      end: 0.25,
      socket: "ball",
      support: { kind: "ground", height: 0.5 },
    },
    {
      part: "seat",
      kind: "seat",
      start: 0.5,
      end: 0.75,
      support: { kind: "prop", subject: "stool" },
    },
  ];
  const motion: IAutoMovieMotionHumanAuditMotion = {
    end: 4,
    bones: () => () => [],
    segments: () => [
      {
        name: "climb",
        offset: 0,
        entryTime: 0,
        end: 4,
        plan: { end: 4, contacts },
      },
    ],
  };
  const floor: ReturnType<typeof prepareHumanAuditFloors> =
    prepareHumanAuditFloors(
      motion,
      "a",
      readHumanAuditContactWindows(motion, "a"),
    );
  TestValidator.equals(
    "the floor over the film",
    [0.1, 0.4, 0.75, 1.5, 2.5, 3.5].map(floor),
    [0, 0.3, 0.1, 0.3, null, null],
  );
  function bare(water: boolean): IAutoMovieMotionHumanAuditMotion {
    return {
      end: 1,
      bones: () => () => [],
      segments: () => [],
      water: () => () => water,
    };
  }
  TestValidator.equals(
    "water without a ground contact",
    [
      prepareHumanAuditFloors(bare(true), "a", [])(0.5),
      prepareHumanAuditFloors(bare(false), "a", [])(0.5),
    ],
    [null, 0],
  );
}
