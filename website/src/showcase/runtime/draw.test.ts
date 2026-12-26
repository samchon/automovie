import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieKinematicsRigAdmission, AutoMovieKinematicsTreeSweep } from "@automovie/kinematics";
import { AutoMovieMotionContact, AutoMovieMotionPosture } from "@automovie/motions";
import { AutoMovieRenderHumanPolygon } from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { FLOOR, FREE, type ISceneRecipe, START, frame, mark, place } from "../catalog/stage";
import { recipe } from "../recipes/everyday-pour-drink";
import { recipe as idle } from "../recipes/idle-quiet-stand";
import { declare } from "./declare";
import { draw, type IInspection } from "./draw";
import { prepare } from "./prepare";

test("places the polygon joints at rig rest before binding and after a change of root", (): void => {
  const compiler = new AutoMovieCompiler();
  try {
    const { declarations } = declare("rest", idle());
    compiler.replace(declarations);
    const actor = declarations[0]!;
    assert.equal(actor.type, "human");
    const body = compiler.model.product(actor, { type: "rig" }).value;
    const bones = compiler.model.product(actor, { type: "polygonBind" }).value;
    const humanoid = compiler.model.product(actor, { type: "humanoid" }).value;
    assert.ok(body && bones && humanoid);
    const rig = AutoMovieKinematicsRigAdmission.admit({ rig: body }).value;
    assert.ok(rig);
    const figure = AutoMovieRenderHumanPolygon.createFigure({ bones, humanoid, profile: body });
    try {
      const binding = figure.bindBody({ rig });
      const values = Float64Array.from(rig.coordinates, ({ rest }) => rest);
      const frames = (position: THREE.Vector3, rotation: THREE.Quaternion): Float64Array => {
        const { value } = AutoMovieKinematicsTreeSweep.sweep({
          rig,
          pose: {
            body: 0, values, rates: null, velocity: null,
            root: { position, rotation },
          },
          want: {},
        });
        assert.ok(value);
        return value.frames;
      };
      assert.ok(figure.drawing.bones.has("leftHand") && figure.drawing.bones.has("rightHand"));
      const check = (placed: Float64Array): void => {
        figure.object.updateMatrixWorld(true);
        rig.links.forEach(({ id }, index) => {
          const bone = figure.drawing.bones.get(id);
          if (!bone) return;
          const actual = new THREE.Vector3().setFromMatrixPosition(bone.matrixWorld);
          const expected = new THREE.Vector3().fromArray(placed, index * 7);
          // Double-precision matrix products of metre-scale poses.
          assert.ok(actual.distanceTo(expected) <= 1e-12, id);
        });
      };
      const root = figure.drawing.bones.get(rig.links[0]!.id)!;
      check(frames(root.getWorldPosition(new THREE.Vector3()), root.getWorldQuaternion(new THREE.Quaternion())));
      const moved = frames(new THREE.Vector3(1, 0.9, -2), new THREE.Quaternion(0, 1, 0, 0));
      binding.write({
        type: "present", frames: moved, values, velocities: null, rates: null,
        loose: [], looseSpeeds: null, cells: [],
      });
      check(moved);
    } finally {
      figure.dispose();
    }
  } finally {
    compiler.close();
  }
});

function fillCup() {
  return AutoMovieMotionPosture.play({
    id: "level", body: "cup", from: START, pace: { type: "eased" },
    keys: [
      { when: 0, values: [{ of: "filling", value: 0 }] },
      { when: 1, values: [{ of: "filling", value: 0.1 }] },
    ],
  });
}

test("plays the cup filling channel through mesh deformation and repeats an earlier seek", async (): Promise<void> => {
  const cup = recipe(1).props?.find(({ model }) => model.id === "cup");
  assert.ok(cup);
  const study: ISceneRecipe = {
    actors: [],
    props: [{ ...cup, fixed: true }],
    statements: [fillCup()],
    end: mark("level/end"),
    events: [{ id: "level/end", label: "End of filling" }],
    checks: ["Check the change of level."],
  };
  const session = prepare("levelStudy", structuredClone(study));
  let inspection: IInspection | undefined;
  const scene = draw(structuredClone(session.data), (review) => { inspection = review; }, session.close);
  try {
    assert.ok(inspection);
    assert.deepEqual(inspection.findings.slice(0, session.data.findings.length), session.data.findings);
    assert.deepEqual(scene.events, [{ id: "level/end", label: "End of filling", seconds: 1 }]);
    const body = scene.scene.getObjectByName("cup");
    assert.ok(body);
    async function level(second: number): Promise<number[]> {
      await scene.seek(second);
      const positions: number[] = [];
      body!.traverse((object) => {
        if (object instanceof THREE.Mesh && object.name === "contents")
          positions.push(...object.geometry.getAttribute("position").array);
      });
      return positions;
    }
    const empty = await level(0);
    const full = await level(1);
    const rising = await level(0.33);
    assert.ok(full.length && rising.length);
    assert.ok(full.every(Number.isFinite) && rising.every(Number.isFinite));
    assert.notDeepEqual(rising, empty);
    assert.notDeepEqual(rising, full);
    assert.deepEqual(await level(0), empty);
    assert.deepEqual(await level(1), full);
  } finally {
    scene.dispose();
  }
});

test("reads a held contact between events and never reuses a force at a different time", async (): Promise<void> => {
  const cup = recipe(1).props?.find(({ model }) => model.id === "cup");
  assert.ok(cup);
  const session = prepare("heldStudy", {
    actors: [],
    props: [{ ...cup, start: place(0, 0, 0) }],
    statements: [
      fillCup(),
      AutoMovieMotionContact.rest({
        id: "base", from: START, a: FLOOR, stance: FREE, lasts: mark("start", 0.75),
        b: {
          type: "offset", from: frame("cup"),
          by: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 1, w: 0 } },
        },
      }),
    ],
    end: mark("level/end"),
    events: [{ id: "level/end", label: "End of filling" }],
    checks: ["Check contact before and after release."],
  });
  const readings: number[] = [];
  let force = false;
  const scene = draw(structuredClone(session.data), () => {}, session.close, {
    type: "worker", requested: () => force,
    async read(second) {
      readings.push(second);
      return session.readLoads(second);
    },
  });
  try {
    async function kinds(second: number): Promise<string[]> {
      const marks = scene.prepareMarks!((kind) => kind === "contact" || (force && kind === "force"));
      await scene.seek(second);
      scene.scene.updateMatrixWorld(true);
      return marks(second).map(({ kind }) => kind).sort();
    }
    assert.deepEqual(await kinds(0.33), ["contact"]);
    assert.deepEqual(readings, []);
    force = true;
    assert.deepEqual(await kinds(0.33), ["contact", "force"]);
    assert.deepEqual(await kinds(1), []);
    assert.deepEqual(await kinds(0.33), ["contact", "force"]);
    assert.deepEqual(readings, [0.33, 1, 0.33]);
  } finally {
    scene.dispose();
  }
});
