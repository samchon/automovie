import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsFluidWaves } from "../../fluid/AutoMoviePhysicsFluidWaves";
import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { createFindingReport } from "../findings/createFindingReport";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseFrame } from "./ILooseFrame";
import { collectEvents } from "./collectEvents";
import { prepareLag } from "./prepareLag";
import { prepareLoose } from "./prepareLoose";
import { pullPoints } from "./pullPoints";
import { readLooseRule } from "./readLooseRule";
import { readWetting } from "./readWetting";
import { runLoose } from "./runLoose";
import { settleLoose } from "./settleLoose";

/** A box that hangs below the middle of a led link and begins at rest. */
interface IHanging {
  /** Seconds. */
  readonly end: number;

  /** Work left after standing the box. */
  readonly remaining?: number;

  /** Intervals checked for movement during play. */
  readonly seen?: number[];

  /** Pull at which the box comes off, newtons. */
  readonly breaks?: number;

  /** Metres that the led link goes sideways within one picture from a quarter of a second on. */
  readonly goes?: number;
}

const [G, MASS, ARM, FRAME]: readonly [number, number, number, number] = [9.81, 2, 0.3, 1 / 60];
const zero = { x: 0, y: 0, z: 0 }, still = { x: 0, y: 0, z: 0, w: 1 };

