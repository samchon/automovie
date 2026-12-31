import type { IAutoMovieRigLooseSheet, IAutoMovieRigSolidMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createFindingReport } from "../findings/createFindingReport";
import type { ILooseCase } from "../loose-simulation/ILooseCase";
import type { ILooseClose } from "../loose-simulation/ILooseClose";
import type { ILooseSpan } from "../loose-simulation/ILooseSpan";
import type { ILooseState } from "../loose-simulation/ILooseState";
import { comeToRest } from "../loose-simulation/comeToRest";
import { createState } from "../loose-simulation/createState";
import { crossOf } from "../loose-simulation/crossOf";
import { holdMeshes } from "../loose-simulation/holdMeshes";
import { layStart } from "../loose-simulation/layStart";
import { listClose } from "../loose-simulation/listClose";
import { prepareLoose } from "../loose-simulation/prepareLoose";
import { prepareSpan } from "../loose-simulation/prepareSpan";
import { searchMeshes } from "../loose-simulation/searchMeshes";
import { settleLoose } from "../loose-simulation/settleLoose";
import { settleLooseRest } from "../loose-simulation/settleLooseRest";
import { wallOf } from "../loose-simulation/wallOf";
import { readGarmentNear } from "./readGarmentNear";
import { requestGarment } from "./requestGarment";

