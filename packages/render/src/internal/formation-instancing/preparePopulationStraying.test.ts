import { AutoMovieGeometryPopulationRuntime } from "@automovie/geometry";
import type {
  IAutoMovieCompiledPopulation,
  IAutoMovieFormationMotion,
  IAutoMovieFormationMotionState,
  IAutoMovieFormationSlotMotion,
  IAutoMovieFormationSlotState,
  IAutoMoviePopulationDesign,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderPopulationObject } from "../../scene/formation/IAutoMovieRenderPopulationObject";
import { createModel } from "../test/engine/createModel";
import { buildPopulation } from "./buildPopulation";

const UPRIGHT: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** Turned by 40 degrees about an axis that no other turn of the cases shares. */
const LEANT: IAutoMovieQuaternion = (() => {
  const { x, y, z, w } = new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(2, 1, -2).normalize(), THREE.MathUtils.degToRad(40),
  );
  return { x, y, z, w };
})();

function unit(state: Partial<IAutoMovieFormationMotionState> = {}): IAutoMovieFormationMotionState {
  return {
    translation: { x: 0, y: 0, z: 0 }, facingOffsetDeg: 0, spacingScale: { lateral: 1, depth: 1 }, ...state,
  };
}

function own(state: Partial<IAutoMovieFormationSlotState> = {}): IAutoMovieFormationSlotState {
  return { present: true, offset: { x: 0, y: 0, z: 0 }, facingOffsetDeg: 0, ...state };
}

function cue(
  start: number,
  end: number,
  to: Partial<IAutoMovieFormationMotionState>,
  rest: Partial<IAutoMovieFormationMotion> = {},
): IAutoMovieFormationMotion {
  return { id: `cue-${start}-${end}`, formation: "guard", start, end, from: unit(), to: unit(to), easing: "linear", ...rest };
}

/** A box of the crowd over time, read from the matrices that are uploaded. */
interface ICrowd {
  readonly built: IAutoMovieRenderPopulationObject;
  readonly population: IAutoMovieCompiledPopulation;
  meshOf(slot: number): THREE.InstancedMesh;
  worldAt(slot: number, second: number): THREE.Matrix4;
}

/**
 * Three members that stand apart in height, heading and handedness, of a population
 * that is off the origin and turned.
 */
function crowd(props: {
  readonly motions?: readonly IAutoMovieFormationMotion[];
  readonly slotMotions?: readonly IAutoMovieFormationSlotMotion[];
  readonly heroes?: IAutoMoviePopulationDesign["heroes"];
  readonly riders?: readonly number[];
  readonly carried?: (second: number) => IAutoMovieRigidTransform;
  readonly edit?: (population: IAutoMovieCompiledPopulation) => void;
} = {}): ICrowd {
  const model = createModel(null);
  const population: IAutoMovieCompiledPopulation =
    AutoMovieGeometryPopulationRuntime.materializeCompiledPopulation({
      projectionRadii: new Map([[model.id, 0.4]]),
      population: {
        id: "guard", model: model.id, count: 3, facingDeg: 30, seed: 7, anchor: { x: 5, y: 1, z: -3 },
        layout: { kind: "explicit", transforms: [
          { id: "a", translation: { x: 0.5, y: 0, z: 0 }, rotation: UPRIGHT, scale: { x: 1, y: 1, z: 1 } },
          { id: "b", translation: { x: 2, y: 0.5, z: 1 }, rotation: LEANT, scale: { x: 1, y: 2, z: 1 } },
          { id: "c", translation: { x: -1.5, y: 0, z: 3 }, rotation: UPRIGHT, scale: { x: -1, y: 1.2, z: 1 } },
        ] },
        ...(props.heroes && { heroes: props.heroes }),
      },
    });
  props.edit?.(population);
  const built: IAutoMovieRenderPopulationObject = buildPopulation({
    population,
    models: new Map([[population.lod[0]!.runtimeModel, model]]),
    motions: props.motions ?? [],
    slotMotions: props.slotMotions ?? [],
    riders: props.riders ?? [],
  }).value;
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 1000);
  camera.position.z = 60;
  function meshOf(slot: number): THREE.InstancedMesh {
    const mesh = built.object.children.find((child): child is THREE.InstancedMesh =>
      child instanceof THREE.InstancedMesh &&
      (child.userData.automovieSlots as readonly number[]).includes(slot));
    assert.ok(mesh);
    if (mesh.geometry.boundingBox === null) mesh.geometry.computeBoundingBox();
    return mesh;
  }
  return {
    built,
    population,
    meshOf,
    worldAt: (slot, second) => {
      const { riders, carried } = props;
      built.update(camera, 720, second, undefined,
        riders && carried ? [{ slots: riders, delta: carried(second) }] : undefined);
      built.object.updateMatrixWorld(true);
      const mesh: THREE.InstancedMesh = meshOf(slot);
      const matrix = new THREE.Matrix4();
      mesh.getMatrixAt((mesh.userData.automovieSlots as readonly number[]).indexOf(slot), matrix);
      return matrix.premultiply(mesh.matrixWorld);
    },
  };
}