describe("what was found at rest before the play", (): void => {
  /** A curve of straight pieces, each by the values at its begin and their rates. */
  function curve(kind: IAutoMovieStagedCurve["kind"], times: readonly number[], pieces: readonly (readonly (readonly [number, number])[])[]): IAutoMovieStagedCurve {
    return {
      kind, width: pieces[0]!.length as 1 | 3 | 4, times: Float64Array.from(times),
      coefficients: Float64Array.from(pieces.flat().flatMap(([value, rate]) => [value, rate, 0, 0])),
    };
  }
  /** Play it, and count the pictures that were stepped. */
  function play({ end, breaks, goes = 0, remaining, seen }: IHanging): { readonly frames: readonly ILooseFrame[]; readonly stepped: number; readonly rests: boolean } {
    const moments = { x: 0.01, y: 0.01, z: 0.01 };
    const at = (x: number, rate: number): readonly (readonly [number, number])[] => [[x, rate], [ARM, 0], [0, 0]];
    const none: IAutoMovieStagedCurve = curve("scalar", [0, 100], [[[0, 0]]]);
    const one = prepareLoose(createFindingReport("runLoose"), {
      bodies: [{
        body: 0, loose: [], pieces: null, shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.01, 0.01, 0.01, 0, 0, 0), inner: zero }],
        rig: {
          rig: { type: "rig", id: "box", materials: [], links: [{ id: "root", solids: [], mass: { mass: MASS, centre: zero, moments, products: zero } }] },
          digest: "box", links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
          coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
        },
      }],
      led: [{
        body: 9, link: 0, solid: null, material: null,
        move: {
          place: curve("place", [0, 15 * FRAME, 16 * FRAME, 100], [at(0, 0), at(0, goes / FRAME), at(goes, 0)]),
          attitude: curve("attitude", [0, 100], [[[0, 0], [0, 0], [0, 0], [1, 0]]]),
        },
      }],
      holds: [{
        statement: 3, during: { start: -1, end: 100 }, directions: new Float64Array(0), turns: false, breaks: breaks ?? null,
        a: { type: "link", body: 0, link: 0, at: { position: { x: 0, y: ARM, z: 0 }, rotation: still } },
        b: { type: "link", body: 9, link: 0, at: { position: zero, rotation: still } },
        rows: ([0, 1, 2] as const).map((axis) => ({ axis, least: none, most: none })),
      }],
      contacts: [], changes: [], laws: [], gravity: { x: 0, y: -G, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, interval: { start: 0, end }, start: "settled", most: 1e9,
    });
    const budget: { left: number } = { left: 1e9 };
    const { state, rests } = settleLoose(one, budget);
    // No initial pose was supplied. The free box stands upright at the origin.
    const before = one.report.findings.length;
    if (remaining === 0)
      assert.deepEqual(one.report.findings.map(({ kind, value }) => [kind, value]), [["missing", 0]]);
    if (remaining !== undefined) budget.left = remaining;
    const moving = !seen ? one : { ...one, rigids: one.rigids.map((body) => ({
      ...body,
      shape: {
        ...body.shape,
        stands: (start: number, until: number) => {
          seen.push(until);
          return body.shape.stands(start, until);
        },
      },
    })) };
    const frames: readonly ILooseFrame[] = runLoose(moving, state, false, budget, undefined, rests).spans.flat();
    if (remaining === 0)
      assert.deepEqual(one.report.findings.slice(before).map(({ kind, value }) => [kind, value]), [["undecided", 0]]);
    // What only stands goes on with the steps of the picture in which it was looked at.
    return { frames, rests, stepped: new Set(frames.map(({ steps }) => steps)).size };
  }

  test("stands from the first second on after one stepped picture that tells what it bears", (): void => {
    for (const end of [FRAME, 0.25, 1]) {
      const { frames, stepped, rests } = play({ end });
      assert.ok(rests, "the search found the rest");
      assert.equal(stepped, 1, `${stepped} pictures were stepped in ${end} seconds`);
      const last: ILooseFrame = frames[frames.length - 1]!;
      assert.equal(last.end, end);
      assert.deepEqual(last.states[last.states.length - 1]!.rigids, frames[0]!.states[0]!.rigids, "it stands");
      const pull: number = last.steps[last.steps.length - 1]!.loads.reduce((sum, { rigid, force }) => sum + (rigid < 0 ? force[1] : 0), 0);
      assert.ok(Math.abs(pull + MASS * G) < 1e-6 * MASS * G, `the link bears ${pull} N of ${MASS * G}`);
    }
  });

  test("an exhausted first picture leaves the later movement unread", (): void => {
    const seen: number[] = [];
    const moving = { end: 1, goes: 5e-5, seen };
    const { frames } = play({ ...moving, remaining: 0 });
    assert.ok(seen.length > 0 && seen.every((until) => until <= FRAME));
    assert.ok(frames.every(({ steps }) => steps.length === 0));
    assert.equal(frames.at(-1)!.end, 1);
    seen.length = 0;
    assert.ok(play(moving).stepped > 1);
    assert.ok(seen.some((until) => until > FRAME));
  });

  test("is none where the hold cannot bear the box", (): void => {
    const { rests, stepped } = play({ end: 0.25, breaks: (MASS * G) / 2 });
    assert.deepEqual({ rests, stepped }, { rests: false, stepped: 15 });
  });

  test("is stepped again once something that leads has moved", (): void => {
    // The way is shorter than what counts as rest, so the place alone would not tell it.
    const goes: number = 5e-5;
    assert.equal(play({ end: 0.25, goes }).stepped, 1, "nothing has moved yet");
    // From the picture in which the link goes to the end each one is stepped, because half a second has to pass at rest.
    assert.equal(play({ end: 0.5, goes }).stepped, 1 + 15);
  });

  test("wakes proven rest immediately on joint drive, lateral field, or fluid level disturbance (#8096, #8829)", (): void => {
    // 1. Joint drive disturbance: hinged arm rests at 0 deg on [0, 0.25] (1 stepped picture),
    // then a joint drive ramps wanted angle to 30 deg on [0.25, 0.50] and wakes immediately.
    const makeJointCase = (end: number, targetDeg: number): ReturnType<typeof prepareLoose> => {
      const moments = { x: 0.02, y: 0.02, z: 0.02 };
      return prepareLoose(createFindingReport("runLoose"), {
        bodies: [{
          body: 0,
          loose: [0],
          pieces: {
            body: 0,
            interval: { start: 0, end: 10 },
            place: curve("place", [0, 10], [[[0, 0], [0, 0], [0, 0]]]),
            attitude: curve("attitude", [0, 10], [[[0, 0], [0, 0], [0, 0], [1, 0]]]),
            holder: -1,
            coordinates: [null],
            still: Float64Array.of(0),
          },
          shape: [],
          rig: {
            rig: {
              type: "rig",
              id: "hinged",
              materials: [],
              links: [
                { id: "base", mass: null, solids: [] },
                { id: "arm", solids: [], mass: { mass: 1, centre: { x: 0, y: -0.2, z: 0 }, moments, products: zero } },
              ],
              joints: [{
                id: "hinge",
                parent: "base",
                child: "arm",
                frame: { position: zero, rotation: still },
                motion: {
                  type: "axes",
                  axes: [{
                    id: "swing",
                    motion: "turn",
                    direction: { x: 0, y: 0, z: 1 },
                    range: { least: -90, most: 90 },
                    rest: 0,
                    stiffness: 0,
                    damping: 0,
                    friction: 0,
                  }],
                },
              }],
              loose: [{ id: "swing", type: "joints", joints: ["hinge"] }],
            },
            digest: "hinged",
            links: [
              { id: "base", parent: -1, last: 1, joint: -1, first: -1, count: 0 },
              { id: "arm", parent: 0, last: 1, joint: 0, first: 0, count: 1 },
            ],
            coordinates: [{ of: "hinge", axis: "swing", link: 1, motion: "turn", unit: "deg", least: -90, most: 90, rest: 0, by: null }],
            sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
          },
        }],
        led: [{
          body: 0,
          link: 0,
          solid: null,
          material: null,
          move: {
            place: curve("place", [0, 10], [[[0, 0], [0, 0], [0, 0]]]),
            attitude: curve("attitude", [0, 10], [[[0, 0], [0, 0], [0, 0], [1, 0]]]),
          },
        }],
        holds: [],
        contacts: [],
        changes: [],
        drives: [{
          body: 0,
          coordinate: 0,
          during: { start: 0, end: 10 },
          wanted: curve("scalar", [0, 0.25, 0.5, 10], [[[0, 0]], [[0, targetDeg / 0.25]], [[targetDeg, 0]]]),
          raising: 20,
          lowering: 20,
          yields: null,
        }],
        laws: [],
        gravity: { x: 0, y: -G, z: 0 },
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        interval: { start: 0, end },
        start: "settled",
        most: 1e9,
      });
    };
    const jointBefore = makeJointCase(0.25, 30);
    const budgetJ1: { left: number } = { left: 1e9 };
    const settledJ1 = settleLoose(jointBefore, budgetJ1);
    assert.ok(settledJ1.rests);
    const framesJ1 = runLoose(jointBefore, settledJ1.state, false, budgetJ1, undefined, settledJ1.rests).spans.flat();
    assert.equal(new Set(framesJ1.map(({ steps }) => steps)).size, 1, "joint at proven rest reuses 1 stepped frame while drive is flat");

    const jointAfter = makeJointCase(0.5, 30);
    const budgetJ2: { left: number } = { left: 1e9 };
    const settledJ2 = settleLoose(jointAfter, budgetJ2);
    assert.ok(settledJ2.rests);
    const framesJ2 = runLoose(jointAfter, settledJ2.state, false, budgetJ2, undefined, settledJ2.rests).spans.flat();
    assert.ok(new Set(framesJ2.map(({ steps }) => steps)).size > 1, "joint drive ramp wakes proven rest immediately");
    const lastArmZ: number = framesJ2.at(-1)!.states.at(-1)!.turns[0]!;
    assert.ok(Math.abs(lastArmZ) > 0.1, `expected awakened joint to turn toward 30 deg, got ${lastArmZ} rad`);

    // 2. Force disturbance & fluid level disturbance on a loose hanging cord:
    // Cord hangs at proven rest under gravity on [0, 0.25] (1 stepped frame), then wakes when
    // either a lateral field starts at 0.25 s OR a fluid's level curve rises at 0.25 s (#8829).
    const makeCordCase = (
      end: number,
      laws: readonly AutoMoviePhysicsLooseSimulation.IProps["laws"][number][],
    ): ReturnType<typeof prepareLoose> =>
      prepareLoose(createFindingReport("runLoose"), {
        bodies: [{
          body: 0,
          loose: [0],
          pieces: {
            body: 0,
            interval: { start: 0, end: 10 },
            place: curve("place", [0, 10], [[[0, 0], [0, 0], [0, 0]]]),
            attitude: curve("attitude", [0, 10], [[[0, 0], [0, 0], [0, 0], [1, 0]]]),
            holder: -1,
            coordinates: [],
            still: new Float64Array(0),
          },
          shape: [],
          rig: {
            rig: {
              type: "rig",
              id: "string",
              materials: [{ id: "hemp" }],
              links: [{ id: "root", mass: null, solids: [] }],
              loose: [{
                id: "cord",
                type: "cord",
                closed: false,
                radius: 0.005,
                density: 0.1,
                stretch: null,
                bend: 0,
                twist: 0,
                damping: 0,
                material: "hemp",
                rest: Float64Array.of(0, 1, 0, 0, 0.75, 0, 0, 0.5, 0),
                fixed: [{ link: "root", points: Uint32Array.of(0) }],
              }],
            },
            digest: "string",
            links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
            coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
          },
        }],
        led: [{
          body: 0,
          link: 0,
          solid: null,
          material: null,
          move: {
            place: curve("place", [0, 10], [[[0, 0], [0, 0], [0, 0]]]),
            attitude: curve("attitude", [0, 10], [[[0, 0], [0, 0], [0, 0], [1, 0]]]),
          },
        }],
        holds: [],
        contacts: [],
        changes: [],
        laws,
        gravity: { x: 0, y: -G, z: 0 },
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        interval: { start: 0, end },
        start: "settled",
        most: 1e9,
      });

    const fieldLaw: AutoMoviePhysicsLooseSimulation.IProps["laws"][number] = {
      type: "field",
      statement: 11,
      on: [0],
      during: { start: 0.25, end: 1 },
      size: null,
      in: { type: "link", body: 0, link: 0, at: { position: zero, rotation: still } },
      even: { x: 8, y: 0, z: 0 },
      central: 0,
    };
    const cordQuiet = makeCordCase(0.25, [fieldLaw]);
    const budgetC1: { left: number } = { left: 1e9 };
    const settledC1 = settleLoose(cordQuiet, budgetC1);
    assert.ok(settledC1.rests);
    const framesC1 = runLoose(cordQuiet, settledC1.state, false, budgetC1, undefined, settledC1.rests).spans.flat();
    assert.equal(new Set(framesC1.map(({ steps }) => steps)).size, 1, "cord reuses proven rest before field starts");

    const cordWoken = makeCordCase(0.5, [fieldLaw]);
    const budgetC2: { left: number } = { left: 1e9 };
    const settledC2 = settleLoose(cordWoken, budgetC2);
    assert.ok(settledC2.rests);
    const framesC2 = runLoose(cordWoken, settledC2.state, false, budgetC2, undefined, settledC2.rests).spans.flat();
    assert.ok(new Set(framesC2.map(({ steps }) => steps)).size > 1, "lateral field wakes proven rest at 0.25 s");
    const tipX: number = framesC2.at(-1)!.states.at(-1)!.places[6]!;
    assert.ok(tipX > 0.02, `expected awakened cord tip to deflect along +X, got ${tipX} m`);

    // 3. Time-varying fluid level wakes a resting loose cord when level rises past the tip (#8829 + #8096).
    const risingWater: AutoMoviePhysicsLooseSimulation.IProps["laws"][number] = {
      type: "fluid",
      statement: 12,
      on: [0],
      during: { start: 0, end: 1 },
      size: null,
      surface: { type: "link", body: 0, link: 0, at: { position: zero, rotation: still } },
      level: curve("scalar", [0, 0.25, 0.5, 1], [[[0, 0]], [[0, 3.2]], [[0.8, 0]]]),
      bounded: true,
      density: 1200,
      viscosity: 0.001,
      flow: { x: 2, y: 0, z: 0 },
    };
    const cordWaterQuiet = makeCordCase(0.25, [risingWater]);
    const budgetW1: { left: number } = { left: 1e9 };
    const settledW1 = settleLoose(cordWaterQuiet, budgetW1);
    assert.ok(settledW1.rests);
    const framesW1 = runLoose(cordWaterQuiet, settledW1.state, false, budgetW1, undefined, settledW1.rests).spans.flat();
    assert.equal(new Set(framesW1.map(({ steps }) => steps)).size, 1, "cord stays at proven rest while water level is constant");

    const cordWaterWoken = makeCordCase(0.5, [risingWater]);
    const budgetW2: { left: number } = { left: 1e9 };
    const settledW2 = settleLoose(cordWaterWoken, budgetW2);
    assert.ok(settledW2.rests);
    const framesW2 = runLoose(cordWaterWoken, settledW2.state, false, budgetW2, undefined, settledW2.rests).spans.flat();
    assert.ok(new Set(framesW2.map(({ steps }) => steps)).size > 1, "rising fluid level wakes proven rest");
    const waterTipX: number = framesW2.at(-1)!.states.at(-1)!.places[6]!;
    assert.ok(waterTipX > 0.01, `expected rising stream to wake and push cord tip along +X, got ${waterTipX} m`);
  });

  test("stationary body under a changing lateral load preserves exact opposing reaction below friction and slips above it (#8225, #8193)", (): void => {
    // 2 kg box resting on a level wood floor (friction = 0.5 -> static friction ceiling = 0.5 * 2 * 9.81 = 9.81 N).
    // External force ramps linearly from 0 N at t = 0 to 15 N at t = 0.30 s (50 N/s):
    // - On [0, 0.15 s], force <= 7.5 N < 9.81 N: box stays stationary (|x| < 1e-4) and floor reaction opposes force.
    // - By t = 0.30 s, force reaches 15 N > 9.81 N: box breaks static friction and translates along +X.
    const runWithLoad = (end: number) => {
      const moments = { x: 0.02, y: 0.02, z: 0.02 };
      const one = prepareLoose(createFindingReport("stationary-changing-load"), {
        bodies: [{
          body: 0,
          loose: [],
          pieces: null,
          shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.02, 0.02, 0.02, 0, 0, 0), inner: zero }],
          rig: {
            rig: {
              type: "rig",
              id: "crate",
              materials: [{ id: "wood", friction: 0.5, restitution: 0 }],
              links: [{
                id: "root",
                solids: [{
                  kind: "box",
                  id: "crate",
                  material: "wood",
                  halfExtents: { x: 0.1, y: 0.1, z: 0.1 },
                  transform: { position: zero, rotation: still },
                }],
                mass: { mass: MASS, centre: zero, moments, products: zero },
              }],
            },
            digest: "crate",
            links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
            coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
          },
        }],
        led: [{
          body: 9,
          link: 0,
          solid: {
            kind: "box",
            id: "floor",
            material: "wood",
            halfExtents: { x: 5, y: 0.5, z: 5 },
            transform: { position: { x: 0, y: -0.5, z: 0 }, rotation: still },
          },
          material: { id: "wood", friction: 0.5, restitution: 0 },
          move: {
            place: curve("place", [0, 10], [[[0, 0], [0, 0], [0, 0]]]),
            attitude: curve("attitude", [0, 10], [[[0, 0], [0, 0], [0, 0], [1, 0]]]),
          },
        }],
        holds: [],
        contacts: [{
          statement: 4,
          during: { start: -1, end: 10 },
          resists: null,
          breaks: null,
          response: { friction: 0.5, restitution: 0, stated: true, compliance: null },
          a: [{ body: 0, link: null, loose: null }],
          b: [{ body: 9, link: null, loose: null }],
        }],
        changes: [],
        laws: [{
          type: "force",
          statement: 20,
          during: { start: 0, end: 10 },
          size: curve("scalar", [0, 1], [[[0, 50]]]),
          at: { type: "link", body: 0, link: 0, at: { position: zero, rotation: still } },
          in: { type: "link", body: 9, link: 0, at: { position: zero, rotation: still } },
          force: { x: 1, y: 0, z: 0 },
          moment: null,
        }],
        gravity: { x: 0, y: -G, z: 0 },
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        interval: { start: 0, end },
        start: [{
          part: { body: 0, link: null, loose: null },
          places: Float64Array.of(0, 0.1, 0, 0, 0, 0, 1),
          speeds: new Float64Array(6),
          rest: null,
          memory: new Float64Array(0),
        }],
        most: 1e9,
      });
      const budget: { left: number } = { left: 1e9 };
      const { state } = settleLoose(one, budget);
      const frames = runLoose(one, state, true, budget, undefined, false).spans.flat();
      return frames;
    };

    const heldFrames = runWithLoad(0.15);
    const heldLast = heldFrames.at(-1)!;
    const heldX: number = heldLast.states.at(-1)!.rigids[0]!;
    assert.ok(Math.abs(heldX) < 1e-3, `box below static friction must stay stationary, moved ${heldX} m`);
    // Floor reaction at t = 0.15 s must balance applied +7.5 N lateral push and -2*9.81 N weight!
    const heldStep = heldLast.steps.at(-1)!;
    const floorLoadX: number = heldStep.loads.reduce((sum, { rigid, force }) => sum + (rigid < 0 ? force[0] : 0), 0);
    const floorLoadY: number = heldStep.loads.reduce((sum, { rigid, force }) => sum + (rigid < 0 ? force[1] : 0), 0);
    assert.ok(Math.abs(floorLoadX - 7.5) < 0.75, `expected floor tangential load ~+7.5 N, got ${floorLoadX}`);
    assert.ok(Math.abs(floorLoadY + MASS * G) < 0.2, `expected floor normal load ~-${MASS * G} N, got ${floorLoadY}`);

    // Cold replay parity + breaking static friction past 9.81 N by t = 0.35 s:
    const slippedFrames = runWithLoad(0.35);
    const slippedReplay = runWithLoad(0.35);
    const slippedX: number = slippedFrames.at(-1)!.states.at(-1)!.rigids[0]!;
    assert.ok(slippedX > 0.01, `box past static friction must accelerate along +X, got ${slippedX} m`);
    assert.deepEqual(
      slippedFrames.at(-1)!.states.at(-1)!.rigids,
      slippedReplay.at(-1)!.states.at(-1)!.rigids,
      "cold replay must be bit-identical",
    );
  });

  test("Collect loose touch events in one pass over numeric pair groups", (): void => {
    // Verify N=8 and 2N=16 distinct solid pairs with repeated touches (4 per pair), unstated
    // assumed rules, reversed solid pairs (A,B) vs (B,A), coincident contacts, and N/2N lap
    // crossing pairs in one numeric pass (zero string-key rebuilds per touch or O(L^2) lap scans).
    for (const pairCount of [8, 16]) {
      const makeScenario = (forceScale: number) => {
        let solidPartReads: number = 0;
        let partFieldReads: number = 0;
        let lapPairReads: number = 0;

        const wrapPart = (raw: AutoMoviePhysicsLooseSimulation.IPart): AutoMoviePhysicsLooseSimulation.IPart => ({
          get body() {
            ++partFieldReads;
            return raw.body;
          },
          link: raw.link,
          loose: raw.loose,
        });
        const matterParts = Array.from({ length: pairCount }, (_, m) => ({ body: 0, link: null, loose: m }));
        const solidPartsRaw = Array.from({ length: pairCount }, (_, s) => ({ body: 1, link: s, loose: null }));
        const solidPartsWatched = solidPartsRaw.map(wrapPart);
        const unstatedRule = readLooseRule([], matterParts[0]!, solidPartsRaw[0]!, null, null, 0);
        const statedRule = { ...unstatedRule, statement: 11 };

        // 4 repeated touches per solid in interleaved order (coincident on k=0,2), plus a later
        // step repeating all pairs (must emit no duplicate touch events or assumed entries).
        const step1Touches = Array.from({ length: 4 * pairCount }, (_, i) => {
          const s: number = i % pairCount;
          const rep: number = Math.floor(i / pairCount);
          return {
            pair: { item: i, points: [0], solid: s, cord: 0, slot: i, rule: unstatedRule },
            depth: 0,
            anchor: [0, 0, 0] as const,
            strikes: false,
            slides: false,
            turns: false,
            normal: [0, 1, 0] as const,
            approach: [0, -1 - rep, 0] as const,
            load: {
              statement: -1,
              mover: 0,
              rigid: -1,
              force: [0, forceScale * (s + 1), 0] as const,
              point: [s * 0.1 + (rep === 2 ? 0 : rep * 0.01), 0, 0] as const,
            },
          };
        });
        const step2Touches = Array.from({ length: pairCount }, (_, s) => ({
          pair: { item: s, points: [0], solid: s, cord: 0, slot: s, rule: unstatedRule },
          depth: 0,
          anchor: [0, 0, 0] as const,
          strikes: false,
          slides: false,
          turns: false,
          normal: [0, 1, 0] as const,
          approach: [0, -2, 0] as const,
          load: {
            statement: -1,
            mover: 0,
            rigid: -1,
            force: [0, 5, 0] as const,
            point: [s * 0.1, 0, 0] as const,
          },
        }));
        // Reversed solid pair hits: (solid 0, solid 1) and (solid 1, solid 0) must stay distinct,
        // and coincident hits on (solid 0, solid 1) must sum into one event.
        const meetAB = { a: 0, b: 1, rule: statedRule };
        const meetBA = { a: 1, b: 0, rule: statedRule };
        const hits = [
          { meet: meetAB, depth: 0, sinks: 0, first: 0, force: [-3, 0, 0] as const, place: [0.5, 0, 0] as const, normal: [1, 0, 0] as const, approach: [-1, 0, 0] as const, spot: null as never, strikes: false, turns: false },
          { meet: meetAB, depth: 0, sinks: 0, first: 0, force: [-1, 0, 0] as const, place: [0.5, 0, 0] as const, normal: [1, 0, 0] as const, approach: [-1, 0, 0] as const, spot: null as never, strikes: false, turns: false },
          { meet: meetBA, depth: 0, sinks: 0, first: 0, force: [2, 0, 0] as const, place: [0.5, 0, 0] as const, normal: [-1, 0, 0] as const, approach: [1, 0, 0] as const, spot: null as never, strikes: false, turns: false },
        ];
        // N distinct loose-to-loose lap crossing pairs including self-contact (0, 0).
        const laps = Array.from({ length: pairCount }, (_, k) => {
          const first: number = k === 0 ? 0 : k - 1;
          const second: number = k === 0 ? 0 : k;
          const rawPair = { cross: { first, second, near: 0.01, rule: unstatedRule } };
          return {
            get pair() {
              ++lapPairReads;
              return rawPair;
            },
            place: [k * 0.1, 0.2, 0] as const,
            normal: [0, 1, 0] as const,
            approach: [0, -0.5, 0] as const,
            force: [0, 2, 0] as const,
          };
        });
        const fakeCase = {
          matters: matterParts.map((part) => ({ part })),
          movers: [],
          solids: solidPartsWatched.map((part) => ({
            get part() {
              ++solidPartReads;
              return part;
            },
          })),
          rigids: [],
          shifts: [],
          joints: [],
          unlinks: [],
          cords: [],
        } as unknown as ILooseCase;
        const frame = {
          cuts: [],
          cases: [fakeCase, fakeCase],
          steps: [
            {
              second: 0.1,
              length: 0.05,
              touches: step1Touches,
              laps,
              unlapped: [],
              hits,
              strikes: [],
              parted: [],
              dropped: [],
              snapped: [],
              loosened: [],
              freed: [],
              state: {},
            },
            {
              second: 0.2,
              length: 0.05,
              touches: step2Touches,
              laps: [],
              unlapped: [],
              hits: [],
              strikes: [],
              parted: [],
              dropped: [],
              snapped: [],
              loosened: [],
              freed: [],
              state: {},
            },
          ],
        } as unknown as ILooseFrame;
        return {
          fakeCase,
          frame,
          getCounts: () => ({ solidPartReads, partFieldReads, lapPairReads }),
        };
      };

      const cold = makeScenario(2);
      const coldRes = collectEvents(cold.fakeCase, [cold.frame]);
      const coldCounts = cold.getCounts();

      // Numeric pair grouping caches each distinct solid part once (<= pairCount reads, NOT 5*pairCount
      // or 10*pairCount from per-touch string keyOf + assume) and groups laps in one pass (<= pairCount).
      assert.ok(
        coldCounts.solidPartReads <= pairCount,
        `collectEvents N=${pairCount}: solidPartReads=${coldCounts.solidPartReads} exceeded cached bound ${pairCount}`,
      );
      assert.ok(
        coldCounts.partFieldReads <= pairCount,
        `collectEvents N=${pairCount}: partFieldReads=${coldCounts.partFieldReads} exceeded numeric-key bound ${pairCount}`,
      );
      assert.ok(
        coldCounts.lapPairReads <= pairCount,
        `collectLaps N=${pairCount}: lapPairReads=${coldCounts.lapPairReads} exceeded single-pass bound ${pairCount}`,
      );

      // Exact event count & order: pairCount touch impacts + 2 reversed hit impacts (AB, BA) + pairCount lap impacts.
      assert.equal(coldRes.events.length, 2 * pairCount + 2);
      for (let s: number = 0; s < pairCount; ++s) {
        const ev = coldRes.events[s]!;
        assert.equal(ev.second, 0.1);
        assert.equal(ev.a.loose, 0);
        assert.equal(ev.b?.link, s);
        // 4 touches * (2 * (s + 1)) N * 0.05 s = 0.4 * (s + 1) N*s.
        assert.ok(Math.abs(ev.impulse.y - 0.4 * (s + 1)) <= 1e-12);
      }
      // Reversed solid hits (0,1) and (1,0) remain distinct with summed coincident impulse on (0,1).
      const hitAB = coldRes.events[pairCount]!;
      const hitBA = coldRes.events[pairCount + 1]!;
      assert.deepEqual([hitAB.a.link, hitAB.b?.link], [0, 1]);
      assert.deepEqual([hitBA.a.link, hitBA.b?.link], [1, 0]);
      assert.ok(Math.abs(hitAB.impulse.x - 0.2) <= 1e-12);
      assert.ok(Math.abs(hitBA.impulse.x - -0.1) <= 1e-12);
      // Self-contact lap (0,0) and distinct laps (k-1, k) preserved in order.
      const selfLap = coldRes.events[pairCount + 2]!;
      assert.deepEqual([selfLap.a.loose, selfLap.b?.loose], [0, 0]);
      assert.ok(Math.abs(selfLap.impulse.y - 0.1) <= 1e-12);
      // Assumed pairs deduplicated across repeated steps: pairCount touch pairs + pairCount lap pairs.
      assert.equal(coldRes.assumed.length, 2 * pairCount);

      // Cold, repeated, edited, and undo parity.
      const repeated = makeScenario(2);
      const repeatedRes = collectEvents(repeated.fakeCase, [repeated.frame]);
      const edited = makeScenario(3);
      const editedRes = collectEvents(edited.fakeCase, [edited.frame]);
      const undone = makeScenario(2);
      const undoneRes = collectEvents(undone.fakeCase, [undone.frame]);
      assert.deepEqual(coldRes, repeatedRes);
      assert.deepEqual(coldRes, undoneRes);
      assert.ok(Math.abs(editedRes.events[0]!.impulse.y - 0.6) <= 1e-12);

      // Zero work for unused optional products: empty step reads zero solid parts.
      const empty = makeScenario(2);
      const emptyFrame = {
        cuts: [],
        cases: [empty.fakeCase],
        steps: [{
          second: 0.1, length: 0.05, touches: [], laps: [], unlapped: [], hits: [], strikes: [],
          parted: [], dropped: [], snapped: [], loosened: [], freed: [], state: {},
        }],
      } as unknown as ILooseFrame;
      const emptyRes = collectEvents(empty.fakeCase, [emptyFrame]);
      assert.deepEqual(emptyRes, { events: [], assumed: [] });
      assert.deepEqual(empty.getCounts(), { solidPartReads: 0, partFieldReads: 0, lapPairReads: 0 });
    }
  });

  function waveInputs() {
    const ball = { kind: "sphere", id: "float", material: "wood", radius: 0.1, transform: { position: zero, rotation: still } } as const;
    const flatCurve = (kind: IAutoMovieStagedCurve["kind"], vals: readonly number[]): IAutoMovieStagedCurve =>
      curve(kind, [0, 2], [vals.map((v) => [v, 0] as const)]);
    const worldFrame = {
      type: "moves" as const,
      move: { place: flatCurve("place", [0, 0, 0]), attitude: flatCurve("attitude", [0, 0, 0, 1]) },
    };
    const cordBody = (bodyId: number): AutoMoviePhysicsLooseSimulation.IProps["bodies"][number] => ({
      body: bodyId,
      loose: [0],
      pieces: {
        body: bodyId,
        interval: { start: 0, end: 2 },
        place: flatCurve("place", [0, 0, 0]),
        attitude: flatCurve("attitude", [0, 0, 0, 1]),
        holder: -1,
        coordinates: [],
        still: new Float64Array(0),
      },
      shape: [],
      rig: {
        rig: {
          type: "rig",
          id: `cord-${bodyId}`,
          materials: [{ id: "hemp" }],
          links: [{ id: "root", mass: null, solids: [] }],
          loose: [{
            id: "rope",
            type: "cord",
            closed: false,
            radius: 0.01,
            density: 100,
            stretch: null,
            bend: 0,
            twist: 0,
            damping: 0,
            material: "hemp",
            rest: Float64Array.of(0, 1, 0, 0, 0.5, 0),
            fixed: [{ link: "root", points: Uint32Array.of(0) }],
          }],
        },
        digest: `cord-${bodyId}`,
        links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
        coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
      },
    });
    const rigidBody = (bodyId: number): AutoMoviePhysicsLooseSimulation.IProps["bodies"][number] => ({
      body: bodyId,
      loose: [],
      pieces: null,
      shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.01, 0.01, 0.01, 0, 0, 0), inner: zero }],
      rig: {
        rig: {
          type: "rig",
          id: `rigid-${bodyId}`,
          materials: [],
          links: [{
            id: "root",
            solids: [ball],
            mass: { mass: 2, centre: zero, moments: { x: 0.01, y: 0.01, z: 0.01 }, products: zero },
            flow: { drag: 0.5, settles: 0.5 },
          }],
        },
        digest: `rigid-${bodyId}`,
        links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
        coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
      },
    });
    const makeProps = (
      bodies: AutoMoviePhysicsLooseSimulation.IProps["bodies"],
      laws: AutoMoviePhysicsLooseSimulation.IProps["laws"],
    ): AutoMoviePhysicsLooseSimulation.IProps => ({
      bodies,
      led: [],
      holds: [],
      contacts: [],
      changes: [],
      laws,
      gravity: { x: 0, y: -9.80665, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 2 },
      start: [],
      most: 1000,
    });
    const seaLaw = (statement: number, choppiness: number, on: readonly number[] = [0]) => ({
      statement,
      during: { start: 0, end: 2 },
      size: null,
      type: "fluid" as const,
      on,
      surface: worldFrame,
      bounded: true,
      density: 1000,
      viscosity: 0.001,
      flow: zero,
      waves: {
        type: "sea" as const,
        seed: "loose-wind",
        level: 0,
        wind: { x: 0, y: 0, z: 12 },
        shortest: 0.3,
        count: 16,
        choppiness,
      },
    });

    return { makeProps, cordBody, rigidBody, seaLaw };
  }

  test.each([8, 16])("finite water excludes dry loose points and cord pieces before %i wave reads", (count) => {
    const { makeProps, cordBody, seaLaw } = waveInputs();
    const volume = { bedY: -1, outline: [
      { x: -1, y: -1 }, { x: 1, y: -1 }, { x: 1, y: 1 }, { x: -1, y: 1 },
    ] };
    const fluid = { ...seaLaw(7, 0.5), volume };
    const one = prepareLoose(createFindingReport("prepareLoose"), makeProps([cordBody(0)], [fluid]));
    const lag = prepareLag(one);
    const { point } = lag.points[0]!;
    const active = one.laws[0]!;
    const wave = active.wave;
    assert.ok(wave);
    let reads = 0;
    const counted = { ...one, laws: [{ ...active,
      wave(second: number, place: readonly number[], frame: Float64Array) {
        ++reads;
        wave(second, place, frame);
      },
    }] };
    const speeds = new Float64Array(one.rest.length);
    const state = new Float64Array(0);
    let wet = 0;
    for (let i = 0; i < count; ++i) {
      const x = i % 2 === 0 ? 2 : 0;
      const y = i % 2 === 0 ? -0.5 : -2;
      const places = Float64Array.of(x, y, 0, x, y, 0.25);
      wet += readWetting(counted, places, state, 0).length;
      const force = pullPoints(counted, lag, places, speeds, 0, "right");
      if (force[3 * point + 1] !== one.props.gravity.y) ++wet;
    }
    assert.deepEqual({ reads, wet }, { reads: 0, wet: 0 });
    const crossing = readWetting(counted, Float64Array.of(0, -1.5, 0, 0, -0.5, 0), state, 0);
    assert.equal(crossing[0]!.share, 0.5);
    assert.equal(reads, 1);
  });

  test.each([8, 16])("shares one displaced surface for wetting and flow across %i wave probes", (count) => {
    const { makeProps, cordBody, seaLaw } = waveInputs();
    const fluid = seaLaw(7, 0.5);
    const gravity = 9.80665;
    const reads: number[] = [];
    for (const waves of [
      { ...fluid.waves, count },
      { type: "gerstner" as const, waves: [{
        direction: { x: 1, y: 0, z: 0 }, length: 2, amplitude: 0.125, steepness: 0.5,
      }] },
    ]) {
      for (const level of [0, 0.375, 0]) {
        const law = {
          ...fluid, waves: { ...waves, level },
          surface: { ...fluid.surface, move: {
            ...fluid.surface.move, place: curve("place", [0, 2], [[[0, 0], [1, 0], [0, 0]]]),
          } },
        };
        const one = prepareLoose(createFindingReport("prepareLoose"), makeProps([cordBody(0)], [law]));
        const lag = prepareLag(one);
        assert.equal(lag.points.length, 1);
        const { point, faces, takes } = lag.points[0]!;
        const active = one.laws[0]!;
        const wave = active.wave;
        assert.ok(wave);
        let samples = 0;
        const counted = { ...one, laws: [{
          ...active, wave: (second: number, place: readonly number[], frame: Float64Array) => {
            ++samples;
            wave(second, place, frame);
          },
        }] };
        const prepared = AutoMoviePhysicsFluidWaves.prepareWater({
          id: "pool", height: 1, depth: 2, waves: law.waves,
          outline: { type: "polygon", vertices: [
            { x: 0, z: -1 }, { x: 4, z: -1 }, { x: 4, z: 1 }, { x: 0, z: 1 },
          ] },
          grade: { cut: 0.5, fill: 0.5 }, finish: { color: "#1E6091", material: "water" },
        }, gravity);
        assert.ok(prepared.success);
        const places = one.rest.slice();
        const speeds = new Float64Array(places.length);
        for (let i = 0; i < count; ++i) {
          const x = 4 * i / (count - 1);
          const second = i % 2 === 0 ? 0 : 0.625;
          const { height, velocity } = prepared.value.at(x, 0, second);
          const speed = Math.hypot(velocity.x, velocity.y, velocity.z);
          const drag = law.density * faces * speed;
          for (const wet of [false, true]) {
            places.set([x, height + (wet ? -0.001 : 0.001), 0], 3 * point);
            const pull = pullPoints(counted, lag, places, speeds, second, "right");
            const expected = wet ? [
              drag * velocity.x, drag * velocity.y + (law.density * takes - 1) * gravity,
              drag * velocity.z,
            ] : [0, -gravity, 0];
            for (let axis = 0; axis < 3; ++axis)
              assert.ok(Math.abs(pull[3 * point + axis]! - expected[axis]!) < 1e-12);
          }
        }
        reads.push(samples);
      }
    }
    assert.deepEqual(reads, Array(6).fill(2 * count));
  });

  test("prepareLoose propagates successful wind-limiting sea warnings on moving point matter and deduplicates mixed-body findings", (): void => {
    const { makeProps, cordBody, rigidBody, seaLaw } = waveInputs();
    // 1. Isolated moving point-matter path (zero free rigids -> exercises prepareLoose.ts directly):
    //    two wind-limited statements produce two distinct prepareLoose severity:"warning" findings,
    //    leave report.left untouched, and bind active wave frames on both point-matter laws.
    const rLimited = createFindingReport("prepareLoose");
    const cLimited = prepareLoose(rLimited, makeProps([cordBody(0)], [seaLaw(7, 1), seaLaw(11, 1)]));
    assert.equal(cLimited.rigids.length, 0);
    assert.equal(cLimited.laws.length, 2);
    assert.ok(cLimited.laws.every((l) => l.wave !== null));
    const windWarnings = rLimited.findings.filter(
      (f) => f.producer === "prepareLoose" && f.severity === "warning" && f.kind === "range" && f.reason.includes("fold over"),
    );
    assert.equal(windWarnings.length, 2);
    assert.ok(windWarnings.some((f) => f.reason.includes("Statement 7")));
    assert.ok(windWarnings.some((f) => f.reason.includes("Statement 11")));
    assert.equal(rLimited.left.has(7), false);
    assert.equal(rLimited.left.has(11), false);

    // 2. Positive no-fold control (choppiness: 0.01) binds an active wave with zero fold warnings.
    const rCalm = createFindingReport("prepareLoose");
    const cCalm = prepareLoose(rCalm, makeProps([cordBody(0)], [seaLaw(7, 0.01)]));
    assert.equal(cCalm.laws.length, 1);
    assert.ok(cCalm.laws[0]!.wave !== null);
    assert.equal(
      rCalm.findings.filter((f) => f.reason.includes("fold over")).length,
      0,
    );

    // 3. Unreachable fluid law (on: [99]) binds no law and emits zero wave warnings.
    const rUnreach = createFindingReport("prepareLoose");
    const cUnreach = prepareLoose(rUnreach, makeProps([cordBody(0)], [seaLaw(7, 1, [99])]));
    assert.equal(cUnreach.laws.length, 0);
    assert.equal(rUnreach.findings.length, 0);

    // 4. Invalid/refused sea (choppiness: 2 > 1) emits a prepareLoose error, marks report.left,
    //    and leaves the point-matter law with wave === null.
    const rRefused = createFindingReport("prepareLoose");
    const cRefused = prepareLoose(rRefused, makeProps([cordBody(0)], [seaLaw(9, 2)]));
    assert.equal(cRefused.laws.length, 1);
    assert.equal(cRefused.laws[0]!.wave, null);
    assert.ok(
      rRefused.findings.some((f) => f.producer === "prepareLoose" && f.severity === "error" && f.kind === "range"),
    );
    assert.equal(rRefused.left.has(9), true);

    // 5. Mixed-body control (two free rigid bodies + moving point-matter cord under the same
    //    fluid statement): prepares the sea strictly once across all bodies and emits one finding.
    let singleSeaReads: number = 0;
    const countedSea = (
      statement: number,
      choppiness: number,
      on: readonly number[],
      onCountRead: () => void,
    ) => {
      const base = seaLaw(statement, choppiness, on);
      return {
        ...base,
        waves: {
          ...base.waves,
          get count(): number {
            onCountRead();
            return 16;
          },
        },
      };
    };
    prepareLoose(
      createFindingReport("prepareLoose"),
      makeProps([cordBody(0)], [countedSea(7, 1, [0], () => { ++singleSeaReads; })]),
    );
    let mixedSeaReads: number = 0;
    const rMixed = createFindingReport("prepareLoose");
    const cMixed = prepareLoose(
      rMixed,
      makeProps(
        [rigidBody(0), rigidBody(1), cordBody(2)],
        [countedSea(7, 1, [0, 1, 2], () => { ++mixedSeaReads; })],
      ),
    );
    assert.equal(cMixed.rigids.length, 2);
    assert.equal(cMixed.laws.length, 1);
    assert.ok(cMixed.laws[0]!.wave !== null);
    assert.equal(mixedSeaReads, singleSeaReads, "mixed-body sea must be prepared strictly once");
    assert.equal(
      rMixed.findings.filter((f) => f.severity === "warning" && f.kind === "range" && f.reason.includes("Statement 7")).length,
      1,
    );
    assert.equal(rMixed.left.has(7), false);

    const rMixedRefused = createFindingReport("prepareLoose");
    const cMixedRefused = prepareLoose(rMixedRefused, makeProps([rigidBody(0), cordBody(1)], [seaLaw(9, 2, [0, 1])]));
    assert.equal(cMixedRefused.laws.length, 1);
    assert.equal(cMixedRefused.laws[0]!.wave, null);
    assert.equal(
      rMixedRefused.findings.filter((f) => f.severity === "error" && f.kind === "range" && f.reason.includes("statement 9")).length,
      1,
    );
    assert.equal(rMixedRefused.left.has(9), true);

    // 6. Wet-cord midpoint surface reuse control: readWetting evaluates the wave surface
    //    strictly once per submerged cord piece (reusing it in readFluid instead of evaluating twice).
    const cWetBase = prepareLoose(createFindingReport("prepareLoose"), makeProps([cordBody(0)], [seaLaw(7, 0.01)]));
    const origWave = cWetBase.laws[0]!.wave!;
    let waveCalls: number = 0;
    const countedCase = {
      ...cWetBase,
      laws: [{
        ...cWetBase.laws[0]!,
        wave: (second: number, place: readonly number[], frame: Float64Array): void => {
          ++waveCalls;
          origWave(second, place, frame);
        },
      }],
    };
    const submergedPlaces = Float64Array.of(0, -1, 0, 0, -1.5, 0);
    const wetted = readWetting(countedCase, submergedPlaces, new Float64Array(0), 0);
    assert.equal(wetted.length, 1);
    assert.equal(wetted[0]!.share, 1);
    assert.equal(waveCalls, 1, "readWetting + readFluid must evaluate the cord midpoint surface once");
  });
});