describe("requestGarment closing-ramp, thickness, and budget regression guard D", (): void => {
  const gravity = { x: 0, y: -9.81, z: 0 };

  test("the supplied friction reaches both loaded contact pairs and never the weightless draw", (): void => {
    const sheet = makeSheet(3, 1, 0.004);
    for (const friction of [0, 0.25, 0.8])
      for (const load of [gravity, { x: 0, y: 0, z: 0 }]) {
        const request = requestGarment(sheet, sheet.thickness, [], [], [], load, friction);
        const expected: number = load === gravity ? friction : 0;
        assert.deepEqual(request.contacts.map(({ response }) => response), [
          { type: "meets", friction: expected, restitution: 0 },
          { type: "meets", friction: expected, restitution: 0 },
        ]);
      }
  });

  test("each panel supplies its loaded wall and paired contact friction even under one material id", () => {
    const unloaded = { x: 0, y: 0, z: 0 };
    for (const load of [gravity, unloaded])
      for (const [a, b] of [[0, 0], [0, 0.75], [0.75, 0], [0.5, 0.5]] as const) {
        const sheet: IAutoMovieRigLooseSheet = {
          ...makeSheet(6, 2, 0.001),
          triangles: Uint32Array.of(0, 1, 2, 3, 4, 5),
          rest: Float64Array.of(
            0, 0, 0, 0.1, 0, 0, 0, 0.1, 0,
            0, 0, 0.01, 0.1, 0, 0.01, 0, 0.1, 0.01,
          ),
          panels: [{ from: 0, count: 1, friction: a }, { from: 1, count: 1, friction: b }],
        };
        const request = requestGarment(sheet, sheet.thickness, [makeSolid()], [], [], load, 0.5);
        const one = prepareLoose(createFindingReport("panels"), request);
        const state = createState(one, layStart(one, 0), 0, one.rest);
        const mesh = prepareSpan(one, 0, 1 / 60, state).meshes!;
        const wall = mesh.walls.get(0)!;
        const cross = mesh.crosses.get(0)!;
        for (const i of [0, 3]) {
          const own = wallOf(one, wall, i).rule;
          const expected = load === unloaded ? 0 : i === 0 ? a : b;
          assert.equal(own.friction, expected);
          assert.equal(own.sliding, expected);
          const pair = crossOf(one, cross, [i, 3 - i], [1, -1], 1).rule;
          assert.equal(pair.friction, load === unloaded ? 0 : (a + b) / 2);
          assert.equal(pair.sliding, pair.friction);
        }
      }
  });

  function makeSheet(
    pointCount: number,
    triCount: number,
    thickness: number,
    withPanels: boolean = false,
  ): IAutoMovieRigLooseSheet {
    const rest: Float64Array = new Float64Array(3 * pointCount);
    for (let i: number = 0; i < pointCount; ++i) {
      rest[3 * i] = i * 0.1;
      rest[3 * i + 1] = 0;
      rest[3 * i + 2] = 0;
    }
    const triangles: Uint32Array = new Uint32Array(3 * triCount);
    for (let t: number = 0; t < triCount; ++t) {
      triangles[3 * t] = t % pointCount;
      triangles[3 * t + 1] = (t + 1) % pointCount;
      triangles[3 * t + 2] = (t + 2) % pointCount;
    }
    return {
      type: "sheet",
      id: "garment",
      triangles,
      thickness,
      density: 0.2,
      stretch: 1000,
      shear: 500,
      bend: 1e-5,
      material: "linen",
      damping: 0.1,
      rest,
      fixed: [],
      ...(withPanels && {
        panels: [
          { triangles: Uint32Array.of(0), thickness: 0.006 } as unknown as NonNullable<IAutoMovieRigLooseSheet["panels"]>[number],
          { triangles: Uint32Array.of(0) } as unknown as NonNullable<IAutoMovieRigLooseSheet["panels"]>[number],
        ],
      }),
    };
  }

  function makeSolid(): IAutoMovieRigSolidMesh {
    return {
      kind: "mesh",
      id: "skin",
      material: "skin",
      closed: true,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      positions: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0),
      indices: Uint32Array.of(0, 1, 2),
    };
  }

  interface IFacing {
    readonly one: ILooseCase;
    readonly state: ILooseState;
    readonly span: ILooseSpan;
  }

  interface IDraw {
    readonly gap: number;
    readonly pull: number;
  }

  interface IRest {
    readonly moves: number | null;
    readonly frames: number;
  }

  function facing(gap: number, pinned: boolean): IFacing {
    const sheet: IAutoMovieRigLooseSheet = {
      ...makeSheet(6, 2, 0.001),
      triangles: Uint32Array.of(0, 1, 2, 3, 4, 5),
      rest: Float64Array.of(
        0, 0, 0, 0.1, 0, 0, 0, 0.1, 0,
        0, 0, gap, 0.1, 0, gap, 0, 0.1, gap,
      ),
      fixed: pinned ? [{ link: "root", points: Uint32Array.of(0, 1, 2, 3, 4, 5) }] : [],
    };
    const props: ILooseCase["props"] = requestGarment(sheet, sheet.thickness, [], [], [[0, 3]], { x: 0, y: 0, z: 0 }, 0.5, 1 / 4);
    const one: ILooseCase = prepareLoose(createFindingReport("stitch"), props);
    const state: ILooseState = createState(one, layStart(one, 0), 0, one.rest);
    const span: ILooseSpan = prepareSpan(one, 0, 1 / 4, state);
    assert.equal(span.meshes!.crosses.get(0)!.rule.kind, "meets");
    assert.deepEqual(span.meshes!.holds, [0]);
    return { one, state, span };
  }

  test("cloth keeps its thickness beside a sewn corner and none at the corner itself", (): void => {
    const { one, state, span }: IFacing = facing(0.00125, false);
    // The stated thickness of 1 mm and the quarter of it that is kept beside it.
    assert.equal(one.radii[1]! + one.radii[4]!, 0.00125);
    const close: readonly ILooseClose[] = listClose({
      one, meshes: span.meshes!, sweep: { before: state.places }, from: state,
      radii: state.swept!.radii, glues: state.swept!.glues,
    }, searchMeshes(one, span.meshes!, state.places, one.distance), one.distance);
    function meet(a: number, b: number): boolean {
      return close.some(({ points, shares, gap, need }: ILooseClose): boolean =>
        shares[points.indexOf(a)] === 1 && shares[points.indexOf(b)] === -1 && gap === 0.00125 && need === gap);
    }
    assert.deepEqual([meet(0, 3), meet(1, 4), meet(2, 5)], [false, true, true]);
  });

  test("neighbours of a start that is drawn apart keep no more than their flat piece puts between them", (): void => {
    // A fan of eight triangles, 10 cm long and 2.5 mm wide at the ends, of a cloth 3 mm thick. It begins at 4 mm.
    const fan = (step: number): number[][] =>
      [[0, 0], ...Array.from({ length: 9 }, (_, i) => [(i - 4) * step, 0.1])];
    const triangles: Uint32Array = Uint32Array.from(Array.from({ length: 8 }, (_, i) => [0, i + 1, i + 2]).flat());
    const flat: number[][] = fan(0.0025);
    const sheet: IAutoMovieRigLooseSheet = {
      ...makeSheet(10, 8, 0.003), triangles,
      rest: Float64Array.from(fan(0.004).flatMap(([x, y]) => [x!, y!, 0])),
      flat: Float64Array.from([...triangles].flatMap((point) => flat[point]!)),
    };
    const one: ILooseCase = prepareLoose(createFindingReport("fan"), requestGarment(sheet, sheet.thickness, [], [], [], gravity, 0.5, 1 / 4));
    const state: ILooseState = createState(one, layStart(one, 0), 0, one.rest);
    const span: ILooseSpan = prepareSpan(one, 0, 1 / 4, state);
    const close: readonly ILooseClose[] = listClose({
      one, meshes: span.meshes!, sweep: { before: state.places }, from: state,
      radii: state.swept!.radii, glues: state.swept!.glues,
    }, searchMeshes(one, span.meshes!, state.places, one.distance), one.distance);
    const side: ILooseClose | undefined = close.find(({ points, shares }) =>
      shares[points.indexOf(1)] === 1 && shares[points.indexOf(2)] === -1);
    assert.ok(side && Math.abs(side.need - 0.0025) < 1e-15, String(side?.need));
  });

  test("draws two corners that are sewn to one point together, halfway in half of the time", (): void => {
    function draw(gap: number, end: number): IDraw {
      const { one, state, span }: IFacing = facing(gap, false);
      const places: Float64Array = state.places.slice();
      const forces: Float64Array = new Float64Array(places.length);
      holdMeshes(one, {
        length: end, places, forces, before: state.places, lightness: span.meshes!.lightness,
        states: state.rigids, inerts: new Float64Array(), thrusts: new Float64Array(), moved: new Float64Array(),
      }, span.meshes!.holds, state, 0, end);
      assert.equal(forces[2]! + forces[11]!, 0);
      assert.ok(Math.abs(places[2]! + places[11]! - gap) < 1e-15);
      return { gap: places[11]! - places[2]!, pull: forces[2]! };
    }
    const touch: IDraw = draw(0, 1 / 8);
    const half: IDraw = draw(0.004, 1 / 16);
    const shut: IDraw = draw(0.004, 1 / 8);
    const detail: string = JSON.stringify({ touch, half, shut });
    assert.equal(touch.pull, 0, detail);
    assert.ok(Math.abs(half.gap - 0.002) < 1e-15, detail);
    assert.ok(Math.abs(shut.gap) < 1e-15, detail);
  });

  test("draws a seam that has turned along the line on which its copies stand now", (): void => {
    const { one, state, span }: IFacing = facing(0.004, false);
    // The copies began apart along Z. By now the cloth has turned them apart along X.
    const turned: Float64Array = state.places.slice();
    turned[9] = 0.004;
    turned[11] = 0;
    const places: Float64Array = turned.slice();
    const forces: Float64Array = new Float64Array(places.length);
    holdMeshes(one, {
      length: 1 / 16, places, forces, before: turned, lightness: span.meshes!.lightness,
      states: state.rigids, inerts: new Float64Array(), thrusts: new Float64Array(), moved: new Float64Array(),
    }, span.meshes!.holds, { ...state, places: turned }, 0, 1 / 16);
    assert.ok(Math.abs(places[9]! - places[0]! - 0.002) < 1e-15);
    assert.ok(forces[0]! > 0 && forces[0] === -forces[9]!);
    assert.ok(forces.every((force: number, i: number): boolean => i === 0 || i === 9 || force === 0));
  });

  test("confirms rest of a closed seam and rejects a motionless open one", (): void => {
    function rest(gap: number): IRest {
      const { one, state, span }: IFacing = facing(gap, true);
      const result: ReturnType<typeof comeToRest> = comeToRest(one, span, state, 0, {
        shuts: 1 / 8, longest: 1 / 4, lasts: 1 / 8, way: 0.00015,
      }, { left: one.props.most });
      assert.deepEqual(result.state.places, state.places);
      return { moves: result.moves, frames: result.frames.length };
    }
    // Within the quarter of the thickness that counts as nothing, at the thickness and at its double.
    assert.deepEqual([rest(0.0002), rest(0.00125), rest(0.0025)], [
      { moves: null, frames: 8 }, { moves: 0, frames: 15 }, { moves: 0, frames: 15 },
    ]);
  });

  test("matches every settled place and finding of a zero field through four full windows", (): void => {
    const sweeps: number[] = [];
    const zero = { x: 0, y: 0, z: 0 };
    for (const size of [0.1, 0.2]) {
      const sheet: IAutoMovieRigLooseSheet = {
        ...makeSheet(6, 2, 0.002),
        rest: Float64Array.of(
          0, 0, 0, size, 0, 0, 0, 0, size,
          0, 0.02, 0, size, 0.02, 0, 0, 0.02, size,
        ),
        triangles: Uint32Array.of(0, 1, 2, 3, 4, 5),
        across: 400,
        shear: 50,
      };
      for (const draw of [true, false]) {
        // Two separated levels keep a stitch open. The free panels keep falling
        // during the weight pass. Neither request can finish at rest early.
        const props = requestGarment(
          sheet, sheet.thickness, [],
          draw ? [{ particle: 0, height: 0 }, { particle: 3, height: 0.02 }] : [],
          draw ? [[0, 3]] : [], draw ? zero : { ...zero, y: -0.2 }, 0.5, draw ? 1 / 4 : 1 / 2,
        );
        // A zero field takes the general per-step force path on the same input.
        const reference = settleLooseRest({
          ...props,
          laws: [{
            type: "field", statement: 10, size: null, on: [0],
            during: { start: 0, end: Infinity }, even: zero, central: 0,
            in: { type: "link", body: 1, link: 0, at: {
              position: zero, rotation: { ...zero, w: 1 },
            } },
          }],
        });
        const settled = settleLooseRest(props);
        assert.deepEqual(settled, reference);
        assert.equal(settled.success, false);
        assert.ok(settled.errors.some(({ kind }) => kind === "undecided"));
        if (!draw) assert.ok(settled.value[1]! < 0);
        // Preparation copies the declaration. Count on the sheet the solver reads.
        const one = prepareLoose(createFindingReport("settling"), props);
        let yields: number = 0;
        let staticChecks: number = 0;
        // Static eligibility reads both properties. Each completed sweep checks yield.
        Object.defineProperties(one.meshes!.sheets[0]!.sheet.sheet, {
          weaker: { get(): undefined { ++staticChecks; return undefined; } },
          yields: { get(): undefined { ++yields; return undefined; } },
        });
        const { state: measured } = settleLoose(one, { left: props.most }, true);
        assert.deepEqual(measured.places, settled.value);
        sweeps.push(yields - staticChecks);
      }
    }
    assert.deepEqual(sweeps, [240, 480, 240, 480]);
  });

  test("omits closing ramp when no stitches and level errors <= near, and enables min(0.125, seconds/2) otherwise", (): void => {
    const thickness: number = 0.004;
    const near: number = readGarmentNear(thickness);
    assert.equal(near, 0.001);
    const sheet: IAutoMovieRigLooseSheet = makeSheet(3, 1, thickness, true);

    // 1. No stitches and level error <= near: no closes property on level hold, full settling time retained.
    const quiet = requestGarment(sheet, thickness, [], [{ particle: 0, height: near }], [], gravity, 0.5, 0.5);
    assert.equal(quiet.settling, 0.5);
    assert.equal(quiet.holds.length, 1);
    assert.equal(quiet.holds[0]!.closes, undefined);

    // Verify panel override (0.006 + near) and inherited (thickness + near) each add near exactly once.
    const outSheet = quiet.bodies[0]!.rig.rig.loose![0]! as IAutoMovieRigLooseSheet;
    assert.ok(Math.abs(outSheet.thickness - (thickness + near)) < 1e-12);
    assert.ok(Math.abs(outSheet.panels![0]!.thickness! - (0.006 + near)) < 1e-12);
    assert.ok(Math.abs(outSheet.panels![1]!.thickness! - (thickness + near)) < 1e-12);

    // A level across another direction is kept along it. The second point already lies 0.1 m out.
    const up = { x: 1, y: 0, z: 0 };
    const aside = requestGarment(sheet, thickness, [], [{ particle: 1, height: 0.1, up }], [], gravity, 0.5, 0.5);
    assert.equal(aside.holds[0]!.closes, undefined);
    assert.deepEqual([...aside.holds[0]!.directions], [1, 0, 0]);
    const { b } = aside.holds[0]!;
    assert.ok(b.type === "link" && b.at.position.x === 0.1 && b.at.position.y === 0);

    // 2. Level error > near enables closing ramp = min(0.125, seconds / 2), subtracting closes from settling.
    const levelShort = requestGarment(sheet, thickness, [], [{ particle: 0, height: 2 * near }], [], gravity, 0.5, 0.1);
    assert.ok(Math.abs(levelShort.holds[0]!.closes! - 0.05) < 1e-12);
    assert.ok(Math.abs(levelShort.settling! - 0.05) < 1e-12);

    const levelLong = requestGarment(sheet, thickness, [], [{ particle: 0, height: 2 * near }], [], gravity, 0.5, 0.5);
    assert.ok(Math.abs(levelLong.holds[0]!.closes! - 0.125) < 1e-12);
    assert.ok(Math.abs(levelLong.settling! - 0.375) < 1e-12);

    // 3. Any stitch enables closing ramp even when level errors are zero.
    const stitched = requestGarment(sheet, thickness, [], [{ particle: 0, height: 0 }], [[0, 1]], gravity, 0.5, 0.5);
    assert.ok(Math.abs(stitched.holds[0]!.closes! - 0.125) < 1e-12);
    assert.ok(Math.abs(stitched.holds[1]!.closes! - 0.125) < 1e-12);
    assert.ok(Math.abs(stitched.settling! - 0.375) < 1e-12);
  });

  test("scales finite garment budget to full bounded-step complexity without cutting off large meshes at 4e9", (): void => {
    const expectedMost = (C: number, P: number, S: number, seconds: number, hasHolds: boolean): number => {
      const Q: number = (P * C) / 3 + (C * (C - 1)) / 2;
      const steps: number = 16 * (Math.ceil(60 * seconds) + 1);
      const holdPasses: number = hasHolds ? 7 * (400 * C + 100 * P) : 0;
      const raw: number = steps * (400 * (C + P * S) + 100 * (P + 2 * Q) + holdPasses);
      return Math.max(1e7, raw);
    };

    // Lower clamp: tiny 1-triangle garment -> raw << 1e7 -> floored at 1e7.
    const tiny = requestGarment(makeSheet(3, 1, 0.004), 0.004, [], [], [], gravity, 0.5, 0.25);
    assert.equal(tiny.most, 1e7);
    assert.equal(tiny.most, expectedMost(3, 3, 0, 0.25, false));

    // Mid-size garment without holds: finite exact step budget.
    const mid = requestGarment(makeSheet(60, 100, 0.004), 0.004, [makeSolid()], [], [], gravity, 0.5, 0.25);
    const midExpected: number = expectedMost(300, 60, 1, 0.25, false);
    assert.ok(midExpected > 1e7 && Number.isFinite(midExpected));
    assert.equal(mid.most, midExpected);

    // Large 1000-triangle garment with active holds (like human underwear): remains finite
    // and covers all bounded sweeps + up to 7 coupled XPBD passes without artificial 4e9 truncation.
    const huge = requestGarment(makeSheet(600, 1000, 0.004), 0.004, [makeSolid()], [{ particle: 0, height: 0 }], [[0, 1]], gravity, 0.5, 0.5);
    const hugeExpected: number = expectedMost(3000, 600, 1, 0.5, true);
    assert.ok(Number.isFinite(huge.most) && huge.most > 4e9);
    assert.equal(huge.most, hugeExpected);
  });
});
