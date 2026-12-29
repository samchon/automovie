import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { createFindingReport } from "../findings/createFindingReport";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseFrame } from "./ILooseFrame";
import { collectEvents } from "./collectEvents";
import { prepareLoose } from "./prepareLoose";
import { readLooseRule } from "./readLooseRule";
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
});
