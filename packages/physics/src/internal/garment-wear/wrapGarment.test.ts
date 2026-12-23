import type { AutoMovieHumanoidBone, IAutoMovieGarmentCut, IAutoMovieGarmentTopology, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { placeGarment } from "./placeGarment";
import { prepareGarmentDistance } from "./prepareGarmentDistance";
import { wrapGarment } from "./wrapGarment";

type Point = [x: number, y: number, z: number];
type Placement = IAutoMovieGarmentCut.IPlacement;

/** A closed tube around a line, elliptic by the radii along two directions. */
function tube(from: Point, to: Point, [u, v]: readonly [Point, Point], sides: number = 24, rings: number = 16): { positions: number[]; indices: number[] } {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let row: number = 0; row <= rings; ++row)
    for (let i: number = 0; i < sides; ++i) {
      const angle: number = 2 * Math.PI * i / sides;
      for (let k: number = 0; k < 3; ++k)
        positions.push(from[k]! + (to[k]! - from[k]!) * row / rings + u[k]! * Math.cos(angle) + v[k]! * Math.sin(angle));
      if (row === rings) continue;
      const [a, b] = [row * sides + i, row * sides + (i + 1) % sides];
      indices.push(a, b, a + sides, b, b + sides, a + sides);
    }
  const base: number = positions.length / 3;
  positions.push(...from, ...to);
  for (let i: number = 0; i < sides; ++i) {
    const next: number = (i + 1) % sides;
    indices.push(base, next, i, base + 1, rings * sides + i, rings * sides + next);
  }
  return { positions, indices };
}

/** A figure of round parts that looks along Z, its left toward X, with the shoulders at the origin's height. */
const body = (() => {
  const upright = (x: number, low: number, high: number, wide: number, deep: number) =>
    tube([x, low, 0], [x, high, 0], [[0, 0, deep], [wide, 0, 0]]);
  const parts = [
    upright(0, -1, -0.03, 0.15, 0.1), upright(0, -0.05, 0.12, 0.05, 0.05), upright(0, 0.1, 0.28, 0.08, 0.09),
    ...[1, -1].flatMap((side) => [
      upright(side * 0.09, -1.8, -0.97, 0.06, 0.07),
      tube([side * 0.13, -0.05, 0], [side * 0.7, -0.05, 0], side > 0 ? [[0, 0.04, 0], [0, 0, 0.04]] : [[0, 0, 0.04], [0, 0.04, 0]]),
    ]),
  ];
  const positions: number[] = [];
  const indices: number[] = [];
  for (const part of parts) {
    const base: number = positions.length / 3;
    positions.push(...part.positions);
    indices.push(...part.indices.map((i) => i + base));
  }
  const both = (name: string, x: number, y: number): [string, IAutoMovieVector3][] =>
    [["left", x], ["right", -x]].map(([side, at]) => [`${side}${name}`, { x: at as number, y, z: 0 }]);
  const joints = Object.fromEntries([
    ["neck", { x: 0, y: 0, z: 0 }], ["head", { x: 0, y: 0.12, z: 0 }],
    ...both("UpperArm", 0.17, -0.05), ...both("LowerArm", 0.42, -0.05), ...both("Hand", 0.68, -0.05),
    ...both("UpperLeg", 0.09, -0.95), ...both("LowerLeg", 0.09, -1.35), ...both("Foot", 0.09, -1.75),
  ]) as Partial<Record<AutoMovieHumanoidBone, IAutoMovieVector3>>;
  return { positions, indices, joints };
})();

/** A garment under construction from pieces whose vertices form a net. */
class Cloth {
  readonly flat: { x: number; y: number }[] = [];
  readonly panels: string[] = [];
  readonly indices: number[] = [];
  readonly pairs: [string, number[], number[]][] = [];
  readonly placements: Record<string, Placement> = {};

