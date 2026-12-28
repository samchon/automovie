import type {
  IAutoMovieRigSolid,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import { createFindingReport } from "../findings/createFindingReport";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightWay } from "./IFlightWay";
import { findMeeting } from "./findMeeting";
import { holdRoot } from "./holdRoot";
import { prepareArc } from "./prepareArc";
import { prepareFlightBody } from "./prepareFlightBody";
import { prepareFlightCase } from "./prepareFlightCase";
import { readGap } from "./readGap";
import { readPull } from "./readPull";
import { solveDense } from "./solveDense";
import { writeRoot } from "./writeRoot";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const STILL = { x: 0, y: 0, z: 0, w: 1 };

function makeLine(
  kind: "place" | "attitude",
  values: readonly number[],
): IAutoMovieStagedCurve {
  return {
    kind,
    width: values.length as 3 | 4,
    times: Float64Array.of(0, 10),
    coefficients: Float64Array.from(
      values.flatMap((value) => [value, 0, 0, 0]),
    ),
  };
}

function makeBall(radius: number, mass: number): AutoMoviePhysicsFlight.IBody {
  const inertia: number = 0.4 * mass * radius * radius;
  return {
    body: 0,
    mass,
    solids: [
      {
        kind: "sphere",
        id: "ball",
        material: "rubber",
        radius,
        transform: { position: ZERO, rotation: STILL },
      },
    ],
    shape: [
      {
        second: 0,
        centre: ZERO,
        inertia: Float64Array.of(inertia, inertia, inertia, 0, 0, 0),
        inner: ZERO,
      },
    ],
  };
}

function makePlate(
  position: IAutoMovieVector3,
  halfExtents: IAutoMovieVector3,
  place: IAutoMovieStagedCurve = makeLine("place", [0, 0, 0]),
): AutoMoviePhysicsFlight.ISolid {
  const solid: IAutoMovieRigSolid = {
    kind: "box",
    id: "plate",
    material: "stone",
    halfExtents,
    transform: { position, rotation: STILL },
  };
  return {
    body: 1,
    link: 0,
    keeps: true,
    rolling: 0,
    resists: null,
    response: { friction: 0, restitution: 0.5, stated: true, compliance: null },
    solid,
    place,
    attitude: makeLine("attitude", [0, 0, 0, 1]),
  };
}

