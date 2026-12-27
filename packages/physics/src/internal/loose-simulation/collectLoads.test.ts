import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ILooseCase } from "./ILooseCase";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseLoad } from "./ILooseLoad";
import type { ILooseState } from "./ILooseState";
import type { ILooseStep } from "./ILooseStep";
import { collectLoads } from "./collectLoads";

describe("collectLoads TR-BDF2 rigid/mesh weighting and impulse averaging", (): void => {
  function stillCurve(kind: IAutoMovieStagedCurve["kind"], values: readonly number[]): IAutoMovieStagedCurve {
    return {
      kind,
      width: values.length as 3 | 4,
      times: Float64Array.of(0, 1),
      coefficients: Float64Array.from(values.flatMap((v) => [v, 0, 0, 0])),
    };
  }

  function makeCase(): ILooseCase {
    return {
      movers: [
        {
          body: 9,
          link: 0,
          move: {
            place: stillCurve("place", [0, 0, 0]),
            attitude: stillCurve("attitude", [0, 0, 0, 1]),
          },
          interval: { start: 0, end: 1 },
        },
      ],
      rigids: [],
    } as unknown as ILooseCase;
  }

  function makeStep(
    second: number,
    length: number,
    loads: readonly ILooseLoad[],
    pushes: readonly ILooseLoad[] = [],
    loadLength?: number,
    meshLoadStart?: number,
  ): ILooseStep {
    return {
      second,
      length,
      ...(loadLength !== undefined && { loadLength }),
      ...(meshLoadStart !== undefined && { meshLoadStart }),
      state: { rigids: new Float64Array(0) } as unknown as ILooseState,
      touches: [],
      laps: [],
      unlapped: [],
      hits: [],
      strikes: [],
      loads,
      pushes,
      left: 0,
      way: 0,
      missed: 0,
      depth: 0,
      parted: [],
      dropped: [],
      snapped: [],
      loosened: [],
      freed: [],
    };
  }

  function readConstant(curve: IAutoMovieStagedCurve): readonly [number, number, number] {
    return [curve.coefficients[0]!, curve.coefficients[4]!, curve.coefficients[8]!];
  }

  test("applies equal-half TR-BDF2 rigid weights (4h/3, 2h/3), mesh weights (h, h), offset moments, and impulses", (): void => {
    const h: number = 1 / 120;
    const one: ILooseCase = makeCase();
    const step1: ILooseStep = makeStep(
      h,
      h,
      [
        { statement: 1, mover: 0, rigid: -1, force: [3, 0, 0], point: [0, 1, 0] },
        { statement: 2, mover: 0, rigid: -1, force: [0, 2, 0], point: [0, 0, 0] },
      ],
      [{ statement: 3, mover: 0, rigid: -1, force: [0, 0, 0.25], point: [0, 0, 0] }],
      (4 * h) / 3,
      1,
    );
    const step2: ILooseStep = makeStep(
      2 * h,
      h,
      [
        { statement: 1, mover: 0, rigid: -1, force: [9, 0, 0], point: [0, 1, 0] },
        { statement: 2, mover: 0, rigid: -1, force: [0, 10, 0], point: [0, 0, 0] },
      ],
      [],
      (2 * h) / 3,
      1,
    );
    const frame: ILooseFrame = { start: 0, end: 2 * h, steps: [step1, step2] } as unknown as ILooseFrame;
    const { loads, pushed } = collectLoads(one, [frame]);

    const byStmt = new Map(loads.map((l) => [l.statement, l]));
    // Rigid statement 1: (3*(4h/3) + 9*(2h/3)) / (2h) = (4 + 6) / 2 = 5 N along X, at (0, 1, 0) => Mz = -5 N*m.
    const rigidLoad = byStmt.get(1)!;
    assert.ok(Math.abs(readConstant(rigidLoad.force)[0] - 5) < 1e-12);
    assert.ok(Math.abs(readConstant(rigidLoad.moment)[2] - -5) < 1e-12);

    // Mesh statement 2: (2*h + 10*h) / (2h) = 6 N along Y.
    const meshLoad = byStmt.get(2)!;
    assert.ok(Math.abs(readConstant(meshLoad.force)[1] - 6) < 1e-12);

    // Impulse statement 3: 0.25 / (2h) along Z.
    const impulseLoad = byStmt.get(3)!;
    assert.ok(Math.abs(readConstant(impulseLoad.force)[2] - 0.25 / (2 * h)) < 1e-12);

    // Body aggregate about the first application point (0, 1, 0):
    // F_total = (5, 6, 0.25/(2h)); point (0,0,0) relative to (0,1,0) is (0,-1,0), giving r x F = (-0.25/(2h), 0, 0).
    assert.equal(pushed.length, 1);
    assert.equal(pushed[0]!.body, 9);
    const fz: number = 0.25 / (2 * h);
    assert.ok(Math.abs(pushed[0]!.force - Math.sqrt(25 + 36 + fz * fz)) < 1e-11);
    assert.ok(Math.abs(pushed[0]!.moment - fz) < 1e-11);
  });

  test("opposite impulses in one frame move the mass even when their average vanishes", (): void => {
    const push = (z: number): ILooseLoad => ({ statement: 1, mover: 0, rigid: -1, force: [0, 0, z], point: [0, 0, 0] });
    const h = 1 / 256;
    const frames = [
      { start: 0, end: 4 * h, steps: [makeStep(4 * h, 4 * h, [push(2)])] },
      { start: 4 * h, end: 8 * h, steps: [
        makeStep(5 * h, h, [], [push(4)]),
        makeStep(7 * h, 2 * h, [], [push(-4)]),
        makeStep(8 * h, h, [], []),
      ] },
    ];
    const { loads } = collectLoads(makeCase(), frames);
    assert.equal(loads.length, 1);
    const { impulses, force } = loads[0]!;
    assert.deepEqual(impulses.map(({ frame, second }) => [frame, second]), [[1, 5 * h], [1, 7 * h]]);
    assert.deepEqual(impulses.map(({ impulse }) => impulse.z), [4, -4]);
    assert.equal(force.coefficients[20], 0);
    // A free 2 kg mass moves at 2 m/s for 1/128 s, then rests.
    const displacement: number = impulses.reduce((sum, { second, impulse }) => sum + (8 * h - second) * impulse.z / 2, 0);
    assert.ok(Math.abs(displacement - 1 / 64) <= Number.EPSILON / 64);
  });

  test("handles asymmetric second half k = h/2 (rigid weights 9h/8 and 3h/8), meshLoadStart edge cases, and empty loads", (): void => {
    const h: number = 1 / 120;
    const k: number = h / 2;
    const whole: number = h + k;
    const one: ILooseCase = makeCase();

    // r = k / h = 0.5 => nearWeight = (1.5^2)/2 = 9/8, reachWeight = (h/2)*1.5/2 = 3h/8; sum = 12h/8 = h + k.
    const step1 = makeStep(
      h,
      h,
      [{ statement: 1, mover: 0, rigid: -1, force: [8, 0, 0], point: [0, 0, 0] }],
      [],
      (9 * h) / 8,
      undefined,
    );
    const step2 = makeStep(
      whole,
      k,
      [{ statement: 1, mover: 0, rigid: -1, force: [16, 0, 0], point: [0, 0, 0] }],
      [],
      (3 * h) / 8,
      undefined,
    );
    const { loads: asym } = collectLoads(one, [{ start: 0, end: whole, steps: [step1, step2] } as unknown as ILooseFrame]);
    // Expected: (8 * 9h/8 + 16 * 3h/8) / (3h/2) = (9 + 6) / 1.5 = 10.
    assert.ok(Math.abs(readConstant(asym[0]!.force)[0] - 10) < 1e-12);

    // meshLoadStart = 0: every load uses mesh weight `length / whole`, even when loadLength differs.
    const meshOnlyStep = makeStep(
      h,
      h,
      [{ statement: 4, mover: 0, rigid: -1, force: [0, 7, 0], point: [0, 0, 0] }],
      [],
      (4 * h) / 3,
      0,
    );
    const { loads: meshOnly } = collectLoads(one, [{ start: 0, end: h, steps: [meshOnlyStep] } as unknown as ILooseFrame]);
    assert.ok(Math.abs(readConstant(meshOnly[0]!.force)[1] - 7) < 1e-12);

    // Empty loads produce no applied curves and no pushed summaries.
    const emptyStep = makeStep(h, h, [], []);
    const { loads: none, pushed: nonePushed } = collectLoads(one, [{ start: 0, end: h, steps: [emptyStep] } as unknown as ILooseFrame]);
    assert.equal(none.length, 0);
    assert.equal(nonePushed.length, 0);
  });
});