  /** Add a piece by its rows from bottom to top. Returns its draw vertices the same way. */
  piece(id: string, rows: readonly (readonly { x: number; y: number }[])[], placement: Partial<Placement> & Pick<Placement, "translation">): number[][] {
    this.placements[id] = { pivot: { x: 0, y: 0 }, turn: { y: 0, z: 0 }, ...placement };
    const net: number[][] = rows.map((row) => row.map((point) => {
      this.panels.push(id);
      return this.flat.push(point) - 1;
    }));
    // Counterclockwise in the chart, whichever way its rows run.
    const out: boolean = rows[0]!.at(-1)!.x > rows[0]![0]!.x === rows.at(-1)![0]!.y > rows[0]![0]!.y;
    for (let r: number = 1; r < net.length; ++r) for (let c: number = 1; c < net[r]!.length; ++c) {
      const [a, b, d, e] = [net[r - 1]![c - 1]!, net[r - 1]![c]!, net[r]![c - 1]!, net[r]![c]!];
      this.indices.push(...out ? [a, b, d, b, e, d] : [a, d, b, b, d, e]);
    }
    return net;
  }
  sew(id: string, a: readonly number[], b: readonly number[]): void {
    this.pairs.push([id, [...a], [...b]]);
  }
  /** Wrap it. Returns the place of each draw vertex and the seams' vertices. */
  wrap(under: { positions: Float64Array; indices: number[]; clearance: number }[] = [], folds: IAutoMovieGarmentCut.IFold[] = []): { at: (draw: number) => Point; topology: IAutoMovieGarmentTopology } {
    const roots: number[] = this.flat.map((_, i) => i);
    const find = (i: number): number => roots[i] === i ? i : find(roots[i]!);
    for (const [, a, b] of this.pairs) for (const [k, i] of a.entries()) roots[find(i)] = find(b[k]!);
    const ids: number[] = [...new Set(roots.map((_, i) => find(i)))];
    const topology: IAutoMovieGarmentTopology = {
      flat: this.flat, panels: this.panels, indices: this.indices, rims: [],
      particles: this.flat.map((_, i) => ids.indexOf(find(i))), masses: ids.map(() => 1e-4),
      seams: this.pairs.map(([id, a, b]) => ({ id, a, b, notches: a.map(() => null) })) as unknown as IAutoMovieGarmentTopology["seams"],
    };
    const [origin, left] = [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }];
    const placed: Float64Array = placeGarment(topology, this.placements, origin, left);
    wrapGarment({ topology, cut: { placements: this.placements, folds }, wearer: body, under, at: origin, left, placed, thickness: 0.0005, clearance: 0.001 });
    return { topology, at: (draw) => [placed[3 * draw]!, placed[3 * draw + 1]!, placed[3 * draw + 2]!] };
  }
}

const steps = (from: number, to: number, count: number): number[] =>
  Array.from({ length: count + 1 }, (_, i) => from + (to - from) * i / count);
const grid = (xs: readonly number[], ys: readonly number[]) => ys.map((y) => xs.map((x) => ({ x, y })));
const column = (net: readonly (readonly number[])[], at: number): number[] => net.map((row) => row.at(at)!);
const BACK = { y: 180, z: 0 };
/** Distance of the seam's two sides, which the wrap has to close. */
const apart = (a: Point, b: Point): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const skin = prepareGarmentDistance(body, false);

/** Whether every seam is closed and the cloth is clear of the body. */
function check(cloth: Cloth, at: (draw: number) => Point, gap: number = 0.004): void {
  for (const [id, a, b] of cloth.pairs) for (const [k, i] of a.entries())
    assert.ok(apart(at(i), at(b[k]!)) < 1e-9, `${id} ${k}: ${apart(at(i), at(b[k]!))}`);
  for (const i of cloth.flat.keys())
    assert.ok(skin(at(i)).gap > gap, `${cloth.panels[i]} (${cloth.flat[i]!.x}, ${cloth.flat[i]!.y}) at ${at(i).map((v) => v.toFixed(3))}: ${skin(at(i)).gap}`);
}

const WIDTH: number = 0.25;
const ASIDE: number[] = [-WIDTH, -0.2, -0.15, -0.1, -0.07, -0.035, 0, 0.035, 0.07, 0.1, 0.15, 0.2, WIDTH];
const HEIGHTS: number[] = [...steps(-0.6, -0.15, 9), -0.1, -0.05, 0];