function corners(box: THREE.Box3, world: THREE.Matrix4): readonly THREE.Vector3[] {
  return Array.from({ length: 8 }, (_, i) => new THREE.Vector3(
    i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z,
  ).applyMatrix4(world));
}

function strayingOf(
  { built, meshOf, worldAt }: ICrowd,
  slot: number,
  start: number,
  end: number,
  carrierOf?: (points: readonly THREE.Vector3[]) => IAutoMovieRenderPopulationObject.ICarrier,
): number {
  const object: THREE.InstancedMesh = meshOf(slot);
  const bounds: THREE.Box3 = object.geometry.boundingBox!;
  const world: THREE.Matrix4 = worldAt(slot, start);
  return built.straying({
    object, slot, bounds, world, start, end,
    ...(carrierOf && { carrier: carrierOf(corners(bounds, world)) }),
  });
}

/** The farthest that a drawn corner is from its even straight way, at many moments of the span. */
function strayed({ meshOf, worldAt }: ICrowd, slot: number, start: number, end: number): number {
  const box: THREE.Box3 = meshOf(slot).geometry.boundingBox!;
  const first: readonly THREE.Vector3[] = corners(box, worldAt(slot, start));
  const last: readonly THREE.Vector3[] = corners(box, worldAt(slot, end));
  let most: number = 0;
  for (let i: number = 0; i <= 120; ++i) {
    const share: number = i / 120;
    for (const [j, point] of corners(box, worldAt(slot, start + share * (end - start))).entries())
      most = Math.max(most, point.distanceTo(first[j]!.clone().lerp(last[j]!, share)));
  }
  return most;
}

const SPANS: readonly (readonly [number, number])[] = [
  // The whole cue, a part of it, one that ends or starts on it, and one around it.
  [1, 3], [1.2, 1.7], [0.5, 1], [3, 3.5], [0.5, 4], [2.9, 3], [1.99, 2.01],
];

