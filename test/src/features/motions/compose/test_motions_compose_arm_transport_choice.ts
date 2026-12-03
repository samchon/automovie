import assert from "node:assert/strict";

import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

import { prepareHumanArmTransportChoice } from "../../../../../packages/motions/src/compose/internal/prepareHumanArmTransportChoice";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";

/**
 * A three-span arm choice prepares its displayed handover once per span of
 * the chosen candidate and retains the completed preferred prefix for fallback.
 *
 * Scenarios:
 *
 * 1. The preferred choice admits all three spans in order.
 * 2. A rejected first span lets the next discrete choice reach the table.
 * 3. Exhausting the candidates resumes the preferred choice at its first
 *    refused span and surfaces a final refusal there if the solve fails.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the span handover, ordered candidate admission and preferred fallback it verifies.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the private transport choice owner with a direct three-span candidate binder and typed refusals.
 * @evidence contracts/development/testing.md#independent-expectations The synthetic span adds its declared one-based index to the previous wrist position. Explicit attempt logs count each fit, and the final refusal must come from the unscreened preferred solve.
 */
export function test_motions_compose_arm_transport_choice(): void {
  const spans: number = 3;
  const family: IAutoMovieHumanLimbGoal.IReadFamily = {
    key: "retained",
    owner: {},
    axes: [{ values: [0, 1], unit: "turn" }],
    at: ([turn]): IAutoMovieHumanLimbGoal => ({
      point: { x: turn!, y: 0, z: 0 },
      bend: { x: 0, y: 1, z: 0 },
    }),
  };
  const trace: string[] = [];
  const screen: AutoMovieMotionHumanRefusal = refusal("screen");
  const solve: AutoMovieMotionHumanRefusal = refusal("solve");

  const preferred: ISpan = prepare(() => {});
  assert.equal(preferred.wrist, 6);
  assert.deepEqual(trace, ["bind 0", "0.0 trial", "0.1 trial", "0.2 trial"]);

  trace.length = 0;
  const alternative: ISpan = prepare((turn, span, trial) => {
    if (turn === 0 && span === 0 && trial) throw screen;
  });
  assert.equal(alternative.wrist, 7);
  assert.deepEqual(trace, [
    "bind 0", "0.0 trial",
    "bind 1", "1.0 trial", "1.1 trial", "1.2 trial",
  ]);

  trace.length = 0;
  const fallback: ISpan = prepare(rejectCandidates);
  assert.equal(fallback.wrist, preferred.wrist);
  assert.deepEqual(trace, [
    "bind 0", "0.0 trial", "0.1 trial",
    "bind 1", "1.0 trial",
    "0.1 final", "0.2 final",
  ]);

  trace.length = 0;
  assert.throws(
    () => prepare((turn, span, trial) => {
      rejectCandidates(turn, span, trial);
      if (!trial) throw solve;
    }),
    (error: unknown): boolean => error === solve,
  );
  assert.deepEqual(trace, [
    "bind 0", "0.0 trial", "0.1 trial",
    "bind 1", "1.0 trial",
    "0.1 final",
  ]);

  function rejectCandidates(turn: number, span: number, trial: boolean): void {
    if (trial && span === (turn === 0 ? 1 : 0)) throw screen;
  }

  function prepare(admit: (turn: number, span: number, trial: boolean) => void): ISpan {
    return prepareHumanArmTransportChoice<ISpan>([family], spans, (values) => {
      const turn: number = values[0]![0]!;
      trace.push(`bind ${turn}`);
      return (span, previous, trial): ISpan => {
        trace.push(`${turn}.${span} ${trial ? "trial" : "final"}`);
        admit(turn, span, trial);
        return { wrist: (previous?.wrist ?? turn) + span + 1 };
      };
    });
  }
}

/* The displayed wrist handed to the next synthetic span. */
interface ISpan {
  wrist: number;
}

function refusal(axis: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis,
    value: "table",
    reason: "the wrist cannot reach the table",
    fix: "move the table closer",
  });
}