describe("free-flight optimization guards (R11, W29, W48)", (): void => {
  test("findMeeting uses Illinois secant to hit the analytic touch in far fewer reads than bisection (R11)", (): void => {
    const props: AutoMoviePhysicsFlight.IProps = {
      body: makeBall(0.1, 1),
      gravity: { x: 0, y: -9.81, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 1 },
      start: {
        place: { x: 0, y: 1.1, z: 0 },
        attitude: STILL,
        velocity: ZERO,
        turning: ZERO,
      },
      wishes: [],
      outside: null,
      solids: [makePlate({ x: 0, y: -0.5, z: 0 }, { x: 10, y: 0.5, z: 10 })],
    };
    const report = createFindingReport("test.findMeeting");
    const flightCase: IFlightCase = prepareFlightCase(report, props, 0, 1);
    const begin: Float64Array = Float64Array.of(
      0, 1.1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0,
    );
    const arc: IFlightWay = prepareArc({
      state: begin,
      start: 0,
      end: 1,
      pull: [0, -9.81, 0],
      twist: [0, 0, 0],
    });
    let wayReads: number = 0;
    const countedWay: IFlightWay = {
      ...arc,
      read: (second, out): void => {
        ++wayReads;
        arc.read(second, out);
      },
    };
    // Narrow initial bracket `[0.42, 0.48]` straddles the exact touch `sqrt(2 / 9.81) ≈ 0.451524`.
    const met = findMeeting(flightCase, countedWay, 0, 0.42, 0.48, null, false);
    assert.ok(met !== null);
    const exact: number = Math.sqrt(2 / 9.81);
    assert.ok(Math.abs(met.second - exact) < 1e-6, `got ${met.second} vs ${exact}`);
    // Blind halving over a 0.06 s bracket takes 15+ halvings + closes checks; Illinois secant finishes in <= 12 reads.
    assert.ok(wayReads <= 14, `expected <= 14 way.read calls, got ${wayReads}`);
  });

  test("walkFlight skips distant stationary solids via parabolic AABB broadphase (W48)", (): void => {
    const farCount: number = 20;
    const runFlight = (end: number): { readonly farReads: number; readonly nearReads: number; readonly touches: number } => {
      let farReads: number = 0;
      let nearReads: number = 0;
      const countedPlace = (onRead: () => void): IAutoMovieStagedCurve => {
        const raw = makeLine("place", [0, 0, 0]);
        const coefficients = new Proxy(raw.coefficients, {
          get: (target, prop) => {
            if (typeof prop === "string" && /^\d+$/.test(prop)) onRead();
            const val: unknown = Reflect.get(target, prop, target);
            return typeof val === "function" ? val.bind(target) : val;
          },
        });
        return { ...raw, coefficients };
      };
      const farSolids: AutoMoviePhysicsFlight.ISolid[] = Array.from(
        { length: farCount },
        (_, i) =>
          makePlate(
            { x: 50 + 5 * i, y: 0, z: 0 },
            { x: 0.5, y: 0.5, z: 0.5 },
            countedPlace(() => {
              ++farReads;
            }),
          ),
      );
      const nearFloor: AutoMoviePhysicsFlight.ISolid = makePlate(
        { x: 0, y: -0.5, z: 0 },
        { x: 5, y: 0.5, z: 5 },
        countedPlace(() => {
          ++nearReads;
        }),
      );
      const res = AutoMoviePhysicsFlight.fly({
        body: makeBall(0.1, 1),
        gravity: { x: 0, y: -9.81, z: 0 },
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        interval: { start: 0, end },
        start: {
          place: { x: 0, y: 1.1, z: 0 },
          attitude: STILL,
          velocity: ZERO,
          turning: ZERO,
        },
        wishes: [],
        outside: null,
        solids: [...farSolids, nearFloor],
      });
      assert.ok(res.success);
      assert.ok(
        Math.abs(res.value.touches[0]!.second - Math.sqrt(2 / 9.81)) < 1e-3,
      );
      return { farReads, nearReads, touches: res.value.touches.length };
    };

    const shortRun = runFlight(0.7);
    const longRun = runFlight(2.0);
    assert.ok(longRun.touches > shortRun.touches);
    // Positive control: the near floor enters findMeeting on every bounce so reads grow with flight duration.
    assert.ok(
      longRun.nearReads > shortRun.nearReads * 2,
      `expected longRun.nearReads (${longRun.nearReads}) > 2 * shortRun.nearReads (${shortRun.nearReads})`,
    );
    // Broadphase pruned: far stationary solids are never entered in findMeeting across any bounce, so reads stay constant.
    assert.equal(longRun.farReads, shortRun.farReads);
  });

  test("readPull aims step size directly from stiffness residual instead of blind halving (W29)", (): void => {
    const bodyProp = makeBall(0.1, 1);
    const report = createFindingReport("test.readPull");
    const flightCase = prepareFlightCase(
      report,
      {
        body: bodyProp,
        gravity: ZERO,
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        outside: null,
        solids: [],
      },
      0,
      1,
    );
    let forceReads: number = 0;
    const stiffOutside: NonNullable<IFlightCase["outside"]> = {
      jumps: [],
      pushes: [],
      even: false,
      limits: [],
      read: (_second, state, out): void => {
        ++forceReads;
        const x: number = state[0]!;
        // Spatially growing transverse force (loss = 0) over velocity-dominated travel: needs ~1/6 of PICTURE.
        out[0] = 0;
        out[1] = 200 * x * x;
        out[2] = 0;
        out[3] = 0;
        out[4] = 0;
        out[5] = 0;
      },
      release: () => stiffOutside,
    };
    const state: Float64Array = Float64Array.of(
      1, 0, 0, 0, 0, 0, 1, 20, 0, 0, 0, 0, 0,
    );
    const pull = readPull(
      { ...flightCase, outside: stiffOutside },
      state,
      0,
      1 / 24,
    );
    assert.equal(pull.stiffError, 0);
    assert.ok(pull.length > 0 && pull.length < 1 / 48);
    // 1 initial read + 1 full-step check + 1 aimed probe = 3 reads (blind halving requires >= 5 reads to reach < 1/48).
    assert.ok(forceReads <= 3, `expected <= 3 outside.read calls, got ${forceReads}`);
  });

  test("readGap reuses the prepared clearance reader and places only the queried solid (W49)", (): void => {
    const farCount: number = 15;
    let farReads: number = 0;
    const solids: AutoMoviePhysicsFlight.ISolid[] = [
      makePlate({ x: 0, y: -0.5, z: 0 }, { x: 2, y: 0.5, z: 2 }),
      ...Array.from({ length: farCount }, (_, i) => {
        const s = makePlate({ x: 20 + i * 5, y: 0, z: 0 }, { x: 0.5, y: 0.5, z: 0.5 });
        return {
          ...s,
          get place() {
            ++farReads;
            return s.place;
          },
        };
      }),
    ];
    const props: AutoMoviePhysicsFlight.IProps = {
      body: makeBall(0.1, 1),
      gravity: { x: 0, y: -9.81, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 1 },
      start: { place: { x: 0, y: 1, z: 0 }, attitude: STILL, velocity: ZERO, turning: ZERO },
      wishes: [],
      outside: null,
      solids,
    };
    const report = createFindingReport("test.readGap");
    const flightCase: IFlightCase = prepareFlightCase(report, props, 0, 1);
    assert.ok(flightCase.gapReader && flightCase.gapPlaces);
    const state: Float64Array = Float64Array.of(0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0);
    const move = holdRoot(writeRoot(flightCase.body, 0.25, state, 1), 0.25);
    farReads = 0;
    for (let k: number = 0; k < 10; ++k) {
      const touch = readGap(flightCase, move, 0, 0.25);
      // Ball of radius 0.1 at y=1 above top of box at y=0 => gap = 0.9.
      assert.ok(Math.abs(touch.gap - 0.9) < 1e-6, `expected 0.9, got ${touch.gap}`);
    }
    assert.equal(farReads, 0, "readGap must not touch unqueried solids");
  });

  test("prepareFlightBody binary-searches prepacked knot times and solveDense matches exact linear solutions (W46)", (): void => {
    const knotCount: number = 64;
    let secondReads: number = 0;
    const shape = Array.from({ length: knotCount }, (_, i) => {
      const entry = {
        second: i * 0.1,
        centre: { x: i * 0.05, y: 0, z: 0 },
        inertia: Float64Array.of(1, 1, 1, 0, 0, 0),
        inner: ZERO,
      };
      return {
        get second(): number {
          ++secondReads;
          return entry.second;
        },
        centre: entry.centre,
        inertia: entry.inertia,
        inner: entry.inner,
      };
    });
    const body = prepareFlightBody({ shape });
    const afterPrepare: number = secondReads;
    const out: Float64Array = new Float64Array(15);
    for (let q: number = 0; q < 20; ++q) {
      const t: number = 0.05 + q * 0.3;
      body.read(t, out);
      // Linearly advancing x(t) = 0.5 * t => centre.x == 0.5 * t, velocity.x == 0.5.
      assert.ok(Math.abs(out[0]! - 0.5 * t) < 1e-10);
      assert.ok(Math.abs(out[3]! - 0.5) < 1e-10);
    }
    assert.equal(secondReads, afterPrepare, "prepareFlightBody.read must use prepacked Float64Array times");

    // Flat solveDense matches exact solution for 4x4 system with 2 right-hand sides.
    const mat = Float64Array.of(
      4, 1, 0, 0,
      1, 3, 1, 0,
      0, 1, 2, 1,
      0, 0, 1, 5,
    );
    const exact = [1, 2, 3, 4, -2, 0.5, 1.5, -1]; // col-major rhs pairs: x0=(1,2,3,4), x1=(-2,0.5,1.5,-1)
    const rhs = new Float64Array(8);
    for (let r: number = 0; r < 4; ++r) {
      let s0: number = 0;
      let s1: number = 0;
      for (let c: number = 0; c < 4; ++c) {
        s0 += mat[4 * r + c]! * exact[c]!;
        s1 += mat[4 * r + c]! * exact[4 + c]!;
      }
      rhs[2 * r] = s0;
      rhs[2 * r + 1] = s1;
    }
    const sol = solveDense(mat, rhs, 2);
    for (let r: number = 0; r < 4; ++r) {
      assert.ok(Math.abs(sol[2 * r]! - exact[r]!) < 1e-12);
      assert.ok(Math.abs(sol[2 * r + 1]! - exact[4 + r]!) < 1e-12);
    }
  });
});
