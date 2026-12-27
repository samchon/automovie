import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createFindingReport } from "../findings/createFindingReport";
import type { ILooseFrame } from "./ILooseFrame";
import { prepareLoose } from "./prepareLoose";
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
});
