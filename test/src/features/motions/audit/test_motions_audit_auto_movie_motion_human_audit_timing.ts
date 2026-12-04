import type { IAutoMovieMotionHumanAuditTiming } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { readHumanAuditTimingFaults } from "../../../../../packages/motions/src/internal/motion-audit-timing/readHumanAuditTimingFaults";
import { readHumanAuditEventTime } from "../../../../../packages/motions/src/internal/motion-audit-timing/readHumanAuditEventTime";
import { readHumanAuditEventOrderFaults } from "../../../../../packages/motions/src/internal/motion-audit-timing/readHumanAuditEventOrderFaults";
import { measureHumanAuditEventSeparation } from "../../../../../packages/motions/src/internal/motion-audit-timing/measureHumanAuditEventSeparation";

/**
 * `readHumanAuditTimingFaults` reads what placed actions declare about
 * their own time: `faults` lists each incoherent declaration, `instant` is a
 * named event's film second, `order` the events out of a stated order, and
 * `shared` how far apart two actions put an instant they share.
 *
 * Scenarios, a 2 s wave starting at 1 s with `ready` at a quarter and `relax`
 * at three quarters, and a 1 s nod from 3 s with `ready` at a half:
 *
 * 1. The two cohere: no fault.
 * 2. A nod entered at 2.5 s, before the wave ends at 3 s, with an event at local second
 *    1.5, two events named `ready`, a grip window ending before it starts, and
 *    a contact naming none of its events alongside a feigned contact, lists
 *    each fault.
 * 3. The wave's `ready` falls at 1.5 s; its order `relax`, `ready` puts `ready`
 *    before `relax`, and a missing `stroke` is named; its `ready` and the nod's
 *    are 2 s apart; an undeclared event is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names coherent and malformed timing, event film seconds, order and absence diagnostics, and two actions' event separation.
 * @evidence contracts/development/testing.md#behavioral-verification Calls AuditTiming faults, instant, order and shared on authored schedules with duplicate events, incompatible contact fields, and reversed window bounds.
 * @evidence contracts/development/testing.md#independent-expectations The wave starts at 1 s and reaches a quarter of its 2 s duration at 1.5 s. The nod reaches its half-share at 3.5 s, so their ready events differ by 2 s. The invalid fixture determines each listed fault.
 */
export function test_motions_audit_auto_movie_motion_human_audit_timing(): void {
  const wave: IAutoMovieMotionHumanAuditTiming.ISpan = {
    name: "wave",
    offset: 1,
    entryTime: 1,
    end: 3,
    plan: {
      end: 2,
      events: [
        { name: "ready", time: 0.5 },
        { name: "relax", time: 1.5 },
      ],
      contacts: [],
    },
  };
  const nod: IAutoMovieMotionHumanAuditTiming.ISpan = {
    name: "nod",
    offset: 3,
    entryTime: 3,
    end: 4,
    plan: {
      end: 1,
      events: [{ name: "ready", time: 0.5 }],
      contacts: [],
    },
  };
  TestValidator.equals(
    "coherent",
    readHumanAuditTimingFaults([wave, nod]),
    [],
  );
  const early: IAutoMovieMotionHumanAuditTiming.ISpan = {
    name: "nod",
    offset: 2.5,
    entryTime: 2.5,
    end: 3.5,
    plan: {
      end: 1,
      events: [
        { name: "ready", time: 0.5 },
        { name: "ready", time: 0.6 },
        { name: "late", time: 1.5 },
      ],
      contacts: [
        {
          part: "rightHand",
          kind: "grip",
          start: 0.6,
          end: 0.4,
          support: { kind: "ground" },
        },
      ],
      contact: "impact",
      feigned: 0.5,
    },
  };
  TestValidator.equals(
    "faults",
    readHumanAuditTimingFaults([wave, early]),
    [
      "1 nod: entered at 2.5 before wave ends",
      "1 nod: event ready twice",
      "1 nod: event late at 1.5 s",
      "1 nod: grip of rightHand from 0.6 to 0.4",
      "1 nod: contact impact is none of its events",
      "1 nod: both a contact and a feigned contact",
    ],
  );
  TestValidator.equals(
    "the instants",
    [
      readHumanAuditEventTime(wave, "ready"),
      readHumanAuditEventOrderFaults(wave, ["relax", "ready", "stroke"]),
      measureHumanAuditEventSeparation(wave, "ready", nod, "ready"),
    ],
    [
      1.5,
      ["wave: ready at 0.5 s before relax at 1.5", "wave: no event stroke"],
      2,
    ],
  );
  TestValidator.error("an undeclared event", (): void => {
    readHumanAuditEventTime(nod, "relax");
  });
}