/** Rows of a top's face, cut away beside the arms from the armpit up. */
const FACE = HEIGHTS.map((y, row) => {
  const half: number = [0.17, 0.15, 0.15][row - 10] ?? WIDTH;
  return ASIDE.map((x) => ({
    x: Math.sign(x) * (Math.abs(x) <= 0.07 ? Math.abs(x) : 0.07 + (Math.abs(x) - 0.07) * (half - 0.07) / (WIDTH - 0.07)), y,
  }));
});

/** A sleeveless top, sewn at the sides below the arms and at the shoulders beside the neckline. */
function top(cloth: Cloth, layer?: number): { front: number[][]; back: number[][] } {
  const placed = { around: "trunk" as const, ...(layer && { layer }) };
  const front = cloth.piece("front", FACE, { translation: { x: 0, y: 0, z: 0.3 }, ...placed });
  const back = cloth.piece("back", FACE, { translation: { x: 0, y: 0, z: -0.3 }, turn: BACK, ...placed });
  const below: number = 10;
  // The back is seen from behind, so its chart runs toward the wearer's right.
  for (const [side, own, other] of [["left", -1, 0], ["right", 0, -1]] as const) {
    cloth.sew(`${side}.side`, column(front, own).slice(0, below), column(back, other).slice(0, below));
    const [f, b] = [front.at(-1)!, back.at(-1)!];
    const shoulder: number[] = side === "left" ? [8, 9, 10, 11, 12] : [4, 3, 2, 1, 0];
    cloth.sew(`${side}.shoulder`, shoulder.map((i) => f[i]!), shoulder.map((i) => b[12 - i]!));
  }
  return { front, back };
}

