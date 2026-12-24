import type { IAutoMovieResolvedRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ILooseBound } from "./ILooseBound";
import type { ILoosePose } from "./ILoosePose";
import type { ILooseTies } from "./ILooseTies";
import { followTies } from "./followTies";
import { listBounds } from "./listBounds";
import { listTied } from "./listTied";

describe("Ties that engage, let go and go one way between loose coordinates", (): void => {
  const free = { of: "one", axis: "x", link: 0, unit: "m", least: -Infinity, most: Infinity, rest: 0, by: null } as const;
  /** Slides without joints whose couplings all push as bounds. */
  function poseOf(couplings: readonly IAutoMovieResolvedRig.ICoupling[], count: number): ILoosePose {
    return {
      rig: {
        rig: { type: "rig", id: "one", location: { file: "ties.ts", line: 1, column: 1 }, links: [{ id: "root", solids: [], mass: null }] },
        digest: "one", links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
        coordinates: Array.from({ length: count }, () => ({ ...free, motion: "channel" })) as unknown as IAutoMovieResolvedRig["coordinates"],
        sites: [], shares: [], couplings, ends: [], carriers: [], symmetries: [], mass: null,
      },
      numbers: Int32Array.from({ length: count }, (_, k) => k), units: new Float64Array(count).fill(1), still: new Float64Array(count), led: [],
      slack: [...couplings.keys()],
    };
  }
  function follow(pose: ILoosePose, before: readonly ILooseTies[] | null, values: readonly number[]): readonly ILooseTies[] {
    return followTies({ poses: [pose], distance: 0.001, angle: 0.01 }, before, Float64Array.from(values), 0);
  }
  function past(pose: ILoosePose, [ties]: readonly ILooseTies[], values: readonly number[]): readonly ILooseBound[] {
    // A slide of a channel has no range of a joint, so only the ties are read.
    return listBounds({ ...pose, rig: { ...pose.rig, coordinates: [] } }, Float64Array.from(values), new Float64Array(values.length), ties.rig);
  }

  test("a clutch takes the difference that it finds, and lets go of it", (): void => {
    const pose: ILoosePose = poseOf([{ type: "sum", coordinates: Int32Array.of(0, 1), factors: Float64Array.of(1, -1), least: 0, most: 0, engaged: true, while: [{ coordinate: 2, least: 1, most: 2 }] }], 3);
    const open = follow(pose, null, [5, 1, 0]);
    assert.equal(past(pose, open, [5, 1, 0]).length, 0);
    const shut = follow(pose, open, [5, 1, 1.5]);
    assert.equal(past(pose, shut, [5, 1, 1.5])[0].past, 0);
    assert.ok(Math.abs(past(pose, shut, [5.2, 1, 1.5])[0].past - 0.2) < 1e-12);
    assert.equal(follow(pose, shut, [5, 1, 1.5])[0], shut[0]);
    assert.equal(past(pose, follow(pose, shut, [5.2, 1, 0]), [5.2, 1, 0]).length, 0);
  });

  test("a ratchet holds the tooth that it passed, and a latch holds its coordinate against a drive", (): void => {
    const ratchet: ILoosePose = poseOf([{ type: "sum", coordinates: Int32Array.of(0), factors: Float64Array.of(1), least: -Infinity, most: Infinity, oneWay: { sign: 1, pitch: 0.1 } }], 1);
    const gone = follow(ratchet, follow(ratchet, null, [0]), [0.25]);
    assert.equal(past(ratchet, gone, [0.25]).length, 0);
    assert.ok(Math.abs(past(ratchet, gone, [0.15])[0].past - 0.05) < 1e-12);

    const latch: ILoosePose = poseOf([{ type: "latch", locked: 0, by: 1, least: 1, most: 2 }], 2);
    assert.deepEqual(listTied(latch, follow(latch, null, [3, 0])[0]), [0]);
    assert.deepEqual(listTied(latch, follow(latch, null, [3, 1])[0]), []);
  });
});
