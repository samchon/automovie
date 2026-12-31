import { nclose } from "@automovie/config";
import type { IAutoMovieSurfaceDetail } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { planSurfaceDetail } from "./planSurfaceDetail";

const LEVELS: readonly IAutoMovieSurfaceDetail.ILevel[] = [
  { id: "full", drift: 0 }, { id: "half", drift: 0.004 }, { id: "far", drift: 0.02 },
];
const settings: IAutoMovieSurfaceDetail = {
  pixels: 1, lookahead: 0.5, promotions: 8, demotion: { seconds: 0.5, share: 0.5 },
};
/** A right angle of view, so that one metre at depth `d` takes `500 / d` pixels. */
const camera: IAutoMovieSurfaceDetail.ICamera = {
  camera: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  fovY: 90, aspect: 1, near: 0.1, far: 1000, height: 1000,
};
const RADIUS: number = 1;
/** A surface whose nearest place is at a depth. */
function at(id: string, depth: number, change: Partial<IAutoMovieSurfaceDetail.IItem> = {}): IAutoMovieSurfaceDetail.IItem {
  return { id, levels: LEVELS, sphere: { center: { x: 0, y: 0, z: -depth - RADIUS }, radius: RADIUS }, ...change };
}

/** Plan frames of a tenth of a second one after the other. */
function run(frames: readonly (readonly IAutoMovieSurfaceDetail.IItem[])[], change: Partial<IAutoMovieSurfaceDetail> = {}): IAutoMovieSurfaceDetail.IPlan[] {
  const plans: IAutoMovieSurfaceDetail.IPlan[] = [];
  for (const items of frames)
    plans.push(planSurfaceDetail({ ...settings, ...change }, {
      camera, items, previous: plans.at(-1)?.state ?? null, elapsed: plans.length ? 0.1 : 0,
    }));
  return plans;
}
function levels(plans: readonly IAutoMovieSurfaceDetail.IPlan[], item: number = 0): number[] {
  return plans.map(({ items }) => items[item]!.level);
}

describe("planSurfaceDetail", () => {
  it("takes the coarsest level whose error stays within the pixels", () => {
    // 0.004 m covers one pixel at 2 m, and 0.02 m at 10 m.
    for (const [depth, level] of [[1.9, 0], [2.1, 1], [9.9, 1], [10.1, 2]] as const) {
      const [plan] = run([[at("flag", depth)]]);
      const [choice] = plan!.items;
      assert.equal(choice!.level, level, `${depth}`);
      assert.ok(choice!.visible && choice!.errorPixels <= 1);
      assert.ok(nclose(choice!.projectedPixels, 2 * 500 / (depth + RADIUS), 1e-9));
    }
  });

  it("reads the delivered window and a higher picture as a larger show", () => {
    const level = (change: Partial<IAutoMovieSurfaceDetail.ICamera>): number =>
      planSurfaceDetail(settings, {
        camera: { ...camera, ...change }, items: [at("flag", 3)], previous: null, elapsed: 0,
      }).items[0]!.level;
    assert.equal(level({}), 1);
    assert.equal(level({ height: 2000 }), 0);
    assert.equal(level({ crop: { left: 0.25, right: 0.75, top: 0.25, bottom: 0.75 } }), 0);
  });

  it("draws a surface with one level or none as it is", () => {
    const plans = run([500, 3, 500].map((depth) => [
      at("hero", depth, { levels: LEVELS.slice(0, 1) }), at("stone", depth, { levels: [] }), at("extra", depth),
    ]));
    assert.deepEqual([levels(plans, 0), levels(plans, 1)], [[0, 0, 0], [0, 0, 0]]);
    assert.equal(plans[0]!.items[1]!.errorPixels, 0);
    assert.equal(plans[0]!.items[2]!.level, 2);
  });

  it("raises an approaching surface before its error reaches the limit", () => {
    // Four metres per second. The coarser level would reach the limit at 10 m.
    const depths: number[] = Array.from({ length: 8 }, (_, i) => 12.9 - 0.4 * i);
    const plans = run(depths.map((depth) => [at("flag", depth)]));
    const first: number = levels(plans).indexOf(1);
    assert.ok(first > 0 && depths[first]! > 10, `${depths[first]}`);
    for (const { items } of plans) assert.ok(items[0]!.errorPixels <= 1);
  });

  it("does not change back and forth at the limit, and comes down one level at a time after the delay", () => {
    const shaking = levels(run(Array.from({ length: 40 }, (_, i) => [at("flag", 10 + (i % 2 ? 0.1 : -0.1))])));
    assert.deepEqual([...new Set(shaking)], [1]);

    const leaving = levels(run(Array.from({ length: 20 }, (_, i) => [at("flag", i ? 100 : 1)]), { lookahead: 0 }));
    const [half, far] = [leaving.indexOf(1), leaving.indexOf(2)];
    assert.ok(half >= 5 && far >= half + 5, `${half} ${far}`);
    assert.deepEqual(leaving, [...leaving].sort((a, b) => a - b));
  });

  it("spends few promotions on the largest error first, whatever the order", () => {
    const far = [at("flag", 100), at("rope", 100)];
    const near = [at("flag", 1.5), at("rope", 0.5)];
    const change = { promotions: 1, lookahead: 0 };
    const plans = run([far, near, near], change);
    assert.deepEqual(plans.map(({ items }) => items.map(({ level }) => level)), [[2, 2], [2, 0], [0, 0]]);
    const turned = run([[...far].reverse(), [...near].reverse(), [...near].reverse()], change);
    assert.deepEqual(turned.map(({ state }) => state), plans.map(({ state }) => state));
  });

  it("leaves the coarsest level to a surface beside the picture, and sees one that is about to enter", () => {
    const beside = (x: number): IAutoMovieSurfaceDetail.IItem =>
      at("flag", 0, { sphere: { center: { x, y: 0, z: -4 }, radius: RADIUS } });
    const [away] = run([[beside(8)]]);
    assert.deepEqual([away!.items[0]!.visible, away!.items[0]!.level], [false, 2]);
    // Half a metre per frame takes it into the picture within the lookahead.
    const entering = run([[beside(8)], [beside(7.5)]]);
    assert.deepEqual(entering.map(({ items }) => items[0]!.visible), [false, true]);
    // A sphere holds what lies down as it holds what stands, up to the side of the view.
    assert.deepEqual([5, 5.6].map((x) => run([[beside(x)]])[0]!.items[0]!.visible), [true, false]);
  });

  for (const count of [16, 32])
  it(`reads only the adjacent level for demotion after selecting among ${count} levels`, () => {
    let driftReads: number = 0;
    const manyLevels: readonly IAutoMovieSurfaceDetail.ILevel[] = Array.from({ length: count }, (_, i) => ({
      id: `lod-${i}`,
      get drift(): number {
        ++driftReads;
        return i * 0.005;
      },
    }));
    const item = (depth: number): IAutoMovieSurfaceDetail.IItem => at("flag", depth, { levels: manyLevels });
    const first = planSurfaceDetail(settings, {
      camera, items: [item(1)], previous: null, elapsed: 0,
    });
    assert.equal(first.items[0]!.level, 0);

    // Stay near level 0 so no promotion occurs and demotion must be tested.
    driftReads = 0;
    const second = planSurfaceDetail(settings, {
      camera, items: [item(1.1)], previous: first.state, elapsed: 0.1,
    });
    assert.equal(second.items[0]!.level, 0);
    // One selection scan, at most one demotion check and the reported error.
    assert.ok(driftReads <= count + 1, `${driftReads} reads for ${count} levels`);
  });
});
