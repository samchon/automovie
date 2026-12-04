import type { IAutoMovieMotionHumanAuditMotion } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { prepareHumanAuditFloors } from "../../../../../packages/motions/src/internal/floor-contact-audit/prepareHumanAuditFloors";
import { prepareHumanAuditFootFloor } from "../../../../../packages/motions/src/internal/floor-contact-audit/prepareHumanAuditFootFloor";
import { readHumanAuditContactWindows } from "../../../../../packages/motions/src/internal/floor-contact-audit/readHumanAuditContactWindows";
import type { HumanAuditFloor } from "../../../../../packages/motions/src/internal/floor-contact-audit/HumanAuditFloor";

/**
 * `prepareHumanAuditFootFloor` reads the floor under one foot of a
 * person on two levels: the lower of the person's floor and the ground the
 * foot's own bearing window declares, and, between its windows, the lower of
 * the grounds it left and lands on; never above the person's floor.
 *
 * Scenarios, one 3 s action: the right foot bears on a 0.3 m tread throughout;
 * the left bears on the 0 m floor to 1 s, then on the 0.3 m tread from 2 s:
 *
 * 1. At 0.5 s the person's floor is the lower, 0, and so is each foot's.
 * 2. At 1.5 s the left foot swings from the floor to the tread: its floor is the
 *    floor it left, 0, below the person's 0.3; the right foot's is the tread.
 * 3. At 2.5 s both bear on the tread: 0.3 for each.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names foot floors before the rise, during swing between levels and while both feet bear on the tread.
 * @evidence contracts/development/testing.md#behavioral-verification Builds foot and body floor readers from one typed support action and queries them at three film seconds.
 * @evidence contracts/development/testing.md#independent-expectations The authored left foot leaves height 0 and returns at 0.3 m. At the swing midpoint its floor remains the lower endpoint, while the right foot and body read 0.3 m. Both limbs then read 0.3 m.
 */
export function test_motions_audit_auto_movie_motion_human_audit_motion_feet(): void {
  const motion: IAutoMovieMotionHumanAuditMotion = {
    end: 3,
    bones: () => () => [],
    segments: () => [
      {
        name: "step",
        offset: 0,
        entryTime: 0,
        end: 3,
        plan: {
          end: 3,
          contacts: [
            {
              part: "rightFoot",
              kind: "plant",
              start: 0,
              end: 1,
              support: { kind: "ground", height: 0.3 },
            },
            {
              part: "leftFoot",
              kind: "plant",
              start: 0,
              end: 1 / 3,
              support: { kind: "ground" },
            },
            {
              part: "leftFoot",
              kind: "plant",
              start: 2 / 3,
              end: 1,
              support: { kind: "ground", height: 0.3 },
            },
          ],
        },
      },
    ],
  };
  const windows = readHumanAuditContactWindows(motion, "a");
  const floor = prepareHumanAuditFloors(
    motion,
    "a",
    windows,
  );
  const left = prepareHumanAuditFootFloor(
    motion,
    "left",
    windows,
  );
  const right = prepareHumanAuditFootFloor(
    motion,
    "right",
    windows,
  );
  TestValidator.equals(
    "each foot's floor",
    [0.5, 1.5, 2.5].map((t: number): (HumanAuditFloor | null)[] => {
      const height = floor(t);
      return [height, left(t, height), right(t, height)];
    }),
    [
      [0, 0, 0],
      [0.3, 0, 0.3],
      [0.3, 0.3, 0.3],
    ],
  );
}
