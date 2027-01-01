import { AutoMovieGeometryPopulationRuntime } from "@automovie/geometry";
import type {
  IAutoMovieFilmView,
  IAutoMovieFormationMotion,
  IAutoMovieProductionReader,
  IAutoMovieSequenceGap,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import { preparePlacedPlay } from "../draw-session/preparePlacedPlay";
import { createModel } from "../test/engine/createModel";
import { createTestProduction } from "../test/engine/createTestProduction";
import { stageOne } from "../test/render/stageOne";
import { prepareFilmPopulations } from "./prepareFilmPopulations";

type Layer = ReturnType<IAutoMovieProductionReader["layer"]>;

const GAP: IAutoMovieSequenceGap = {
  type: "gap", id: "black", frames: 24, filler: { r: 0, g: 0, b: 0, a: 1, hex: null },
};

/** A boom that turns by 45 degrees each second for all of the 8 s of its staging. */
const BOOM: IAutoMovieStagedMotion = stageOne({
  links: ["raft", "boom"],
  joints: [{
    id: "boom", parent: "raft", child: "boom",
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    motion: { type: "axes", axes: [{ id: "swing", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: null, rest: 0 }] },
  }],
}, [{ times: [0, 8], coefficients: [0, 45, 0, 0] }]);

/** Two members, 2 m apart, that travel by 4 m from 1 s to 3 s of the clock of the scene. */
function crowd(id: string, riders: readonly number[] = []): IAutoMovieFilmView.ICrowd {
  const model = createModel(null);
  const record = AutoMovieGeometryPopulationRuntime.materializeCompiledPopulation({
    projectionRadii: new Map([[model.id, 0.4]]),
    population: {
      id, model: model.id, count: 2, facingDeg: 0, seed: 7, anchor: { x: 1, y: 0, z: 0 },
      layout: { kind: "grid", rows: 1, columns: 2, spacing: { x: 2, z: 1 } },
    },
  });
  const state = (x: number): IAutoMovieFormationMotion["from"] =>
    ({ translation: { x, y: 0, z: 0 }, facingOffsetDeg: 0, spacingScale: { lateral: 1, depth: 1 } });
  return {
    record,
    models: new Map([[record.lod[0]!.runtimeModel, model]]),
    motions: [{ id: "go", formation: id, start: 1, end: 3, from: state(0), to: state(4), easing: "linear" }],
    slotMotions: [],
    riders,
  };
}

/** A film whose plays show the given crowds, with what is read of it. */
function film(
  plays: Parameters<typeof createTestProduction>[0],
  shown: Readonly<Record<string, {
    readonly crowds?: readonly IAutoMovieFilmView.ICrowd[];
    readonly carriers?: readonly IAutoMovieFilmView.ICarrier[];
    readonly changes?: boolean;
  }>>,
) {
  const production: IAutoMovieProductionReader = createTestProduction(plays);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 1000);
  camera.position.z = 60;
  const asked: string[] = [];
  const state = { fails: false, shared: false };
  const populations = prepareFilmPopulations({
    scene, camera, height: 720, production, playAt: preparePlacedPlay(production),
    hasLayer: () => state.shared,
    readLayer: (entryId, seconds): Layer => {
      asked.push(entryId);
      const at = production.layerClock(state.fails ? "nothing" : entryId, seconds);
      if (!at.success) return at as unknown as Layer;
      const { crowds, carriers = [], changes = false } = shown[entryId]!;
      return { success: true, value: { view: {
        staged: { motion: BOOM },
        ...(crowds && {
          populationsChange: changes,
          populations: crowds.map((one): IAutoMovieFilmView.IPopulation =>
            ({ crowd: one, second: at.value.filmSecond, carried: [], carriers })),
        }),
      } } } as unknown as Layer;
    },
  });
  const groups = (): readonly THREE.Object3D[] => scene.children.filter(({ visible }) => visible);
  /** The way of a member of a crowd that is drawn at the first of two film seconds. */
  function way(slot: number, from: number, to: number, name?: string): AutoMovieRenderInspection.IPlacedSceneCollisionWay {
    populations.place(to);
    populations.place(from);
    scene.updateMatrixWorld(true);
    const group = groups().find((one) => name === undefined || one.name === `population:${name}`);
    assert.ok(group);
    const object = group.children[0]!;
    assert.ok(object instanceof THREE.InstancedMesh);
    object.geometry.computeBoundingBox();
    const world = new THREE.Matrix4();
    object.getMatrixAt((object.userData.automovieSlots as readonly number[]).indexOf(slot), world);
    return {
      object, slot, bounds: object.geometry.boundingBox!,
      world: world.premultiply(object.matrixWorld), from, to,
    };
  }
  return { populations, scene, asked, state, groups, way };
}

