import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieCompilerUndecided } from "@automovie/interface";

import type { CollisionFreeCandidateOutcome } from "./CollisionFreeCandidateOutcome";
import { collisionFreeStepSize } from "./collisionFreeStepSize";

const CLEAR: CollisionFreeCandidateOutcome = { status: "clear" };

function hit(toi: number): CollisionFreeCandidateOutcome {
  return { status: "hit", toi };
}

function unresolved(reason: string): CollisionFreeCandidateOutcome & { readonly verdict: IAutoMovieCompilerUndecided } {
  return { status: "undecided", verdict: { type: "undecided", representation: "proxy", reason } };
}

/** Answer with fixed outcomes, whatever time is asked for, and keep who was asked. */
function limit(outcomes: readonly CollisionFreeCandidateOutcome[], cap?: number) {
  const asked: number[] = [];
  const result = collisionFreeStepSize(outcomes.length, (index) => {
    asked.push(index);
    return outcomes[index]!;
  }, cap);
  return { result, asked };
}

test("each candidate is asked only up to the earliest impact so far", (): void => {
  const asked: number[] = [];
  const impacts: readonly (number | null)[] = [0.7, 0.35, 0.6, 0.2, null];
  const result = collisionFreeStepSize(impacts.length, (index, most) => {
    asked.push(most);
    const toi: number | null = impacts[index]!;
    return toi !== null && toi <= most ? { status: "hit", toi } : { status: "clear" };
  });
  assert.equal(result.status, "hit");
  assert.equal(result.alphaMax, 0.2);
  assert.equal(result.hitIndex, 3);
  assert.deepEqual(asked, [1, 0.7, 0.35, 0.35, 0.2]);
});

test("an impact behind the asked time leaves the step free, and one exactly at its end limits it", (): void => {
  assert.deepEqual(limit([hit(0.75)], 0.5).result, { alphaMax: 0.5, status: "clear" });
  assert.deepEqual(limit([hit(0.25), hit(0.75)]).result, { alphaMax: 0.25, status: "hit", hitIndex: 0 });
  assert.deepEqual(limit([CLEAR, hit(0.5)], 0.5).result, { alphaMax: 0.5, status: "hit", hitIndex: 1 });
});

test("the first of equal impacts is named, inside the step and at its end", (): void => {
  assert.deepEqual(limit([hit(0.5), hit(0.5)]).result, { alphaMax: 0.5, status: "hit", hitIndex: 0 });
  assert.deepEqual(limit([hit(1), hit(1)]).result, { alphaMax: 1, status: "hit", hitIndex: 0 });
});

test("nothing is asked behind an impact at the begin, without a step or without a candidate", (): void => {
  for (const toi of [0, -0.25]) {
    const { result, asked } = limit([hit(0.75), hit(toi), hit(0.5)]);
    assert.deepEqual(result, { alphaMax: 0, status: "hit", hitIndex: 1 });
    assert.deepEqual(asked, [0, 1]);
  }
  assert.deepEqual(limit([hit(0.5)], 0), { result: { alphaMax: 0, status: "clear" }, asked: [] });
  assert.deepEqual(limit([]), { result: { alphaMax: 1, status: "clear" }, asked: [] });
});

test("an unresolved candidate permits no step and keeps its first witness and the known impact", (): void => {
  const first = unresolved("first");
  const { result, asked } = limit([first, hit(0.25), unresolved("second")]);
  assert.deepEqual(result, { alphaMax: 0, status: "undecided", hitIndex: 1, undecided: first.verdict });
  assert.deepEqual(asked, [0, 1, 2]);
  assert.deepEqual(limit([CLEAR, first]).result, { alphaMax: 0, status: "undecided", undecided: first.verdict });
  // A touch at the begin is known whatever the others would answer.
  assert.deepEqual(limit([first, hit(0)]).result, { alphaMax: 0, status: "hit", hitIndex: 1 });
});

test("an edited list and the list restored after it get the answer of a fresh call", (): void => {
  const outcomes: CollisionFreeCandidateOutcome[] = [hit(0.5), hit(0.25)];
  const evaluate = (index: number): CollisionFreeCandidateOutcome => outcomes[index]!;
  const before = collisionFreeStepSize(2, evaluate);
  assert.deepEqual(before, { alphaMax: 0.25, status: "hit", hitIndex: 1 });
  outcomes[1] = CLEAR;
  assert.deepEqual(collisionFreeStepSize(2, evaluate), { alphaMax: 0.5, status: "hit", hitIndex: 0 });
  outcomes[1] = hit(0.25);
  assert.deepEqual(collisionFreeStepSize(2, evaluate), before);
});
