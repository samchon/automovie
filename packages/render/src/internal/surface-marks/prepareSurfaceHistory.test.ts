import { AutoMovieGeometryMotionSampling } from "@automovie/geometry";
import type {
  IAutoMovieMaterial,
  IAutoMovieRigSolid,
  IAutoMovieStagedLayer,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSamplePresent,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { stageOne } from "../test/render/stageOne";
import type { IMotionRow } from "./IMotionRow";
import { prepareSurfaceHistory } from "./prepareSurfaceHistory";

const RADIUS: number = 0.05;

const BALL: IAutoMovieRigSolid = {
  kind: "sphere", id: "ball", material: "steel", radius: RADIUS,
  transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
};

const SAND: IAutoMovieMaterial = {
  id: "sand", name: null, baseColor: { r: 1, g: 1, b: 1, a: 1, hex: null }, metallic: 0, roughness: 1,
  emissive: null, opacity: 1, baseColorTexture: null,
};

/** The rows of a floor of 2 m by 2 m, over which a ball goes along x, and how often the motion was read. */
function follow(wayAt: (second: number) => number, height: number, end: number = 1) {
  const surface = pass(BALL, (second) => [wayAt(second), height, 0], end);
  assert.equal(surface.presses.length, 1);
  return { ...surface, places: surface.presses[0]!.places };
}

/**
 * The same for any solid of a body that stands at a place and turns about z by an angle, and for matter that the
 * body lays on the floor. Without matter the solid marks the floor.
 */
function pass(
  solid: IAutoMovieRigSolid,
  placeAt: (second: number) => readonly [x: number, y: number, angle: number],
  end: number = 1,
  lay?: Pick<IAutoMovieStagedLayer.ILay, "interval" | "volume" | "radius">,
) {
  const base: IAutoMovieStagedMotion = stageOne({
    links: ["root", "pin"],
    joints: [{
      id: "pin", parent: "root", child: "pin",
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      motion: { type: "axes", axes: [{ id: "turn", motion: "turn",
        direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0 }] },
    }],
  }, [{ times: [0, 1], coefficients: [0, 0, 0, 0] }]);
  const floor = base.bodies[0]!;
  const motion: IAutoMovieStagedMotion = {
    ...base,
    bodies: [floor, {
      ...floor,
      id: "ball",
      rig: {
        ...floor.rig,
        rig: { ...floor.rig.rig, links: floor.rig.rig.links.map((link, i) => (i ? link : { ...link, solids: [solid] })) },
      },
    }],
  };
  const standing = ([x, y, angle]: readonly [number, number, number]): IAutoMovieStagedSamplePresent => {
    const frame: readonly number[] = [x, y, 0, 0, 0, Math.sin(angle / 2), Math.cos(angle / 2)];
    return {
      type: "present", frames: Float64Array.of(...frame, ...frame),
      velocities: null, values: new Float64Array(1), rates: null, loose: [], looseSpeeds: null, cells: [],
    };
  };
  let reads: number = 0;
  const read: IMotionRow = (second) => {
    ++reads;
    return { second, side: "right", bodies: [standing([0, 0, 0]), standing(placeAt(second))], relations: new Int32Array(0) };
  };
  const history = prepareSurfaceHistory(motion, 0, end, () => read, false, lay && {
    body: 0, link: 0, id: "sand", material: SAND, repose: 30, patches: [], by: [], given: [],
    lays: [{ ...lay, from: { body: 1, link: 0 }, place: { x: 0, y: 0, z: 0 } }],
  });
  assert.ok(history);
  const surface = history({ link: 0, box: new THREE.Box3(new THREE.Vector3(-1, 0, -1), new THREE.Vector3(1, 0, 1)) });
  return { ...surface, reads };
}

/** Places along the middle of the floor, a millimetre apart, up to a distance from its centre. */
const along = (reach: number): readonly number[] =>
  Array.from({ length: Math.round(2000 * reach) + 1 }, (_, i) => i / 1000 - reach);

/** Rows of a motion of one second that nothing passes. */
const PICTURES: number = Math.ceil(1 / AutoMovieGeometryMotionSampling.FRAME_STEP) + 1;

describe("the rows at which a surface is marked", (): void => {
  test("a ball is read a third of its radius apart while it passes, and once for each picture beyond", (): void => {
    // It comes from 9 m away and leaves as far, 0.6 m in each picture.
    const { seconds, places, whole, reads } = follow((second) => 18 * second - 9, 0.02);
    assert.equal(whole, true);
    assert.equal(places.length, seconds.length);
    assert.equal(reads, seconds.length);
    let near: number = 0;
    for (let row: number = 1; row < places.length; ++row) {
      const [from, to] = [places[row - 1]!.position.x, places[row]!.position.x];
      assert.ok(seconds[row]! > seconds[row - 1]!);
      if (Math.max(from, to) <= -1 - RADIUS || Math.min(from, to) >= 1 + RADIUS) continue;
      ++near;
      assert.ok(to - from <= RADIUS / 3 + 1e-9, `${from} to ${to}`);
    }
    // So many rows are needed to cross the 2 m of the floor.
    assert.ok(near >= Math.floor(2 / (RADIUS / 3)), `${near} rows`);
    // Only the pictures near the surface are divided, not all 18 m of the way.
    assert.ok(places.length < 18 / (RADIUS / 3) / 2, `${places.length} rows`);
  });

  test("a body that never comes near adds no row, however fast it is", (): void => {
    const { places, whole } = follow((second) => 100 + 1000 * second, 0);
    assert.equal(places.length, PICTURES);
    assert.equal(whole, true);
  });

  test("a ball that is too fast for its size is told, and its rows stay bounded", (): void => {
    // 2 m in a picture are 120 thirds of its radius.
    const { places, whole } = follow((second) => 60 * second - 30, 0.02);
    assert.equal(whole, false);
    assert.ok(places.length > PICTURES && places.length <= 64 * (PICTURES - 1) + 1, `${places.length} rows`);
  });

  test("the ridges between the rows of a ball and of a wheel stay below a seventieth of their radius", (): void => {
    const lying: number = Math.SQRT1_2;
    const wheel: IAutoMovieRigSolid = {
      kind: "cylinder", id: "wheel", material: "steel", radius: 0.3, halfLength: 0.02,
      // Its axis lies along z.
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: lying, y: 0, z: 0, w: lying } },
    };
    const speed: number = 5;
    const wayAt = (second: number): number => speed * (second - 0.5);
    const rolling = pass(wheel, (second) => [wayAt(second), 0.28, -wayAt(second) / 0.3]);
    const tracks = [
      { radius: RADIUS, deep: 0.01, ...pass(BALL, (second) => [1.9 * second - 0.95, 0.04, 0]) },
      { radius: 0.3, deep: 0.02, ...rolling },
    ];
    for (const { radius, deep, whole, presses } of tracks) {
      assert.equal(whole, true);
      const middles: readonly number[] = presses[0]!.places.map((place) => place!.position.x);
      for (const x of along(0.9)) {
        const nearest: number = Math.min(...middles.map((middle) => Math.abs(middle - x)));
        const depth: number = Math.sqrt(radius * radius - nearest * nearest) - (radius - deep);
        assert.ok(deep - depth < radius / 70, `${radius} at ${x}: ${depth} of ${deep}`);
      }
    }
    // Its spin moves no part of its outline, so a wheel that slides has the same rows.
    assert.deepEqual(rolling.seconds, pass(wheel, (second) => [wayAt(second), 0.28, 0]).seconds);
  });

  test("a blade that swings far from its joint covers every place of its track in five rows", (): void => {
    const half = { x: 0.02, y: 0.1, z: 0.1 };
    const arm: number = 0.9;
    // Its joint stands still 0.98 m over the floor, and its lower end passes 1 m from it.
    const { presses, whole } = pass({
      kind: "box", id: "blade", material: "steel", halfExtents: half,
      transform: { position: { x: 0, y: -arm, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    }, (second) => [0, 0.98, 2 * second - 1]);
    assert.equal(whole, true);
    const { places } = presses[0]!;
    // The lower end goes 67 mm in a picture, more than the 40 mm of the blade.
    const angles: readonly number[] = places.map((place) => 2 * Math.atan2(place!.rotation.z, place!.rotation.w));
    for (const x of along(0.15)) {
      const y: number = -0.002 - 0.98;
      const rows: number = angles.filter((angle) =>
        Math.abs(Math.cos(angle) * x + Math.sin(angle) * y) <= half.x &&
        Math.abs(Math.cos(angle) * y - Math.sin(angle) * x + arm) <= half.y).length;
      assert.ok(rows >= 5, `${rows} rows at ${x}`);
    }
    // It goes 2 m in steps of at least half a sixth of its width.
    assert.ok(places.length <= 2 * (2 / (0.04 / 6)) + PICTURES, `${places.length} rows`);
  });

  test("the place of matter is read closely only while it is laid", (): void => {
    const interval = { start: 0.41, end: 0.59 };
    // It goes 0.6 m in each picture.
    const rowsOf = (volume: number) =>
      pass(BALL, (second) => [18 * second - 9, 1, 0], 1, { interval, volume, radius: RADIUS });
    const { seconds, pieces, whole } = rowsOf(0.001);
    assert.equal(whole, true);
    const spots = pieces[0]!.spots[0]!;
    let pictures: number = 0;
    for (let row: number = 1; row < seconds.length; ++row) {
      const [from, to] = [seconds[row - 1]!, seconds[row]!];
      if (to > interval.start && from < interval.end)
        assert.ok(spots[row]!.x - spots[row - 1]!.x <= RADIUS / 3 + 1e-9, `${from} to ${to}`);
      else if (to - from > AutoMovieGeometryMotionSampling.FRAME_STEP - 1e-9) ++pictures;
    }
    // The interval touches 6 of the 30 pictures.
    assert.equal(PICTURES, 31);
    assert.equal(pictures, 24);
    assert.equal(rowsOf(0).seconds.length, PICTURES);
  });

  test("a motion without a length is read once", (): void => {
    const { seconds, places, whole } = follow(() => 0, 0.02, 0);
    assert.deepEqual(seconds, [0]);
    assert.equal(places.length, 1);
    assert.equal(whole, true);
  });
});
