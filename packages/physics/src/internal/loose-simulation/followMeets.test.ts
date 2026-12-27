import type { IAutoMovieResolvedRig, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createFindingReport } from "../findings/createFindingReport";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseMeet } from "./ILooseMeet";
import type { ILooseSearch } from "./ILooseSearch";
import { createState } from "./createState";
import { followMeets } from "./followMeets";
import { layStart } from "./layStart";
import { placeLooseLinks } from "./placeLooseLinks";
import { prepareLoose } from "./prepareLoose";
import { prepareSpan } from "./prepareSpan";
import { readMeetGaps } from "./readMeetGaps";
import { readMeets } from "./readMeets";
import { stepFrame } from "./stepFrame";

const ZERO = { x: 0, y: 0, z: 0 } as const;
const STILL = { x: 0, y: 0, z: 0, w: 1 } as const;

function stay(kind: IAutoMovieStagedCurve["kind"], values: readonly number[]): IAutoMovieStagedCurve {
  return {
    kind,
    width: values.length as 3 | 4,
    times: Float64Array.of(0, 100),
    coefficients: Float64Array.from(values.flatMap((value) => [value, 0, 0, 0])),
  };
}

/** A box of 0.2 m that stands on a floor, with a count of the pairs whose distance is searched. */
function standBox(): { readonly one: ILooseCase; readonly count: { searched: number }; readonly state: ReturnType<typeof createState> } {
  const material = { id: "stone", friction: 0.5, restitution: 0 };
  const rig: IAutoMovieResolvedRig = {
    rig: {
      type: "rig",
      id: "box",
      links: [{
        id: "root",
        mass: { mass: 1, centre: ZERO, moments: { x: 0.01, y: 0.01, z: 0.01 }, products: ZERO },
        solids: [{ kind: "box", id: "box", material: "stone", halfExtents: { x: 0.1, y: 0.1, z: 0.1 }, transform: { position: ZERO, rotation: STILL } }],
      }],
      materials: [material],
      loose: [],
    },
    digest: "box",
    links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
    coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [],
    mass: 1,
  };
  const prepared: ILooseCase = prepareLoose(createFindingReport("followMeets"), {
    bodies: [{ body: 0, rig, loose: [], shape: [{ second: 0, centre: ZERO, inertia: Float64Array.of(0.01, 0.01, 0.01, 0, 0, 0), inner: ZERO }], pieces: null }],
    led: [{
      body: 1,
      link: 0,
      solid: { kind: "box", id: "floor", material: "stone", halfExtents: { x: 1, y: 0.1, z: 1 }, transform: { position: { x: 0, y: -0.1, z: 0 }, rotation: STILL } },
      material,
      move: { place: stay("place", [0, 0, 0]), attitude: stay("attitude", [0, 0, 0, 1]) },
    }],
    holds: [], contacts: [], changes: [], laws: [],
    gravity: { x: 0, y: -9.81, z: 0 },
    tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
    interval: { start: 0, end: 1 },
    start: [],
    most: 1e9,
  });
  const count = { searched: 0 };
  const one: ILooseCase = {
    ...prepared,
    clearance: {
      ...prepared.clearance!,
      readBatch: (pairs, places, near) => {
        count.searched += pairs.length;
        return prepared.clearance!.readBatch(pairs, places, near);
      },
    },
  };
  const laid = createState(one, layStart(one, 0), 0, one.rest);
  const rigids: Float64Array = laid.rigids.slice();
  rigids[1] = 0.1;
  return { one, count, state: { ...laid, rigids } };
}

test("a box that stands still is searched against its floor once for all steps of a frame", (): void => {
  const { one, count, state } = standBox();
  const frame = stepFrame(one, prepareSpan(one, 0, 1, state), state, 0, 1 / 30, false, { left: 1e9 });
  assert.ok(frame && frame.fault === null);
  assert.ok(Math.abs(frame.state.rigids[1]! - 0.1) <= one.distance, `it stands at ${frame.state.rigids[1]} m`);
  assert.equal(count.searched, 1);
});

test("the points of a box that hardly moves follow it as near as a new search finds them, and a farther way is searched anew", (): void => {
  const { one, count, state } = standBox();
  const meets: readonly ILooseMeet[] = prepareSpan(one, 0, 1, state).meets;
  const searched: Map<ILooseMeet, ILooseSearch> = new Map();
  const place = (x: number, y: number, tilt: number): Float64Array => {
    const rigids: Float64Array = state.rigids.slice();
    rigids.set([x, 0.1 + y, 0, 0, 0, Math.sin(tilt / 2), Math.cos(tilt / 2)]);
    return placeLooseLinks(one, state.places, rigids, 0);
  };
  followMeets(one, searched, meets, place(0, 0, 0), []);
  assert.equal(count.searched, 1);
  const near: Float64Array = place(1e-4, -5e-5, 1e-4);
  const [followed] = followMeets(one, searched, meets, near, []);
  assert.equal(count.searched, 1);
  const [found] = readMeets(one, readMeetGaps(one, meets, near), near, []);
  assert.equal(followed!.contacts.length, 4);
  for (const contact of followed!.contacts) {
    const same = found!.contacts.find(({ id }) => id === contact.id);
    assert.ok(same && Math.abs(same.depth - contact.depth) <= one.distance / 1024, `${contact.id}: ${contact.depth} m instead of ${same?.depth}`);
  }
  assert.ok(Math.abs(followed!.gap - found!.gap) <= one.distance / 16, `${followed!.gap} m instead of ${found!.gap}`);
  const before: number = count.searched;
  followMeets(one, searched, meets, place(1e-3, 0, 0), []);
  assert.equal(count.searched, before + 1);
});
