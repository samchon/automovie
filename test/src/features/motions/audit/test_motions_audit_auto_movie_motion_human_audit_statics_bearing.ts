import type { IAutoMovieMotionHumanAuditMotion } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanAuditStatics } from "../../../../../packages/motions/src/audit/internal/AutoMovieMotionHumanAuditStatics";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";

/**
 * Prepared bearing windows follow the displayed contact clock.
 *
 * Scenarios:
 *
 * 1. A seat ending at 1 s bears at 0.75 s and releases at 1 s.
 * 2. The planted foot and loaded grip bear at both instants. An unloaded grip
 *    and a future plant bear at neither.
 * 3. An empty window list has no bearing contacts.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names an ongoing plant, a seat at its closed end, loaded and unloaded grips and a future plant.
 * @evidence contracts/development/testing.md#behavioral-verification Calls AuditStatics.bearing at second 1 on prepared windows and an empty list, then compares their retained action names.
 * @evidence contracts/development/testing.md#independent-expectations The stand and seat contain second 1, including the seat's endpoint. Only the loaded grip joins them, and the plant from 1.5 s has not begun, producing the listed stand, sit and hang sequence.
 */
export async function test_motions_audit_auto_movie_motion_human_audit_statics_bearing(): Promise<void> {
  const windows: IAutoMovieMotionHumanAuditMotion.IWindow[] = [
    {
      action: "stand",
      contact: {
        part: "leftFoot",
        kind: "plant",
        start: 0,
        end: 1,
        support: { kind: "ground" },
      },
      start: 0,
      end: 2,
    },
    {
      action: "sit",
      contact: {
        part: "seat",
        kind: "seat",
        start: 0,
        end: 1,
        support: { kind: "prop", subject: "chair" },
      },
      start: 0.5,
      end: 1,
    },
    {
      action: "hold",
      contact: {
        part: "rightHand",
        kind: "grip",
        start: 0,
        end: 1,
        support: { kind: "prop", subject: "rail" },
      },
      start: 0,
      end: 2,
    },
    {
      action: "hang",
      contact: {
        part: "leftHand",
        kind: "grip",
        start: 0,
        end: 1,
        load: 0.3,
        support: { kind: "prop", subject: "bar" },
      },
      start: 0,
      end: 2,
    },
    {
      action: "step",
      contact: {
        part: "rightFoot",
        kind: "plant",
        start: 0,
        end: 1,
        support: { kind: "ground" },
      },
      start: 1.5,
      end: 2,
    },
  ];
  const body = await humanFixtureBody("m-average");
  const motion: IAutoMovieMotionHumanAuditMotion = {
    end: 2,
    bones: () => () => [],
    segments: () => [],
  };
  const bearing = AutoMovieMotionHumanAuditStatics.prepareBearing(
    body,
    motion,
    windows,
  );
  TestValidator.equals(
    "the seat hands off at its end while the loaded grip continues",
    [0.75, 1].map((t) => bearing(t).map(({ window }) => window.action)),
    [
      ["stand", "sit", "hang"],
      ["stand", "hang"],
    ],
  );
  TestValidator.equals(
    "none",
    AutoMovieMotionHumanAuditStatics.prepareBearing(body, motion, [])(1),
    [],
  );
}
