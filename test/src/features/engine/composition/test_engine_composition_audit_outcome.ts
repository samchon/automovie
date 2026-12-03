import { AutoMovieEngineCompositionOutcome } from "@automovie/engine";
import type { IAutoMovieAuditOutcome } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * `auditOutcome` reports every required contact that was not measured or
 * carried too little impulse, and every forbidden contact that was, without
 * rewriting either list.
 *
 * Expectation: `a.hand` on `b.head` within [0.3, 0.5] s, at least 1 N s.
 *
 * Scenarios:
 *
 * 1. A contact named the other way round (`b.head` on `a.hand`) at 0.5 s, the
 *    window's closed end, carrying 2 N s satisfies it: no finding.
 * 2. The same contact at 0.6 s is outside the window: "no measured contact".
 * 3. Two contacts of 0.25 and 0.5 N s: the strongest, 0.5 N s, is below 1 N s.
 * 4. An expectation naming no regions matches any region, and with no minimum a 0
 *    N s touch satisfies it.
 * 5. The expectation as forbidden reports the matching contact, while a contact on
 *    another region (`a.foot`) does not match it.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names reversed contacts, the closed time window, the minimum impulse, wildcard regions and forbidden matches.
 * @evidence contracts/development/testing.md#behavioral-verification Passes authored outcome expectations and measured contact records to CompositionOutcome.audit and compares its findings, including their details.
 * @evidence contracts/development/testing.md#independent-expectations The 0.5 s endpoint belongs to the window and 0.6 s does not. The greater weak impulse is 0.5 N s, below 1 N s. The wildcard admits a foot contact with zero impulse, while only the matching hand pair produces a forbidden finding.
 */
export function test_engine_composition_audit_outcome(): void {
  const expectation: IAutoMovieAuditOutcome.IExpectation = {
    a: { subject: "a", region: "hand" },
    b: { subject: "b", region: "head" },
    window: { start: 0.3, end: 0.5 },
    minimumImpulse: 1,
  };
  const required: IAutoMovieAuditOutcome.IOutcome = {
    id: "lands",
    required: [expectation],
  };
  function contact(
    seconds: number,
    impulse: number,
    region: string = "hand",
  ): IAutoMovieAuditOutcome.IContact {
    return {
      a: { subject: "b", region: "head" },
      b: { subject: "a", region },
      time: seconds,
      impulse,
    };
  }
  const name: string = "a.hand - b.head in [0.3, 0.5] s";

  TestValidator.equals(
    "a reversed contact at the window's end satisfies it",
    AutoMovieEngineCompositionOutcome.audit(required, [contact(0.5, 2)]),
    [],
  );
  TestValidator.equals(
    "a contact after the window is missing",
    AutoMovieEngineCompositionOutcome.audit(required, [contact(0.6, 2)]),
    [`lands: no measured contact ${name}`],
  );
  TestValidator.equals(
    "the strongest of two weak contacts is reported",
    AutoMovieEngineCompositionOutcome.audit(required, [
      contact(0.3, 0.25),
      contact(0.4, 0.5),
    ]),
    [`lands: contact ${name} carries 0.5 N s, below 1`],
  );
  TestValidator.equals(
    "an expectation naming no regions and no minimum takes any touch",
    AutoMovieEngineCompositionOutcome.audit(
      {
        id: "meets",
        required: [
          {
            a: { subject: "a" },
            b: { subject: "b" },
            window: { start: 0, end: 1 },
          },
        ],
      },
      [contact(0.5, 0, "foot")],
    ),
    [],
  );
  const forbidden: IAutoMovieAuditOutcome.IOutcome = {
    id: "misses",
    required: [],
    forbidden: [expectation],
  };
  TestValidator.equals(
    "a forbidden contact is reported and another region is not",
    [
      AutoMovieEngineCompositionOutcome.audit(forbidden, [contact(0.4, 2)]),
      AutoMovieEngineCompositionOutcome.audit(forbidden, [
        contact(0.4, 2, "foot"),
      ]),
    ],
    [[`misses: forbidden contact ${name}`], []],
  );
}