describe("preparePopulationStraying", (): void => {
  test("bounds each drawn corner under every kind of cue of the unit", (): void => {
    for (const [name, motions] of [
      ["travel that eases", [cue(1, 3, { translation: { x: 6, y: 1, z: -2 } }, { easing: "easeInOut" })]],
      ["a turn past half a circle", [cue(1, 3, { facingOffsetDeg: 270 }, { easing: "easeIn" })]],
      ["several turns", [cue(1, 3, { facingOffsetDeg: -900 })]],
      ["a tilt with travel and turn", [cue(1, 3, { tilt: LEANT, facingOffsetDeg: 80, translation: { x: -2, y: 3, z: 1 } })]],
      ["unequal spacing", [cue(1, 3, { spacingScale: { lateral: 2.5, depth: 0.25 } }, { easing: "easeOut" })]],
      ["spacing that changes sides", [cue(1, 3, { spacingScale: { lateral: -1.5, depth: 1 }, facingOffsetDeg: 45 })]],
      ["a step", [cue(1, 3, { translation: { x: 4, y: 0, z: 0 }, facingOffsetDeg: 120 }, { easing: "step" })]],
      ["a jump at the start", [cue(1, 3, {}, { from: unit({ translation: { x: 0, y: 5, z: 0 }, facingOffsetDeg: 60 }) })]],
      ["cues that touch", [
        cue(1, 2, { translation: { x: 3, y: 0, z: 0 } }),
        cue(2, 3, { translation: { x: 3, y: 0, z: 3 }, facingOffsetDeg: 90 }, { from: unit({ translation: { x: 3, y: 0, z: 0 } }) }),
      ]],
      ["cues that overlap", [
        cue(1, 3, { translation: { x: 3, y: 0, z: 0 }, facingOffsetDeg: 90 }),
        cue(2, 2.5, { translation: { x: 0, y: 2, z: 0 }, tilt: LEANT }),
      ]],
    ] as readonly (readonly [string, readonly IAutoMovieFormationMotion[]])[]) {
      const guard: ICrowd = crowd({ motions });
      let most: number = 0;
      for (const [start, end] of SPANS)
        for (const slot of [0, 1, 2]) {
          const bound: number = strayingOf(guard, slot, start, end);
          const drawn: number = strayed(guard, slot, start, end);
          assert.ok(bound < Infinity, `${name} ${slot} ${start}-${end} is unknown`);
          assert.ok(drawn <= bound, `${name} ${slot} ${start}-${end}: ${drawn} m over ${bound} m`);
          most = Math.max(most, drawn);
        }
      // The way does bend, so a bound of the ends alone would have failed.
      assert.ok(most > 0.05, `${name} strays ${most} m only`);
      guard.built.dispose();
    }
  });

  test("gives exactly nothing while no cue acts on the member", (): void => {
    const guard: ICrowd = crowd({
      motions: [cue(1, 3, { translation: { x: 4, y: 0, z: 0 }, facingOffsetDeg: 200 })],
      slotMotions: [{
        id: "step-out", formation: "guard", slots: [1], start: 5, end: 6, easing: "linear",
        from: own(), to: own({ offset: { x: 1, y: 0, z: 0 } }),
      }],
    });
    for (const slot of [0, 1, 2])
      for (const [start, end] of [[0, 0.99], [3, 4.99], [6, 60]] as const)
        assert.equal(strayingOf(guard, slot, start, end), 0, `${slot} ${start}-${end}`);
    // The cue of one member leaves the others at rest.
    assert.ok(strayingOf(guard, 1, 5, 6) > 0);
    assert.equal(strayingOf(guard, 0, 5, 6), 0);
    assert.equal(strayingOf(guard, 2, 5, 6), 0);
    guard.built.dispose();
  });

  test("bounds a member that its own cue moves inside a moving unit", (): void => {
    const guard: ICrowd = crowd({
      motions: [cue(1, 3, { translation: { x: 2, y: 0, z: 2 }, facingOffsetDeg: 150, spacingScale: { lateral: 1.5, depth: 2 } })],
      slotMotions: [
        { id: "fall", formation: "guard", slots: [0, 1, 2], start: 1.5, end: 2.5, easing: "easeIn",
          from: own(), to: own({ offset: { x: 0, y: -0.2, z: 1.5 }, tilt: LEANT, facingOffsetDeg: -240 }) },
        { id: "rise", formation: "guard", slots: [1, 2], start: 2.75, end: 3.5, easing: "easeOut",
          from: own({ offset: { x: 1, y: 0, z: 0 } }), to: own() },
      ],
    });
    for (const slot of [0, 1, 2])
      for (const [start, end] of [...SPANS, [2.6, 2.8], [2.5, 3.5]] as const) {
        const bound: number = strayingOf(guard, slot, start, end);
        const drawn: number = strayed(guard, slot, start, end);
        assert.ok(bound < Infinity && drawn <= bound, `${slot} ${start}-${end}: ${drawn} m over ${bound} m`);
      }
    guard.built.dispose();
  });

  test("bounds a member on a carrier that turns and travels", (): void => {
    const RATE: number = 0.8;
    const axisAt = (t: number): THREE.Vector3 => new THREE.Vector3(2 + 1.5 * t, 0.2 * t, 1);
    // A raft that turns evenly about an axis, which itself travels evenly.
    const raft = (t: number): IAutoMovieRigidTransform => {
      const turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), RATE * t);
      const { x, y, z } = axisAt(0).negate().applyQuaternion(turn).add(axisAt(t));
      return { position: { x, y, z }, rotation: { x: turn.x, y: turn.y, z: turn.z, w: turn.w } };
    };
    // A point on it has the acceleration `RATE² r` and leaves its line by an eighth of that times the span squared.
    const carrierOf = (start: number, end: number) =>
      (points: readonly THREE.Vector3[]): IAutoMovieRenderPopulationObject.ICarrier => {
        const axis: THREE.Vector3 = axisAt(start);
        const radius: number = Math.max(...points.map(({ x, z }) => Math.hypot(x - axis.x, z - axis.z)));
        const reach: number = Math.max(...points.map((point) => point.distanceTo(axis)));
        return {
          straying: (RATE ** 2 * radius * (end - start) ** 2) / 8,
          extent: Math.max(axis.length(), axisAt(end).length()) + reach,
        };
      };
    const slotMotions: readonly IAutoMovieFormationSlotMotion[] = [{
      id: "wave", formation: "guard", slots: [2], start: 1, end: 3, easing: "easeInOut",
      from: own(), to: own({ offset: { x: 0.5, y: 0, z: 0 }, facingOffsetDeg: 180 }),
    }];
    for (const motions of [[], [cue(1, 3, { translation: { x: 1, y: 0, z: 2 }, facingOffsetDeg: 100, tilt: LEANT })]]) {
      const guard: ICrowd = crowd({ motions, slotMotions, riders: [0, 2], carried: raft });
      for (const slot of [0, 2])
        for (const [start, end] of SPANS) {
          const bound: number = strayingOf(guard, slot, start, end, carrierOf(start, end));
          const drawn: number = strayed(guard, slot, start, end);
          assert.ok(bound < Infinity && drawn <= bound, `${slot} ${start}-${end}: ${drawn} m over ${bound} m`);
          // Nothing is known of a rider whose carrier is not.
          assert.equal(strayingOf(guard, slot, start, end), Infinity);
          assert.equal(strayingOf(guard, slot, start, end, () => ({ straying: Infinity, extent: 1 })), Infinity);
        }
      guard.built.dispose();
    }
  });

  test("gives a resting rider what its carrier strays, and nothing on one that rests", (): void => {
    const guard: ICrowd = crowd({
      motions: [cue(1, 3, { translation: { x: 1, y: 0, z: 0 } })], riders: [0],
    });
    assert.equal(strayingOf(guard, 0, 4, 5, () => ({ straying: 0, extent: 9 })), 0);
    // A jump of the carrier strays the seat by its length, and only rounding is added.
    const jumped: number = strayingOf(guard, 0, 4, 5, () => ({ straying: 0.25, extent: 9 }));
    assert.ok(jumped >= 0.25 && jumped < 0.2501, `${jumped} m`);
    // The cues move the member on a carrier that rests.
    assert.ok(strayingOf(guard, 0, 1, 3, () => ({ straying: 0, extent: 9 })) >= 1);
    // What carries others says nothing of a member that is no rider.
    assert.equal(strayingOf(guard, 1, 4, 5, () => ({ straying: Infinity, extent: 9 })), 0);
    guard.built.dispose();
  });

  test("knows nothing while a layout acts, a member switches or another level can show", (): void => {
    const formed: ICrowd = crowd({ motions: [
      cue(1, 3, {}, { layout: { kind: "grid", rows: 1, columns: 3, spacing: { x: 2, z: 2 } } }),
      cue(4, 5, { translation: { x: 1, y: 0, z: 0 } }),
    ] });
    for (const [start, end, known] of [[0, 0.9, true], [0.5, 1.5, false], [2, 2.5, false], [2, 3.5, false], [4, 5, true]] as const)
      assert.equal(strayingOf(formed, 0, start, end) < Infinity, known, `${start}-${end}`);
    assert.ok(strayed(formed, 0, 4, 5) <= strayingOf(formed, 0, 4, 5));
    formed.built.dispose();

    const gone: ICrowd = crowd({ slotMotions: [{
      id: "leave", formation: "guard", slots: [1], start: 1, end: 3, easing: "linear", from: own(), to: own({ present: false }),
    }] });
    for (const [start, end, known] of [[0, 0.9, true], [2, 3, false], [2.5, 4, false], [3.5, 4, true]] as const) {
      assert.equal(strayingOf(gone, 1, start, end) < Infinity, known, `${start}-${end}`);
      assert.equal(strayingOf(gone, 0, start, end), 0);
    }
    gone.built.dispose();

    // The hero takes the slot from 2 s and gives it back at 3 s.
    const led: ICrowd = crowd({ heroes: [{ slot: 2, actor: "captain", from: 2, to: 3 }] });
    for (const [start, end, known] of [
      [0, 1.9, true], [1, 2, false], [2, 2.5, true], [1, 4, false], [2.5, 3, false], [3, 4, true],
    ] as const)
      assert.equal(strayingOf(led, 2, start, end) < Infinity, known, `${start}-${end}`);
    led.built.dispose();

    const tiered: ICrowd = crowd({ edit: ({ prototypes, lod: [tier] }) => {
      prototypes[0]!.lod = [
        { ...tier!, tier: "near", minimumPixels: 100, deadband: 0 },
        { ...tier!, tier: "far", minimumPixels: 0, deadband: 0 },
      ];
    } });
    assert.equal(strayingOf(tiered, 0, 0, 1), Infinity);
    tiered.built.dispose();
  });

  test("knows nothing of a foreign mesh, an empty box or a span that does not run", (): void => {
    const guard: ICrowd = crowd();
    const object: THREE.InstancedMesh = guard.meshOf(0);
    const bounds: THREE.Box3 = object.geometry.boundingBox!;
    const way: IAutoMovieRenderPopulationObject.IWay = {
      object, slot: 0, bounds, world: guard.worldAt(0, 0), start: 0, end: 1,
    };
    assert.equal(guard.built.straying(way), 0);
    for (const edit of [
      { object: guard.built.object }, { object: object.clone() }, { bounds: new THREE.Box3() },
      { end: 0 }, { start: 2 }, { end: NaN },
    ])
      assert.equal(guard.built.straying({ ...way, ...edit }), Infinity, Object.keys(edit).join());
    guard.built.dispose();
  });

  test("bounds the unit once for all members that are asked about one span", (): void => {
    let reads: number = 0;
    const from: IAutoMovieFormationMotionState = unit();
    const guard: ICrowd = crowd({ motions: [{
      ...cue(1, 3, { translation: { x: 4, y: 0, z: 0 } }),
      get from() { ++reads; return from; },
    }] });
    const ways: readonly IAutoMovieRenderPopulationObject.IWay[] = [0, 1, 2].map((slot) => ({
      object: guard.meshOf(slot), slot, bounds: guard.meshOf(slot).geometry.boundingBox!,
      world: guard.worldAt(slot, 1), start: 1, end: 2,
    }));
    const readsOf = (task: () => unknown): number => {
      reads = 0;
      task();
      return reads;
    };
    const once: number = readsOf(() => guard.built.straying(ways[0]!));
    assert.ok(once > 0);
    assert.equal(readsOf(() => ways.map((way) => guard.built.straying(way))), 0);
    // Another span is bounded anew, which is what each member would cost alone.
    assert.equal(readsOf(() => guard.built.straying({ ...ways[1]!, end: 2.5 })), once);
    guard.built.dispose();
  });
});
