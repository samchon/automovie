import type {
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import type { IHumanAuditSolverContact } from "../../../../../packages/motions/src/internal/motion-audit-timing/IHumanAuditSolverContact";
import { prepareSplitSolvedHumanAuditSpan } from "../../../../../packages/motions/src/internal/motion-audit-timing/prepareSplitSolvedHumanAuditSpan";

/**
 * `splitSolvedHumanAuditSpan` reads one action around the span a solved window
 * owns: before and after as declared, inside with the owned parts' windows
 * removed and the solver's overlapping contacts added as bearing windows at
 * shares of the action, `(seconds - start) / duration` clamped to [0, 1]; a
 * root the solver owns takes no balance judgement inside.
 *
 * Scenarios, a 4 s action from 0 s planting both feet, the solver owning the
 * left leg from 1 to 3 s and touching the floor with the left foot from 2 to 5
 * s:
 *
 * 1. Three pieces: 0 to 1 s and 3 to 4 s as declared; inside, 1 to 3 s, the left
 *    plant removed, the right kept and the left foot bearing on the floor over
 *    shares 0.5 to 0.75 (2 to 3 s, the contact clipped to the span).
 * 2. With the root owned, the inside piece is not physical.
 * 3. An action from 5 to 6 s, outside the span, is read as it is.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the three action pieces, a replaced owned foot plant, a retained plant, the root-ownership judgment and an unaffected action.
 * @evidence contracts/development/testing.md#behavioral-verification Calls splitSolvedHumanAuditSpan with authored contacts and solver ownership, checking the whole output timeline and each contact record.
 * @evidence contracts/development/testing.md#independent-expectations Intersecting solved contact 2 to 5 s with ownership 1 to 3 s yields 2 to 3 s. Dividing by the four-second action maps to shares 0.5 through 0.75. The left fit replaces its plant and the right plant remains.
 */
export function test_motions_audit_split_solved_human_audit_span(): void {
  function plant(
    part: "leftFoot" | "rightFoot",
  ): IAutoMovieMotionHumanContactWindow {
    return {
      part,
      kind: "plant",
      start: 0,
      end: 1,
      support: { kind: "ground" },
    };
  }
  const span: IAutoMovieMotionHumanAuditMotion.ISpan = {
    name: "stand",
    offset: 0,
    entryTime: 0,
    end: 4,
    plan: { end: 4, contacts: [plant("leftFoot"), plant("rightFoot")] },
  };
  const solved: IHumanAuditSolverContact[] = [
    { part: "leftFoot", support: { kind: "ground" }, start: 2, end: 5 },
  ];
  function owns(window: IAutoMovieMotionHumanContactWindow): boolean {
    return window.part === "leftFoot";
  }
  const pieces: IAutoMovieMotionHumanAuditMotion.ISpan[] =
    prepareSplitSolvedHumanAuditSpan(
      { start: 1, end: 3, root: false },
      solved,
      owns,
    )(span);
  TestValidator.equals(
    "three pieces",
    pieces.map((piece: IAutoMovieMotionHumanAuditMotion.ISpan) => [
      piece.entryTime,
      piece.end,
      piece.physical,
      piece.plan.contacts,
    ]),
    [
      [0, 1, undefined, span.plan.contacts],
      [
        1,
        3,
        undefined,
        [
          plant("rightFoot"),
          {
            part: "leftFoot",
            kind: "bear",
            start: 0.5,
            end: 0.75,
            support: { kind: "ground" },
          },
        ],
      ],
      [3, 4, undefined, span.plan.contacts],
    ],
  );
  TestValidator.equals(
    "the root owned",
    prepareSplitSolvedHumanAuditSpan(
      { start: 1, end: 3, root: true },
      solved,
      owns,
    )(span)[1]!.physical,
    false,
  );
  const later: IAutoMovieMotionHumanAuditMotion.ISpan = {
    ...span,
    offset: 5,
    entryTime: 5,
    end: 6,
  };
  TestValidator.equals(
    "outside",
    prepareSplitSolvedHumanAuditSpan(
      { start: 1, end: 3, root: true },
      solved,
      owns,
    )(later),
    [later],
  );
}
