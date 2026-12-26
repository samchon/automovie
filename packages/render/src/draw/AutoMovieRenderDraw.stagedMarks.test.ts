import type {
  IAutoMovieFilmView,
  IAutoMovieMark,
  IAutoMovieStagedLoad,
  IAutoMovieStagedRelation,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { AutoMovieRenderDraw as Draw } from "../index";
import { listStagedMarks } from "../internal/production-admission/listStagedMarks";

const origin = { x: 0, y: 0, z: 0 };
const rotation = { ...origin, w: 1 };
const interval = { start: 0, end: 3 };

/** A line of links along +Y and one relation at the tip per load slot. */
function placed(id: string, heights: readonly number[], count: number): IAutoMovieFilmView.IStaged {
  const links = heights.map((_, i) => ({
    id: String(i), parent: i - 1, joint: i - 1, last: heights.length - 1, first: -1, count: 0,
  }));
  const relations: IAutoMovieStagedRelation[] = Array.from({ length: count }, (_, i) => ({
    statement: { path: [String(i)], passes: [] }, interval, lead: -1,
    a: { type: "fixed", body: -1, link: -1, site: -1, transform: { position: origin, rotation } },
    b: { type: "fixed", body: 0, link: heights.length - 1, site: -1,
      transform: { position: { ...origin, x: i }, rotation } },
  }));
  return {
    motion: {
      type: "staged-motion", staging: id, digest: id, interval, relations,
      events: [], instants: [], orders: [], curves: [],
      bodies: [{
        id, exists: [interval], placements: [], loose: [],
        coordinates: new Int32Array(), still: new Float64Array(),
        rig: {
          digest: id, links, mass: null, coordinates: [], sites: [], shares: [],
          couplings: [], ends: [], carriers: [], symmetries: [],
          rig: {
            type: "rig", id,
            links: links.map(({ id }) => ({ id, mass: null, solids: [] })),
            joints: links.slice(1).map(({ id, parent }) => ({
              id: "join" + id, parent: String(parent), child: id,
              motion: { type: "axes", axes: [] },
              frame: { position: { ...origin, y: heights[parent + 1]! - heights[parent]! }, rotation },
            })),
          },
        },
      }],
    },
    sample: {
      second: 1, side: "right", relations: Int32Array.from(relations.keys()),
      bodies: [{
        type: "present", values: new Float64Array(), velocities: null, rates: null,
        loose: [], looseSpeeds: null, cells: [],
        frames: Float64Array.from(heights.flatMap((y) => [0, y, 0, 0, 0, 0, 1])),
      }],
    },
  };
}

function load(x: number): IAutoMovieStagedLoad.ILoaded {
  return { type: "loaded", point: origin, force: { ...origin, x }, moment: origin };
}

function near(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  // Metres, the same world-space tolerance as the film's force scale check.
  expected.forEach((v, i) => assert.ok(Math.abs(actual[i]! - v) < 1e-9, JSON.stringify(actual)));
}

test("places staged marks through the model parent and cropped camera of the film", () => {
  const scene = new THREE.Scene();
  const mount = new THREE.Group();
  const model = new THREE.Group();
  mount.name = "deck";
  model.name = "arm";
  mount.position.set(3, 1, 0);
  mount.quaternion.set(0, 0, Math.SQRT1_2, Math.SQRT1_2);
  model.position.set(99, 0, 0);
  scene.add(mount.add(model));
  const camera = new THREE.PerspectiveCamera(90, 1, 0.1, 100);
  const dolly = new THREE.Group();
  dolly.add(camera);
  dolly.position.z = 8;
  camera.setViewOffset(800, 800, 0, 0, 800, 400);
  let bindings: number = 0;
  const props: Draw.IStagedMarksProps = {
    ...placed("arm", [0, 2, 5], 1), scene, camera,
    kinds: new Set(["joint", "bone", "contact", "force"]),
    loads: [load(3)],
    objectOf: () => { ++bindings; return model; },
  };
  const result = Draw.stagedMarks(props);
  assert.ok(result.success);
  assert.equal(bindings, 1);
  assert.deepEqual(result.value.map(({ path }) => path), [
    "deck/arm/joint", "deck/arm/bone", "deck/arm/contact", "deck/arm/force",
  ]);
  const [joints, bones, contact, force] = result.value.map(({ shape }) => shape);
  assert.ok(joints?.type === "points" && bones?.type === "segments");
  near(joints.points, [1, 1, 0, -2, 1, 0]);
  near(bones.points, [3, 1, 0, 1, 1, 0, 1, 1, 0, -2, 1, 0]);
  assert.ok(contact?.type === "points" && force?.type === "arrows");
  near(contact.points, [-2, 1, 0]);
  near(force.origins, [3, 1, 0]);
  // At depth 8 the full image is 16 m high. The upper half covers only 8 m.
  near(force.vectors, [0, 2, 0]);
  assert.deepEqual(result.value, listStagedMarks({ ...props, loads: () => props.loads! }));
});

test("draws unbound staged contacts without reading unrequested loads", () => {
  const state = placed("buoy", [0.1], 1);
  const props: Draw.IStagedMarksProps = {
    ...state, kinds: new Set(["joint", "bone", "contact"]),
    objectOf: () => undefined, scene: new THREE.Scene(), camera: new THREE.OrthographicCamera(),
    get loads(): never { return assert.fail("the request excludes force"); },
  };
  const drawn = Draw.stagedMarks(props);
  assert.ok(drawn.success);
  assert.deepEqual(drawn.value.map(({ path }) => path), ["buoy/contact"]);
  const contact = drawn.value[0]!.shape;
  assert.ok(contact.type === "points");
  near(contact.points, [0, 0.1, 0]);
  const absent = Draw.stagedMarks({
    ...state, kinds: new Set(["joint", "bone"]), camera: props.camera, scene: props.scene,
    objectOf: () => assert.fail("an absent body has no drawing"),
    sample: { ...state.sample, bodies: [{ type: "absent" }], relations: new Int32Array() },
  });
  assert.deepEqual(absent.value, []);
});

test("keeps staged force direction at extreme scales and flags only unknown loads", () => {
  const camera = new THREE.OrthographicCamera(-10, 10, 8, -8, 0.1, 50);
  camera.zoom = 2;
  camera.updateProjectionMatrix();
  for (const value of [1e200, 1e-200]) {
    const props: Draw.IStagedMarksProps = {
      ...placed("buoy", [0.1], 4), scene: new THREE.Scene(), camera,
      objectOf: () => undefined, kinds: new Set(["force"]),
      loads: [load(-value), null, { type: "unknown", missing: "density" }, load(value / 2)],
    };
    const result = Draw.stagedMarks(props);
    assert.ok(result.success);
    assert.deepEqual(result.value.map(({ flagged }) => flagged), [false, true, false]);
    const [a, unknown, b] = result.value.map(({ shape }) => shape);
    assert.ok(a?.type === "arrows" && unknown?.type === "points" && b?.type === "arrows");
    near(a.vectors, [-2, 0, 0]);
    near(b.vectors, [1, 0, 0]);
    near(unknown.points, [2, 0.1, 0]);
    assert.match(result.value[1]!.label, /density/u);
    assert.deepEqual(result.value, listStagedMarks({ ...props, loads: () => props.loads! }));
  }
});

test("reports staged load omissions, excess and inactive entries alongside valid marks", () => {
  const state = placed("latch", [0, 0.15], 2);
  const props: Draw.IStagedMarksProps = {
    ...state, sample: { ...state.sample, relations: Int32Array.of(0) },
    scene: new THREE.Scene(), camera: new THREE.OrthographicCamera(-1, 1, 4, -4),
    objectOf: () => undefined, kinds: new Set(["contact", "force"]),
  };
  const sparse = new Array<IAutoMovieStagedLoad | null>(2);
  sparse[0] = load(2);
  const clean = Draw.stagedMarks({ ...props, loads: [load(2), null] });
  assert.ok(clean.success);
  assert.deepEqual(clean.value.map(({ kind }) => kind), ["contact", "force"]);
  const overflow = Draw.stagedMarks({
    ...props, loads: [{ ...load(1), force: { x: Number.MAX_VALUE, y: Number.MAX_VALUE, z: 0 } }, null],
  });
  assert.ok(!overflow.success);
  assert.deepEqual(overflow.errors.map(({ kind, path }) => [kind, path]), [["range", "$.loads[0].force"]]);
  assert.deepEqual(overflow.value, clean.value.slice(0, 1));
  for (const [loads, reason, path] of [
    [undefined, "missing", "$.loads"],
    [[load(2)], "range", "$.loads.length"],
    [[load(2), null, load(400)], "range", "$.loads.length"],
    [sparse, "missing", "$.loads[1]"],
    [[load(2), load(400)], "temporal", "$.loads[1]"],
  ] as const) {
    const result = Draw.stagedMarks({ ...props, ...(loads ? { loads } : {}) });
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map((error) => [error.kind, error.path]), [[reason, path]]);
    const expected: readonly IAutoMovieMark[] = loads ? clean.value : clean.value.slice(0, 1);
    assert.deepEqual(result.value, expected);
    const packet = Draw.reportMarkFindings(undefined, "stage", { filmTime: 3 }, result.errors);
    assert.equal(packet?.findings[0]?.source, result.errors[0]);
  }
});