describe("prepareFilmPopulations", (): void => {
  test("keeps one object for a crowd over all pictures and shots that show it", (): void => {
    const [guard, choir] = [crowd("guard"), crowd("choir")];
    const { populations, scene, groups } = film(
      [{ shot: "a", duration: 4 }, { shot: "b", duration: 4 }, GAP, { shot: "a", duration: 4 }],
      { "play-0": { crowds: [guard] }, "play-1": { crowds: [choir, guard] }, "play-3": { crowds: [guard] } },
    );
    populations.place(0);
    const [first] = groups();
    assert.equal(first!.name, "population:guard");
    const x: number = first!.position.x;
    populations.place(2);
    // Half of the travel of 4 m has passed at 2 s.
    assert.deepEqual(groups(), [first]);
    assert.equal(first!.position.x, x + 2);
    populations.place(5);
    assert.deepEqual(groups().map(({ name }) => name).sort(), ["population:choir", "population:guard"]);
    assert.ok(groups().includes(first!));
    // The gap shows none, and the crowd returns as it was built.
    populations.place(8.5);
    assert.deepEqual(groups(), []);
    populations.place(9);
    assert.deepEqual(groups(), [first]);
    assert.equal(scene.children.length, 2);
    populations.dispose();
    populations.dispose();
    assert.equal(scene.children.length, 0);
    populations.place(0);
    assert.equal(scene.children.length, 0);
  });

  test("reads a play without crowds once", (): void => {
    const { populations, asked, groups } = film(
      [{ shot: "a", duration: 4 }, { shot: "b", duration: 4 }], { "play-0": {}, "play-1": { crowds: [crowd("guard")] } },
    );
    for (const second of [0, 1, 5, 2, 6, 3]) populations.place(second);
    assert.deepEqual(asked, ["play-0", "play-1", "play-1"]);
    assert.deepEqual(groups(), []);
    populations.dispose();
  });

  test("shows no crowd of a layer that cannot be read, and tells it once the play was known", (): void => {
    const { populations, state, groups } = film([{ shot: "a", duration: 4 }], { "play-0": { crowds: [crowd("guard")] } });
    state.fails = true;
    populations.place(0);
    // The refusal of a play that was never read is told with its environment.
    assert.deepEqual(populations.diagnostics().findings, []);
    state.fails = false;
    populations.place(1);
    assert.equal(groups().length, 1);
    state.fails = true;
    populations.place(2);
    assert.deepEqual(groups(), []);
    assert.ok(populations.diagnostics().findings.length > 0);
    state.shared = true;
    populations.place(2.5);
    assert.deepEqual(groups(), []);
    assert.deepEqual(populations.diagnostics().findings, []);
    state.shared = false;
    state.fails = false;
    populations.place(3);
    assert.equal(groups().length, 1);
    assert.deepEqual(populations.diagnostics().findings, []);
    populations.dispose();
  });

  test("retires the crowd that was shown longest ago once seven are built", (): void => {
    const crowds: readonly IAutoMovieFilmView.ICrowd[] =
      Array.from({ length: 7 }, (_, i) => crowd(`crowd-${i}`));
    const { populations, scene, way } = film(
      crowds.map((_, i) => ({ shot: `shot-${i}`, duration: 1 })),
      Object.fromEntries(crowds.map((one, i) => [`play-${i}`, { crowds: [one] }])),
    );
    const early = way(0, 0.1, 0.2, "crowd-0");
    const kept = way(0, 1.1, 1.2, "crowd-1");
    assert.equal(populations.straying(early), 0);
    for (let i: number = 2; i < 6; ++i) populations.place(i + 0.5);
    assert.equal(scene.children.length, 6);
    assert.equal(populations.straying(early), 0);
    populations.place(6.5);
    assert.deepEqual(
      scene.children.map(({ name }) => name).sort(), [1, 2, 3, 4, 5, 6].map((i) => `population:crowd-${i}`),
    );
    // What was drawn of the retired crowd is nobody's now.
    assert.equal(populations.straying(early), Infinity);
    assert.equal(populations.straying(kept), 0);
    populations.dispose();
  });

  test("bounds a member between two film seconds on the clock of its scene", (): void => {
    // The play begins at 1 s of the shot and runs at twice its speed.
    const { populations, scene, way } = film(
      [{ shot: "a", duration: 4, start: 1, rate: 2 }], { "play-0": { crowds: [crowd("guard")] } },
    );
    // Film seconds 0 to 1 are 1 s to 3 s of the scene, in which the unit travels by 4 m.
    const moving = way(0, 0, 1);
    const bound: number = populations.straying(moving);
    assert.ok(bound >= 4 && bound < 4.001, `${bound} m`);
    const half: number = populations.straying(way(1, 0.25, 0.75));
    assert.ok(half >= 2 && half < 2.001, `${half} m`);
    assert.equal(populations.straying(way(1, 1, 2)), 0);
    // A matrix above the group is one that these clocks know nothing of.
    scene.position.x = 1;
    scene.updateMatrixWorld(true);
    assert.equal(populations.straying(moving), Infinity);
    populations.dispose();
  });

  test("knows nothing over a cut, of a changing place, of no member and of a play that it has not read", (): void => {
    const guard: IAutoMovieFilmView.ICrowd = crowd("guard");
    const { populations, way } = film(
      [{ shot: "a", duration: 1 }, { shot: "b", duration: 1 }, GAP, { shot: "c", duration: 1 }, { shot: "d", duration: 1 }],
      {
        "play-0": { crowds: [guard] }, "play-1": { crowds: [guard] },
        "play-3": { crowds: [guard], changes: true }, "play-4": { crowds: [guard] },
      },
    );
    const still = way(0, 0.2, 0.4);
    assert.equal(populations.straying(still), 0);
    assert.equal(populations.straying(way(0, 0.9, 1.1)), Infinity);
    // One play before and another after the gap.
    populations.place(1.9);
    assert.equal(populations.straying({ ...still, from: 1.9, to: 3.1 }), Infinity);
    assert.equal(populations.straying(way(0, 3.2, 3.4)), Infinity);
    assert.equal(populations.straying({ ...still, from: 4.2, to: 4.4 }), Infinity);
    const { slot, ...whole } = still;
    assert.equal(slot, 0);
    assert.equal(populations.straying(whole), Infinity);
    assert.equal(populations.straying({ ...still, object: new THREE.Mesh() }), Infinity);
    assert.equal(populations.straying(still), 0);
    populations.dispose();
  });

  test("adds the straying of the link that carries a seat, and knows nothing of one without it", (): void => {
    const guard: IAutoMovieFilmView.ICrowd = crowd("guard", [0, 1]);
    const plays: Parameters<typeof film>[0] = [{ shot: "a", duration: 8 }];
    const seated = film(plays, { "play-0": { crowds: [guard], carriers: [{ slots: [0], body: "body", link: "boom" }] } });
    // From 4 s to 6 s the cues rest, and the boom turns by a quarter.
    const seat = seated.way(0, 4, 6);
    let farthest: number = 0;
    for (const x of [seat.bounds.min.x, seat.bounds.max.x])
      for (const z of [seat.bounds.min.z, seat.bounds.max.z]) {
        const corner = new THREE.Vector3(x, 0, z).applyMatrix4(seat.world);
        farthest = Math.max(farthest, Math.hypot(corner.x, corner.z));
      }
    const bound: number = seated.populations.straying(seat);
    // The middle of a quarter arc is off its chord by `r (1 - cos 45°)`.
    assert.ok(bound >= farthest * (1 - Math.SQRT1_2) && bound < Infinity, `${bound} m`);
    // The other seat has no carrier that is known.
    assert.equal(seated.populations.straying(seated.way(1, 4, 6)), Infinity);
    seated.populations.dispose();

    // The raft below the boom rests, so its seat strays by nothing.
    const resting = film(plays, { "play-0": { crowds: [guard], carriers: [{ slots: [0, 1], body: "body", link: "raft" }] } });
    assert.equal(resting.populations.straying(resting.way(1, 4, 6)), 0);
    resting.populations.dispose();
  });
});
