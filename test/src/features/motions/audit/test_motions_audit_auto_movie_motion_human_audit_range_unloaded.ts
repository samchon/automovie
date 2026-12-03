import { AutoMovieEngineAnkleDorsiflexion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanAuditRange,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanAuditRange } from "../../../../../packages/motions/src/audit/internal/AutoMovieMotionHumanAuditRange";
import { nclose } from "../../internal/nclose";

/**
 * `AutoMovieMotionHumanAuditRange.unloaded` reads a foot that bears no weight
 * against the unloaded ankle's dorsiflexion limit, 20 degrees (AAOS norms,
 * `AutoMovieEngineAnkleDorsiflexion.unloaded`); a foot a plant, pivot or
 * bearing window holds is not read, and an instant both feet are held reads no
 * pose.
 *
 * Scenarios, 1 s read at 4 Hz, both ankles dorsiflexed 30 degrees, the right
 * foot planted throughout and the left to 0.5 s:
 *
 * 1. From 0.5 s the left foot bears nothing and overshoots by 30 - 20 = 10
 *    degrees, first at 0.5 s: three of the five instants (0.6).
 * 2. The instants both feet are planted resolve no pose.
 * 3. Planted throughout, neither foot is read, whether the left foot is planted on
 *    the ground or on a prop that bears it (a stirrup).
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the first unloaded-left reading, the omitted covered poses and grounded and stirrup plants.
 * @evidence contracts/development/testing.md#behavioral-verification Calls AuditRange.unloaded with a counted posture reader and typed support windows, checking overshoot, first instant, share and exact posture-read seconds.
 * @evidence contracts/development/testing.md#independent-expectations At four Hz the left plant includes 0.5 s and leaves only 0.75 and 1 s, two fifths of the grid. Thirty degrees exceeds the unloaded ceiling by ten, and the same angles produce no reading when both feet bear.
 */
export function test_motions_audit_auto_movie_motion_human_audit_range_unloaded(): void {
  const read: number[] = [];
  const posed: IAutoMovieMotionHumanAuditRange.IPosed = {
    end: 1,
    pose: () => (t: number) => {
      read.push(t);
      return {
        skeleton: "humanoid",
        root: null,
        joints: (["leftFoot", "rightFoot"] as const).map((bone) => ({
          bone,
          flexion: FLEXION,
          abduction: 0,
          twist: null,
        })),
      };
    },
  };
  function planted(
    left: number,
    support: IAutoMovieMotionHumanContactWindow.ISupport = { kind: "ground" },
  ): IAutoMovieMotionHumanAuditMotion {
    return {
      end: 1,
      bones: () => () => [],
      segments: () => [
        {
          name: "stand",
          offset: 0,
          entryTime: 0,
          end: 1,
          plan: {
            end: 1,
            contacts: [
              {
                part: "leftFoot",
                kind: "plant",
                start: 0,
                end: left,
                support,
              },
              {
                part: "rightFoot",
                kind: "plant",
                start: 0,
                end: 1,
                support: { kind: "ground" },
              },
            ],
          },
        },
      ],
    };
  }
  const lifted: IAutoMovieMotionHumanAuditRange.IResult =
    AutoMovieMotionHumanAuditRange.unloaded(planted(0.5), posed, "a", 4);
  TestValidator.predicate(
    "a lifted foot",
    nclose(
      lifted.overshoot.value,
      FLEXION - AutoMovieEngineAnkleDorsiflexion.unloaded,
      ROUNDING,
    ) &&
      lifted.overshoot.time === 0.5 &&
      lifted.overshoot.where === "leftFoot flexion unloaded" &&
      nclose(lifted.share, 0.6, ROUNDING),
  );
  TestValidator.equals("only the lifted instants read", read, [0.5, 0.75, 1]);
  TestValidator.equals(
    "both planted",
    AutoMovieMotionHumanAuditRange.unloaded(planted(1), posed, "a", 4),
    { overshoot: { value: 0, time: 0, where: "none" }, share: 0 },
  );
  TestValidator.equals(
    "planted on a prop",
    AutoMovieMotionHumanAuditRange.unloaded(
      planted(1, { kind: "prop", subject: "stirrup" }),
      posed,
      "a",
      4,
    ),
    { overshoot: { value: 0, time: 0, where: "none" }, share: 0 },
  );
}

/** Rounding of a subtraction, degrees. */
const ROUNDING: number = 1e-9;

/**
 * Both ankles' dorsiflexion, degrees: within the loaded limit, past the
 * unloaded.
 */
const FLEXION: number = 30;
