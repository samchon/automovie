import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { fitRecoveryTangentPiece } from "./fitRecoveryTangentPiece";
import type { IRecoveryTangentEnd } from "./fitRecoveryTangentPiece";
import type { IRecoveryCurveSpan } from "./IRecoveryCurveSpan";

describe("fitRecoveryTangentPiece", (): void => {
  const root: number = Math.SQRT1_2;
  const ends: [IRecoveryTangentEnd, IRecoveryTangentEnd] = [
    { point: [0, 0], tangent: [root, root] },
    { point: [3, 0], tangent: [root, -root] },
  ];

  test("reproduces one cubic from the two halves of its source", (): void => {
    // Halves of the cubic with the controls (0,0), (1,1), (2,1), (3,0).
    const spans: IRecoveryCurveSpan[] = [
      { start: 0, end: 0.5, x: [0, 0.5, 1, 1.5], y: [0, 0.5, 0.75, 0.75], residual: 0 },
      { start: 0.5, end: 1, x: [1.5, 2, 2.5, 3], y: [0.75, 0.75, 0.5, 0], residual: 0 },
    ];
    const piece = fitRecoveryTangentPiece(spans, 3, ends);
    assert.ok(piece !== null);
    [[0, 0], [1, 1], [2, 1], [3, 0]].forEach((control: number[], i: number): void => {
      assert.ok(Math.hypot(piece.controls[i]![0] - control[0]!, piece.controls[i]![1] - control[1]!) <= 1e-13);
    });
    // A higher degree represents the same curve: the controls rise in degree.
    const raised = fitRecoveryTangentPiece(spans, 5, ends);
    assert.ok(raised !== null && raised.controls.length === 6);
    assert.ok(Math.hypot(raised.controls[1]![0] - 0.6, raised.controls[1]![1] - 0.6) <= 1e-12);
  });

  test("returns no piece whose tangent would run backwards", (): void => {
    const straight: IRecoveryCurveSpan[] = [{ start: 0, end: 1, x: [0, 1, 2, 3], y: [0, 0, 0, 0], residual: 0 }];
    const reversed: [IRecoveryTangentEnd, IRecoveryTangentEnd] = [
      { point: [0, 0], tangent: [-1, 0] },
      { point: [3, 0], tangent: [1, 0] },
    ];
    assert.equal(fitRecoveryTangentPiece(straight, 3, reversed), null);
  });
});
