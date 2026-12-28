import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigMaterial,
  IAutoMovieRigSolid,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { createFindingReport } from "../findings/createFindingReport";
import { STATE } from "../free-flight/STATE";
import { createState } from "./createState";
import { findStrike } from "./findStrike";
import { prepareLoose } from "./prepareLoose";
import { prepareSpan } from "./prepareSpan";
import { stepFrame } from "./stepFrame";
import { stepLoose } from "./stepLoose";

describe("findStrike impact localization and conservation invariants", (): void => {
  const zero = { x: 0, y: 0, z: 0 };
  const still = { x: 0, y: 0, z: 0, w: 1 };
  const wood: IAutoMovieRigMaterial = { id: "wood", friction: 0.5, restitution: 0 };
  const always = { start: -1, end: 100 };

  function momentsOf(mass: number, [x, y, z]: readonly [number, number, number]): readonly [number, number, number] {
    return [(mass * (y * y + z * z)) / 3, (mass * (x * x + z * z)) / 3, (mass * (x * x + y * y)) / 3];
  }

  function crate(body: number, mass: number, half: readonly [number, number, number]): AutoMoviePhysicsLooseSimulation.IBody {
    const moments = momentsOf(mass, half);
    const solid: IAutoMovieRigSolid = {
      kind: "box",
      id: "crate",
      material: "wood",
      halfExtents: { x: half[0], y: half[1], z: half[2] },
      transform: { position: zero, rotation: still },
    };
    const rig: IAutoMovieResolvedRig = {
      rig: {
        type: "rig",
        id: `crate${body}`,
        links: [{ id: "root", solids: [solid], mass: { mass, centre: zero, moments: { x: moments[0], y: moments[1], z: moments[2] }, products: zero } }],
        materials: [wood],
      },
      digest: `crate${body}`,
      links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
      coordinates: [],
      sites: [],
      shares: [],
      couplings: [],
      ends: [],
      carriers: [],
      symmetries: [],
      mass: null,
    };
    return {
      body,
      loose: [],
      pieces: null,
      shape: [{ second: 0, centre: zero, inertia: Float64Array.of(...moments, 0, 0, 0), inner: zero }],
      rig,
    };
  }

  function stateOf(
    body: number,
    place: readonly [number, number, number],
    speeds: readonly [number, number, number, number, number, number] = [0, 0, 0, 0, 0, 0],
  ): AutoMoviePhysicsLooseSimulation.IState {
    return {
      part: { body, link: null, loose: null },
      places: Float64Array.of(...place, 0, 0, 0, 1),
      speeds: Float64Array.from(speeds),
      rest: null,
      memory: new Float64Array(0),
    };
  }

  test("localizes planar sticking impacts within 1e-6 distance tolerance for both 1.3 mm and 1 um gaps", (): void => {
    const half: readonly [number, number, number] = [0.1, 0.1, 0.1];
    const [m0, m1, speed, H, distance]: [number, number, number, number, number] = [1, 3, 2, 0.002, 1e-6];
    const glue: AutoMoviePhysicsLooseSimulation.IContact = {
      statement: 7,
      during: always,
      resists: null,
      breaks: null,
      response: "sticks",
      a: [{ body: 0, link: null, loose: null }],
      b: [{ body: 1, link: null, loose: null }],
    };

    for (const gap of [0.0013, 0.000001]) {
      const props: AutoMoviePhysicsLooseSimulation.IProps = {
        bodies: [crate(0, m0, half), crate(1, m1, half)],
        led: [],
        holds: [],
        contacts: [glue],
        changes: [],
        laws: [],
        gravity: zero,
        tolerance: { distance, angle: 0.1, time: 0.001 },
        interval: { start: 0, end: H },
        start: [stateOf(0, [0, 0, 0], [speed, 0, 0, 0, 0, 0]), stateOf(1, [0.2 + gap, 0, 0])],
        most: 1e9,
      };
      const one = prepareLoose(createFindingReport("findStrike"), props);
      const rigids: Float64Array = new Float64Array(2 * STATE);
      rigids.set([0, 0, 0, 0, 0, 0, 1, speed, 0, 0, 0, 0, 0], 0);
      rigids.set([0.2 + gap, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0], STATE);
      const initial = createState(one, { places: new Float64Array(0), speeds: new Float64Array(0), rigids, turns: new Float64Array(0) }, 0, one.rest);
      const span = prepareSpan(one, 0, H, initial);
      const frame = stepFrame(one, span, initial, 0, H, false, { left: 1e9 });
      assert.ok(frame !== null && frame.fault === null, frame?.fault?.reason ?? "frame null");

      const strikeSteps = frame.steps.filter((s) => s.strikes.length > 0);
      assert.equal(strikeSteps.length, 1, `gap=${gap}: expected 1 impact step, got ${strikeSteps.length}`);
      const impactStep = strikeSteps[0]!;
      const tHit: number = impactStep.second;
      assert.ok(Math.abs(speed * tHit - gap) <= distance, `gap=${gap}: |2*${tHit} - ${gap}| = ${Math.abs(speed * tHit - gap)}`);

      // Positive step durations summing exactly to H.
      let totalH: number = 0;
      for (const step of frame.steps) {
        assert.ok(step.length > 0);
        totalH += step.length;
      }
      assert.ok(Math.abs(totalH - H) <= 1e-12);

      // Left/right velocities, summed planar impulse, kinetic loss, and zero post-contact drift.
      const vBoth: number = (m0 * speed) / (m0 + m1);
      const impulseX: number = impactStep.strikes.reduce((sum, st) => sum + st.impulse[0], 0);
      assert.ok(Math.abs(impulseX - m1 * vBoth) <= 1e-6, `impulse ${impulseX}`);
      const endRigids = frame.state.rigids;
      assert.ok(Math.abs(endRigids[7]! - vBoth) <= 1e-6);
      assert.ok(Math.abs(endRigids[STATE + 7]! - vBoth) <= 1e-6);
      const keBefore: number = 0.5 * m0 * speed * speed;
      const keAfter: number = 0.5 * m0 * endRigids[7]! ** 2 + 0.5 * m1 * endRigids[STATE + 7]! ** 2;
      assert.ok(Math.abs((keBefore - keAfter) - 1.5) <= 1e-6, `keLoss ${keBefore - keAfter}`);
      // Separation between box centers after sticking stays 0.2 within distance tolerance.
      const sep: number = endRigids[STATE]! - endRigids[0]!;
      assert.ok(Math.abs(sep - 0.2) <= distance, `post-contact sep ${sep}`);
    }
  });

  test("selects the earliest of two candidate hits in reversed body order and surfaces unresolved localization when retry fails", (): void => {
    const half: readonly [number, number, number] = [0.1, 0.1, 0.1];
    const H: number = 0.002;
    const distance: number = 1e-5;
    // Two independent pairs: pair (2,3) has the smaller gap (0.0004) but is listed AFTER pair (0,1) (gap 0.0014).
    const stickPair = (statement: number, a: number, b: number): AutoMoviePhysicsLooseSimulation.IContact => ({
      statement,
      during: always,
      resists: null,
      breaks: null,
      response: "sticks",
      a: [{ body: a, link: null, loose: null }],
      b: [{ body: b, link: null, loose: null }],
    });
    const props: AutoMoviePhysicsLooseSimulation.IProps = {
      bodies: [crate(0, 1, half), crate(1, 1, half), crate(2, 1, half), crate(3, 1, half)],
      led: [],
      holds: [],
      contacts: [stickPair(1, 0, 1), stickPair(2, 2, 3)],
      changes: [],
      laws: [],
      gravity: zero,
      tolerance: { distance, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: H },
      start: [
        stateOf(0, [0, 0, 0], [2, 0, 0, 0, 0, 0]),
        stateOf(1, [0.2 + 0.0014, 0, 0]),
        stateOf(2, [0, 2, 0], [2, 0, 0, 0, 0, 0]),
        stateOf(3, [0.2 + 0.0004, 2, 0]),
      ],
      most: 1e9,
    };
    const one = prepareLoose(createFindingReport("findStrike-order"), props);
    const rigids: Float64Array = new Float64Array(4 * STATE);
    rigids.set([0, 0, 0, 0, 0, 0, 1, 2, 0, 0, 0, 0, 0], 0);
    rigids.set([0.2 + 0.0014, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0], STATE);
    rigids.set([0, 2, 0, 0, 0, 0, 1, 2, 0, 0, 0, 0, 0], 2 * STATE);
    rigids.set([0.2 + 0.0004, 2, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0], 3 * STATE);
    const initial = createState(one, { places: new Float64Array(0), speeds: new Float64Array(0), rigids, turns: new Float64Array(0) }, 0, one.rest);
    const span = prepareSpan(one, 0, H, initial);

    const localized = findStrike(one, span, initial, 0, H, { left: 1e9 });
    assert.ok(localized !== null);
    // Earliest hit is pair (2, 3) at t = 0.0004 / 2 = 0.0002 s, NOT pair (0, 1) at 0.0007 s.
    assert.ok(Math.abs(2 * localized.second - 0.0004) <= distance, `localized at ${localized.second}`);

    // Budget that completes `whole` probe but exhausts on the localization retry must return null.
    const measureBudget = { left: 1e9 };
    const probe = findStrike(one, span, initial, 0, H, measureBudget);
    assert.ok(probe !== null);
    const spent: number = 1e9 - measureBudget.left;
    const tightBudget = { left: Math.floor(spent * 0.6) };
    const exhausted = findStrike(one, span, initial, 0, H, tightBudget);
    assert.equal(exhausted, null);
    assert.ok(tightBudget.left < 0);
  });

  test("off-axis sticking collision conserves linear momentum P and angular momentum L about the origin", (): void => {
    const half: readonly [number, number, number] = [0.1, 0.1, 0.1];
    const [m0, m1, speed, gap, aside]: [number, number, number, number, number] = [1, 3, 2, 0.0013, 0.1];
    const [I0, I1] = [momentsOf(m0, half)[2], momentsOf(m1, half)[2]];
    const glue: AutoMoviePhysicsLooseSimulation.IContact = {
      statement: 7,
      during: always,
      resists: null,
      breaks: null,
      response: "sticks",
      a: [{ body: 0, link: null, loose: null }],
      b: [{ body: 1, link: null, loose: null }],
    };
    const res = AutoMoviePhysicsLooseSimulation.simulate({
      bodies: [crate(0, m0, half), crate(1, m1, half)],
      led: [],
      holds: [],
      contacts: [glue],
      changes: [],
      laws: [],
      gravity: zero,
      tolerance: { distance: 1e-5, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 0.05 },
      start: [stateOf(0, [0, aside, 0], [speed, 0, 0, 0, 0, 0]), stateOf(1, [0.2 + gap, 0, 0])],
      most: 1e9,
    });
    assert.ok(res.success, res.success ? "" : res.errors[0]?.reason);
    const { end } = res.value;
    const masses: readonly [number, number] = [m0, m1];
    const izs: readonly [number, number] = [I0, I1];
    const px0: number = m0 * speed;
    const lz0: number = -aside * m0 * speed; // (r x m v)_z = x*my - y*mx = -aside * m0 * speed
    let px1: number = 0;
    let py1: number = 0;
    let pz1: number = 0;
    let lz1: number = 0;
    for (let i: number = 0; i < 2; ++i) {
      const p = end[i]!.places;
      const v = end[i]!.speeds;
      const m: number = masses[i]!;
      const wz: number = (v[5]! * Math.PI) / 180;
      px1 += m * v[0]!;
      py1 += m * v[1]!;
      pz1 += m * v[2]!;
      lz1 += m * (p[0]! * v[1]! - p[1]! * v[0]!) + izs[i]! * wz;
    }
    assert.ok(Math.abs(px1 - px0) <= 1e-4, `Px ${px1} vs ${px0}`);
    assert.ok(Math.abs(py1) <= 1e-4, `Py ${py1}`);
    assert.ok(Math.abs(pz1) <= 1e-4, `Pz ${pz1}`);
    assert.ok(Math.abs(lz1 - lz0) <= 1e-4, `Lz ${lz1} vs ${lz0}`);
  });

  test("bounds impact localization splits and skips futile micro-bisection on already-overlapping impacts", (): void => {
    const half: readonly [number, number, number] = [0.04, 0.04, 0.04];
    const tableHalf: readonly [number, number, number] = [0.4, 0.3, 0.2];
    const tableSolid: IAutoMovieRigSolid = {
      kind: "box",
      id: "table",
      material: "wood",
      halfExtents: { x: tableHalf[0], y: tableHalf[1], z: tableHalf[2] },
      transform: { position: zero, rotation: still },
    };
    const stillCurve = (kind: "place" | "attitude", values: readonly number[]) => ({
      kind,
      width: values.length as 3 | 4,
      times: Float64Array.of(0, 2),
      coefficients: Float64Array.from(values.flatMap((value) => [value, 0, 0, 0])),
    });
    // Box starts already sunk 0.002 m (> tolerance 0.001 m) into the table with downward speed:
    // findStrike must not shrink dt to 1/1024 chasing an overlap that already existed at step start,
    // and stepFrame must complete the 0.7 s resting interval quickly with bounded steps.
    const props: AutoMoviePhysicsLooseSimulation.IProps = {
      bodies: [crate(0, 0.3, half)],
      led: [{
        body: 1,
        link: 0,
        solid: tableSolid,
        material: wood,
        move: {
          place: stillCurve("place", [0, 0.3, 0.65]),
          attitude: stillCurve("attitude", [0, 0, 0, 1]),
        },
      }],
      holds: [],
      contacts: [],
      changes: [],
      laws: [],
      gravity: { x: 0, y: -9.81, z: 0 },
      tolerance: { distance: 0.001, angle: 0.5, time: 0.001 },
      interval: { start: 0.8, end: 1.5 },
      start: [stateOf(0, [0.12, 0.638, 0.65], [0, -0.2, 0, 0, 0, 0])],
      most: 1e9,
    };
    const one = prepareLoose(createFindingReport("findStrike-overlap"), props);
    const rigids: Float64Array = new Float64Array(STATE);
    rigids.set([0.12, 0.638, 0.65, 0, 0, 0, 1, 0, -0.2, 0, 0, 0, 0], 0);
    const initial = createState(one, { places: new Float64Array(0), speeds: new Float64Array(0), rigids, turns: new Float64Array(0) }, 0.8, one.rest);
    const span = prepareSpan(one, 0.8, 1.5, initial);
    const H: number = 1 / 480;
    const MANY: number = 1e9;
    const [whole, search] = [{ left: MANY }, { left: MANY }];
    assert.ok(stepLoose(one, span, initial, 0.8, 0.8 + H, true, whole) !== null);
    const localized = findStrike(one, span, initial, 0.8, 0.8 + H, search);
    assert.ok(localized !== null);
    assert.ok(localized.length >= 0.25 * H, `already-sunk strike shrank step to ${localized.length / H} of H`);

    // Two steps tell that the overlap was there at the begin: the whole one and one half as long.
    const [cost, spent] = [MANY - whole.left, MANY - search.left];
    assert.ok(cost > 0 && spent > cost && spent <= 2 * cost, `${spent} operations for ${cost} of one step`);
    // What was spent is what it needs.
    assert.equal(findStrike(one, span, initial, 0.8, 0.8 + H, { left: spent })?.length, localized.length);
    assert.equal(findStrike(one, span, initial, 0.8, 0.8 + H, { left: spent - 1 }), null);

    // Each of the 0.7 * 240 = 168 steps may be made once whole and be searched for a strike.
    const played = AutoMoviePhysicsLooseSimulation.simulate({ ...props, most: 168 * (cost + spent) });
    const told: readonly string[] = played.success ? [] : played.errors.map(({ reason }) => reason);
    assert.ok(!told.some((reason) => reason.includes("used up")), told.join());
    const [box] = played.value.end;
    // An overlap of the begin stays and pushes nothing, so the box is borne only where it is deeper than its 0.638.
    const deeper: number = 0.638 - box!.places[1]!;
    assert.ok(deeper > 0 && deeper <= props.tolerance.distance, `rests ${deeper} deeper than it began`);
    // Nothing gives it energy but its own weight on the way down.
    assert.ok(Math.hypot(...box!.speeds.subarray(0, 3)) <= Math.sqrt(0.2 ** 2 + 2 * 9.81 * deeper));
  });

  /** Metres to a box, metres per second toward it, metres that a touch may be deep, and seconds of a step. */
  const [GAP, SPEED, DISTANCE, STEP] = [0.0005, 2, 0.001, 1 / 480] as const;

  /** Let a box come evenly to one that stands, and end the step up to a second at the strike. */
  function strikeNear() {
    const half: readonly [number, number, number] = [0.1, 0.1, 0.1];
    const props: AutoMoviePhysicsLooseSimulation.IProps = {
      bodies: [crate(0, 1, half), crate(1, 1, half)], led: [], holds: [], contacts: [], changes: [], laws: [], gravity: zero,
      tolerance: { distance: DISTANCE, angle: 0.1, time: 0.001 }, interval: { start: 0, end: STEP },
      start: [stateOf(0, [0, 0, 0], [SPEED, 0, 0, 0, 0, 0]), stateOf(1, [0.2 + GAP, 0, 0])], most: 1e9,
    };
    const one = prepareLoose(createFindingReport("findStrike-near"), props);
    const rigids: Float64Array = new Float64Array(2 * STATE);
    rigids.set([0, 0, 0, 0, 0, 0, 1, SPEED, 0, 0, 0, 0, 0], 0);
    rigids.set([0.2 + GAP, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0], STATE);
    const initial = createState(one, { places: new Float64Array(0), speeds: new Float64Array(0), rigids, turns: new Float64Array(0) }, 0, one.rest);
    const span = prepareSpan(one, 0, STEP, initial);
    return (end: number) => {
      const step = findStrike(one, span, initial, 0, end, { left: 1e9 });
      assert.ok(step !== null && step.hits.some(({ strikes }) => strikes));
      return step;
    };
  }

  test("ends the step where a box that was still 0.5 mm away lies less than the tolerance deep", (): void => {
    // At 2 m/s the box goes 4.17 mm in the whole step, touches after 0.5 mm and lies 1 mm deep after 1.5 mm.
    const way: number = SPEED * strikeNear()(STEP).length;
    assert.ok(way >= GAP - 1e-9 && way <= GAP + DISTANCE + 1e-9, `after ${way} metres`);
  });

  test.each([1e-5, 1e-6, 1e-7])("a strike on a curved way is found to %d m in few steps", (distance): void => {
    // The box swings about its own middle, so its corner comes down on the other one faster and faster.
    const half: readonly [number, number, number] = [0.1, 0.1, 0.1];
    const [end, turn, gap]: readonly [number, number, number] = [0.05, 8, 0.004];
    const props: AutoMoviePhysicsLooseSimulation.IProps = {
      bodies: [crate(0, 1, half), crate(1, 1000, [1, 0.1, 1])], led: [], holds: [], contacts: [], changes: [], laws: [], gravity: zero,
      tolerance: { distance, angle: 0.1, time: 0.001 }, interval: { start: 0, end },
      start: [stateOf(0, [0, 0.2 + gap, 0], [0, 0, 0, 0, 0, turn]), stateOf(1, [0, 0, 0])], most: 1e9,
    };
    const one = prepareLoose(createFindingReport("findStrike-curved"), props);
    const rigids: Float64Array = new Float64Array(2 * STATE);
    rigids.set([0, 0.2 + gap, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, turn], 0);
    rigids.set([0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0], STATE);
    const initial = createState(one, { places: new Float64Array(0), speeds: new Float64Array(0), rigids, turns: new Float64Array(0) }, 0, one.rest);
    const span = prepareSpan(one, 0, end, initial);
    const MANY: number = 1e9;
    const [whole, search] = [{ left: MANY }, { left: MANY }];
    assert.ok(stepLoose(one, span, initial, 0, end, true, whole) !== null);
    const found = findStrike(one, span, initial, 0, end, search);
    assert.ok(found !== null);
    const sinks: number = Math.max(...found.hits.map((hit) => (hit.strikes ? hit.sinks : 0)));
    assert.ok(sinks > 0 && sinks <= distance, `${sinks} m deep`);
    // The whole step is one of them.
    const steps: number = (MANY - search.left) / (MANY - whole.left);
    assert.ok(steps < 4.5, `${steps} steps`);
  });

  test.each([0.1, 0.5, 0.9])("a run that is made again up to a strike %d of the tolerance deep ends there and not before", (share): void => {
    const end: number = (GAP + share * DISTANCE) / SPEED;
    assert.equal(strikeNear()(end).second, end);
  });
});