describe("wrapGarment", () => {
  it("closes a top around the trunk and over the shoulders, as wide as its cloth", () => {
    const cloth = new Cloth();
    const { front, back } = top(cloth);
    const { at } = cloth.wrap();
    check(cloth, at);
    const row: number = 3;
    const ring: Point[] = [...front[row]!, ...back[row]!].map(at);
    const around: number = ring.reduce((sum, p, i) => sum + apart(p, ring[(i + 1) % ring.length]!), 0);
    assert.ok(Math.abs(around - 4 * WIDTH) < 0.02, `${around}`);
    for (const i of front.flat()) assert.ok(at(i)[2] > -0.03, `front ${cloth.flat[i]!.x} ${cloth.flat[i]!.y}: ${at(i)}`);
    for (const i of back.flat()) assert.ok(at(i)[2] < 0.03, `back ${cloth.flat[i]!.x} ${cloth.flat[i]!.y}: ${at(i)}`);
    // Below the arms no cloth starts drawn out by more than half its length.
    for (let k: number = 0; k < cloth.indices.length; ++k) {
      const [a, b] = [cloth.indices[k]!, cloth.indices[k % 3 === 2 ? k - 2 : k + 1]!];
      if (Math.max(cloth.flat[a]!.y, cloth.flat[b]!.y) > -0.14) continue;
      const rest: number = Math.hypot(cloth.flat[a]!.x - cloth.flat[b]!.x, cloth.flat[a]!.y - cloth.flat[b]!.y);
      assert.ok(apart(at(a), at(b)) < 1.5 * rest + 0.01, `${cloth.panels[a]} ${rest}: ${apart(at(a), at(b))}`);
    }
  });

  it("lays a pocket on the front that it belongs to", () => {
    const cloth = new Cloth();
    const { front } = top(cloth);
    const pocket = cloth.piece("pocket", grid([0.05, 0.09, 0.13], [-0.4, -0.35, -0.3]),
      { translation: { x: 0, y: 0, z: 0.35 }, around: "trunk", layer: 1 });
    const { at } = cloth.wrap();
    check(cloth, at);
    const sheet = prepareGarmentDistance({
      positions: cloth.flat.flatMap((_, i) => at(i)), indices: cloth.indices.filter((i) => cloth.panels[i] === "front"),
    }, true);
    for (const i of pocket.flat()) {
      assert.ok(sheet(at(i)).gap < 0.006, `${sheet(at(i)).gap}`);
      assert.ok(skin(at(i)).gap > sheet(at(i)).gap);
      assert.ok(Math.abs(at(i)[0] - cloth.flat[i]!.x) < 0.03);
    }
    assert.ok(front.length);
  });

  it("wraps a sleeve whose top seam misses the middle by rounding, from the armhole to the wrist", () => {
    const cloth = new Cloth();
    const down: number[] = steps(-0.45, 0, 9);
    const place = { around: "leftArm" as const, pivot: { x: 0, y: 0 } };
    const half = steps(0, 0.08, 4);
    const front = cloth.piece("sleeve.front", grid(half, down), { ...place, translation: { x: 0.2, y: -0.05, z: 0.3 }, turn: { y: 0, z: 90 } });
    // Mirrored, and a hair off the line that lies on top of the arm.
    const back = cloth.piece("sleeve.back", grid(half.map((x) => x + 1e-17), down), { ...place, translation: { x: 0.2, y: -0.05, z: -0.3 }, turn: { y: 180, z: 90 } });
    cloth.sew("top", column(front, 0), column(back, 0));
    cloth.sew("under", column(front, -1), column(back, -1));
    const { at } = cloth.wrap();
    check(cloth, at);
    for (const [r, row] of front.entries()) {
      // The top seam on top, the other below the arm, and each half on its own side of it.
      assert.ok(at(row[0]!)[1] > -0.05 + 0.04 && at(row.at(-1)!)[1] < -0.05 - 0.04, `${r}: ${at(row[0]!)} ${at(row.at(-1)!)}`);
      assert.ok(at(row[2]!)[2] > 0.04 && at(back[r]![2]!)[2] < -0.04, `${r}`);
      assert.ok(Math.abs(at(row[0]!)[0] - (0.2 - down[r]!)) < 0.02);
    }
  });

  /** Trousers of four quarters. With an intake each has a dart in the waist, open by it. */
  function trousers(intake?: number) {
    const cloth = new Cloth();
    const [waist, turn, fork]: [number, number, number] = [-0.8, -0.93, -1.03];
    const levels: number[] = [...steps(-1.7, fork, 12), -1.0, -0.96, turn, -0.88, -0.84, waist];
    const at0: number = levels.indexOf(fork);
    const nets: Record<string, number[][]> = {};
    for (const side of ["left", "right"] as const) for (const face of ["front", "back"] as const) {
      // Outward from the middle: the centre seam, then the crotch out to the fork, then the inseam.
      const inner = (y: number): number => y >= turn ? 0 : y >= fork ? -0.07 * ((turn - y) / (turn - fork)) ** 2 : -0.07 + 0.03 * (fork - y) / 0.67;
      const outer = (y: number): number => y >= turn ? 0.22 : 0.2 - 0.06 * (turn - y) / 0.77;
      const sign: number = (side === "left") === (face === "front") ? 1 : -1;
      // A dart runs down the fourth column and closes at the turn, where the cloth goes on.
      const row = (y: number): number[] => {
        const xs: number[] = steps(inner(y), outer(y), 6);
        const open: number = intake ? Math.max(0, (y - turn) / (waist - turn)) * intake : 0;
        return intake ? [...xs.slice(0, 4), ...xs.slice(3).map((x) => x + open)] : xs;
      };
      nets[side + face] = cloth.piece(side + face, levels.map((y) => row(y).map((x) => ({ x: sign * x, y: y - fork }))),
        { translation: { x: 0, y: fork, z: face === "front" ? 0.3 : -0.3 }, turn: face === "front" ? { y: 0, z: 0 } : BACK, around: `${side}Leg` });
      if (!intake) continue;
      const [near, far] = [column(nets[side + face]!, 3), column(nets[side + face]!, 4)];
      const kept: number[] = [];
      for (let f: number = 0; f < cloth.indices.length; f += 3) {
        const corners: number[] = cloth.indices.slice(f, f + 3);
        if (!corners.some((i) => near.includes(i)) || !corners.some((i) => far.includes(i))) kept.push(...corners);
      }
      cloth.indices.splice(0, Infinity, ...kept);
      cloth.sew(`${side}${face}.dart`, near, far);
    }
    for (const side of ["left", "right"]) {
      cloth.sew(`${side}.side`, column(nets[`${side}front`]!, -1), column(nets[`${side}back`]!, -1));
      cloth.sew(`${side}.inseam`, column(nets[`${side}front`]!, 0).slice(0, at0 + 1), column(nets[`${side}back`]!, 0).slice(0, at0 + 1));
    }
    for (const face of ["front", "back"])
      cloth.sew(face, column(nets[`left${face}`]!, 0).slice(at0), column(nets[`right${face}`]!, 0).slice(at0));
    return { cloth, nets, at0 };
  }

  it("closes the darts of trousers and puts their sides where they lie without darts", () => {
    const [plain, darted] = [trousers(), trousers(0.03)];
    const [a, b] = [plain.cloth.wrap().at, darted.cloth.wrap().at];
    check(darted.cloth, b);
    for (const side of ["left", "right"]) for (const column of [0, -1])
      for (const [r, row] of darted.nets[`${side}front`]!.entries()) {
        const far: number = apart(a(plain.nets[`${side}front`]![r]!.at(column)!), b(row.at(column)!));
        assert.ok(far < 0.001, `${side} ${r} ${column}: ${far}`);
      }
  });

  it("wraps trousers around the hips and each leg, with the fork between the legs", () => {
    const { cloth, nets, at0 } = trousers();
    const { at } = cloth.wrap();
    check(cloth, at);
    for (const side of ["left", "right"] as const) {
      const out: number = side === "left" ? 1 : -1;
      for (let r: number = 0; r < at0 - 1; ++r) {
        const ring: Point[] = [...nets[`${side}front`]![r]!, ...[...nets[`${side}back`]![r]!].reverse()].map(at);
        let turned: number = 0;
        for (const [i, p] of ring.entries()) {
          const q: Point = ring[(i + 1) % ring.length]!;
          assert.ok(p[0] * out > 0, `${side} ${r}`);
          const [a, b] = [[p[0] - out * 0.09, p[2]], [q[0] - out * 0.09, q[2]]] as const;
          turned += Math.atan2(a[0]! * b[1]! - a[1]! * b[0]!, a[0]! * b[0]! + a[1]! * b[1]!);
        }
        assert.equal(Math.abs(Math.round(turned / (2 * Math.PI))), 1, `${side} ${r}`);
      }
      // The centre seam stays in the middle, before and behind the body.
      for (const face of ["front", "back"]) for (const i of column(nets[side + face]!, 0).slice(at0 + 3))
        assert.ok(Math.abs(at(i)[0]) < 0.005 && Math.sign(at(i)[2]) === (face === "front" ? 1 : -1), `${side}${face} ${at(i)}`);
    }
  });

  /** The neckline of a top from the front's middle over the left shoulder to the nape, or over the right one. */
  function neckline({ front, back }: ReturnType<typeof top>, side: "left" | "right"): readonly [number[], number[]] {
    const [f, b] = [front.at(-1)!, back.at(-1)!];
    return side === "left" ? [[f[6]!, f[7]!, f[8]!], [b[4]!, b[5]!, b[6]!]] : [[f[6]!, f[5]!, f[4]!], [b[8]!, b[7]!, b[6]!]];
  }

  it("stands a band around the neck and turns its leaf down outside", () => {
    const cloth = new Cloth();
    const made = top(cloth);
    const [f, b] = [made.front.at(-1)!.slice(4, 9), made.back.at(-1)!.slice(4, 9)];
    const xs: number[] = [-0.07, -0.035, 0, 0.035, 0.07];
    const nets = ([["front", 1, f], ["back", -1, b]] as const).map(([face, z, foot]) => {
      const turn = z > 0 ? { y: 0, z: 0 } : BACK;
      const band = cloth.piece(`band.${face}`, grid(xs, [0, 0.015, 0.03]), { translation: { x: 0, y: 0, z: 0.1 * z }, turn, around: "neck" });
      const leaf = cloth.piece(`leaf.${face}`, grid(xs, [0, 0.02, 0.04]), { translation: { x: 0, y: 0.03, z: 0.1 * z }, turn, around: "neck", layer: 1 });
      cloth.sew(`foot.${face}`, foot, band[0]!);
      cloth.sew(`roll.${face}`, band.at(-1)!, leaf[0]!);
      return { band, leaf };
    });
    const [front, back] = nets as [typeof nets[0], typeof nets[0]];
    for (const part of ["band", "leaf"] as const) {
      cloth.sew(`${part}.left`, column(front[part], -1), column(back[part], 0));
      cloth.sew(`${part}.right`, column(front[part], 0), column(back[part], -1));
    }
    const { at } = cloth.wrap();
    check(cloth, at);
    for (const { band, leaf } of nets) for (let c: number = 0; c < xs.length; ++c) {
      const [foot, roll, edge] = [at(band[0]![c]!), at(band[2]![c]!), at(leaf[2]![c]!)];
      assert.ok(roll[1] > foot[1] + 0.01, `${foot} ${roll}`);
      assert.ok(edge[1] < roll[1] - 0.01, `${roll} ${edge}`);
      // Outside the band, away from the neck.
      assert.ok(Math.hypot(edge[0], edge[2]) > Math.hypot(roll[0], roll[2]), `${roll} ${edge}`);
    }
  });

  it("closes a band cut in one piece in front, one end on the other, and turns a curved leaf down over it", () => {
    const cloth = new Cloth();
    const lap: number = 0.02;
    const half = (left: boolean) => FACE.map((row) => row.filter(({ x }) => left ? x >= 0 : x <= 0)
      .flatMap((p) => p.x === 0 ? left ? [{ x: -lap, y: p.y }, p] : [p, { x: lap, y: p.y }] : [p]));
    const front = [true, false].map((left) => cloth.piece(left ? "front.left" : "front.right", half(left),
      { translation: { x: left ? 0.005 : -0.005, y: 0, z: 0.3 }, around: "trunk" })) as [number[][], number[][]];
    const back = cloth.piece("back", FACE, { translation: { x: 0, y: 0, z: -0.3 }, turn: BACK, around: "trunk" });
    cloth.sew("left.side", column(front[0], -1).slice(0, 10), column(back, 0).slice(0, 10));
    cloth.sew("right.side", column(front[1], 0).slice(0, 10), column(back, -1).slice(0, 10));
    const [l, r, b] = [front[0].at(-1)!, front[1].at(-1)!, back.at(-1)!];
    // Outward from the neck: the left front runs from its lap, the right one from the shoulder.
    cloth.sew("left.shoulder", l.slice(3), b.slice(0, 5).reverse());
    cloth.sew("right.shoulder", r.slice(0, 5).reverse(), b.slice(8));
    // Seen from behind, the band goes from the left end round the back to the right one.
    const line: number[] = [...l.slice(0, 4), ...b.slice(5, 8), ...r.slice(4, 8)];
    const foot: number[] = [-0.14 - lap, -0.14, -0.105, -0.07, -0.035, 0, 0.035, 0.07, 0.105, 0.14, 0.14 + lap];
    const band = cloth.piece("band", grid(foot, [0, 0.015, 0.03]), { translation: { x: 0, y: 0, z: -0.1 }, turn: BACK, around: "neck" });
    const bow = (x: number): number => -0.4 * x * x;
    const leaf = cloth.piece("leaf", [0, 0.02, 0.04].map((up) => foot.slice(1, -1).map((x) => ({ x, y: bow(x) + up }))),
      { translation: { x: 0, y: 0.03, z: -0.1 }, turn: BACK, around: "neck", layer: 1 });
    cloth.sew("foot", line, band[0]!);
    cloth.sew("roll", band.at(-1)!.slice(1, -1), leaf[0]!);
    const { at } = cloth.wrap();
    check(cloth, at);
    for (const row of band) {
      // The left end lies outside the right one, each past the centre front.
      const [left, right] = [at(row[0]!), at(row.at(-1)!)];
      assert.ok(left[2] > right[2] && left[0] < 0.002 && right[0] > -0.002, `${left} ${right}`);
      assert.ok(at(row[5]!)[2] < -0.04, `${at(row[5]!)}`);
    }
    for (let c: number = 0; c < leaf[0]!.length; ++c) {
      const [roll, edge] = [at(leaf[0]![c]!), at(leaf[2]![c]!)];
      assert.ok(edge[1] < roll[1] - 0.01 && Math.hypot(edge[0], edge[2]) > Math.hypot(roll[0], roll[2]), `${c}: ${roll} ${edge}`);
    }
  });

  it("lays the end of a collar that leans over its seam along the rest of the neckline", () => {
    const cloth = new Cloth();
    const { back } = top(cloth);
    const LEAN: number = 0.02;
    const xs: number[] = [-0.07, -0.035, 0, 0.035, 0.07];
    const collar = cloth.piece("collar", steps(0, 0.06, 4).map((y) => xs.map((x) => ({ x: x * (1 + LEAN / 0.07 * y / 0.06), y }))),
      { translation: { x: 0, y: 0, z: -0.1 }, turn: BACK, around: "neck" });
    cloth.sew("foot", back.at(-1)!.slice(4, 9), collar[0]!);
    const { at } = cloth.wrap([], [{ id: "roll", panel: "collar", points: [{ x: -0.07, y: 0.03 }, { x: 0.07, y: 0.03 }], degrees: 180 }]);
    check(cloth, at);
    for (const end of [0, -1]) {
      const [foot, edge] = [at(collar[0]!.at(end)!), at(collar.at(-1)!.at(end)!)];
      const out: number = Math.sign(foot[0]) * (edge[0] - foot[0]);
      assert.ok(out > LEAN / 2 && out < 2 * LEAN, `${foot} ${edge}`);
    }
  });

  for (const up of [true, false])
    it(up ? "raises a hood around the head" : "hangs a hood from the neckline down behind the back", () => {
      const cloth = new Cloth();
      const made = top(cloth);
      const [rise, across]: [number[], number[]] = [steps(0, 0.32, 8), [0, 0.035, 0.07, 0.105, 0.14]];
      const halves = (["left", "right"] as const).map((side) => {
        const out: number = side === "left" ? 1 : -1;
        const net = cloth.piece(`${side}.hood`, grid(across.map((x) => out * x), rise),
          { translation: { x: out * 0.15, y: 0, z: 0.07 }, turn: { y: out * 90, z: 0 }, around: up ? "head" : "nape" });
        const [front, back] = neckline(made, side);
        cloth.sew(`${side}.front`, front, net[0]!.slice(0, 3));
        cloth.sew(`${side}.back`, back, net[0]!.slice(2));
        return net;
      }) as [number[][], number[][]];
      // Behind from the nape up, then over the crown to the rim.
      const seam = (net: number[][]): number[] => [...column(net, -1), ...[...net.at(-1)!].reverse().slice(1)];
      cloth.sew("hood", seam(halves[0]), seam(halves[1]));
      const { at } = cloth.wrap();
      check(cloth, at, 0.002);
      const crown: Point = at(halves[0].at(-1)![2]!);
      const rim: Point[] = halves.flatMap((net) => column(net, 0).slice(2, -1)).map(at);
      if (up) {
        assert.ok(crown[1] > 0.28, `${crown}`);
        for (const [i, half] of halves.entries()) for (const draw of half.slice(3, 7).flat())
          assert.ok(at(draw)[0] * (i ? -1 : 1) > -0.005, `${i}: ${at(draw)}`);
      } else {
        assert.ok(crown[1] < 0.12, `${crown}`);
        assert.ok(rim.every(([, y]) => y < 0.12), JSON.stringify(rim));
        assert.ok(at(column(halves[0], -1)[4]!)[2] < -0.08);
      }
    });
});
