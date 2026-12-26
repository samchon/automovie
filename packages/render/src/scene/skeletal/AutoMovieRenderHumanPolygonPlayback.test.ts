import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigidTransform,
  IAutoMovieStagedSamplePresent,
} from "@automovie/interface";
import { AutoMovieKinematicsRigAdmission, AutoMovieKinematicsTreeSweep } from "@automovie/kinematics";
import { AutoMovieRenderHumanPolygon, type IAutoMovieRenderBodyBinding } from "../../index";

import { Box3, DoubleSide, FrontSide, Mesh, MeshStandardMaterial, type Object3D, Quaternion, Vector3 } from "three";

import { readCollisionJointedBody } from "../../internal/collision-inspection/readCollisionJointedBody";
import { readDrawFaults } from "../../internal/draw-faults/readDrawFaults";
import { createHumanPolygonFixture } from "../../internal/test/human/createHumanPolygonFixture";
import type { IAutoMovieRenderFigureBonePlacement } from "./IAutoMovieRenderFigureBonePlacement";

const person = {
  id: "performer", type: "human", massKg: 78.5,
  prior: { type: "mass", ageYears: 27, massKg: 78.5 },
  parameters: { body: { anatomy: { sex: "male", stature: 1755.8 } } },
} as const;

describe("AutoMovieRenderHumanPolygon playback", (): void => {
  it("carries paired and nested polygon surfaces at their actual folded frames", () => {
    const compiler = new AutoMovieCompiler();
    const segment = {
      sections: [0, 0.17].map((at) => ({ at, outline: [
        { x: 0.024, y: 0 }, { x: 0, y: 0.022 }, { x: -0.012, y: 0 },
      ] })),
      turns: [{ id: "fold", direction: { x: 0, y: 1, z: 0 }, range: { least: -45, most: 70 } }],
      frame: { position: { x: 0.1, y: 0, z: -0.08 }, rotation: { x: 0, y: 0.6, z: 0, w: 0.8 } },
    };
    const subject = { ...person, branches: [
      { ...segment, anchor: "port", id: "child", pair: "other" },
      { ...segment, anchor: "head", id: "crest", decorative: true },
      { ...segment, anchor: "chest", id: "port", pair: "starboard",
        membrane: { corner: 0, edge: [{ x: 0.16, y: 0 }, { x: 0.07, y: 0 }] } },
    ] };
    try {
      compiler.replace([subject]);
      const body = compiler.model.product(subject, { type: "rig" }).value;
      const bones = compiler.model.product(subject, { type: "polygonBind" }).value;
      const humanoid = compiler.model.product(subject, { type: "humanoid" }).value;
      assert.ok(body && bones && humanoid);
      const admitted = AutoMovieKinematicsRigAdmission.admit({ rig: body });
      assert.ok(admitted.success);
      const rig = admitted.value;
      const ids = rig.links.filter(({ id }) => id.startsWith("branch/")).map(({ id }) => id);
      assert.equal(ids.length, 5);
      const figure = AutoMovieRenderHumanPolygon.createFigure({ bones, humanoid, profile: body });
      let released = 0;
      try {
        const binding = figure.bindBody({ rig });
        assert.deepEqual(binding.bare, []);
        assert.deepEqual(readDrawFaults(figure.object), []);
        const { parts } = figure.drawing;
        for (const link of body.links) {
          if (!ids.includes(link.id)) continue;
          for (const solid of link.solids) {
            const piece = parts.get(solid.id);
            assert.ok(piece && solid.kind === "mesh", solid.id);
            assert.deepEqual(piece.geometry.getAttribute("position").array, Float32Array.from(solid.positions));
            assert.deepEqual(Array.from(piece.geometry.index!.array), Array.from(solid.indices));
            piece.geometry.addEventListener("dispose", () => { ++released; });
          }
        }
        const shell = parts.get("branch/port")!;
        const sheet = parts.get("branch/port/sheet")!;
        const crest = parts.get("branch/crest")!;
        assert.ok(crest && sheet && shell);
        const contacts = readCollisionJointedBody(figure.object)!;
        assert.ok(contacts.parts.includes(shell) && contacts.parts.includes(sheet) && !contacts.parts.includes(crest));
        assert.ok(contacts.exclusions.some((pair) => pair.includes(shell) && pair.includes(sheet)));
        assert.equal(sheet.parent, shell.parent);
        figure.drawing.setPartColors({ "branch/port": 0x378245, "branch/port/sheet": 0x378245 });
        assert.ok(sheet.material instanceof MeshStandardMaterial && shell.material instanceof MeshStandardMaterial);
        assert.equal(sheet.material.side, DoubleSide);
        assert.equal(shell.material.side, FrontSide);
        figure.drawing.setPartColors();
        assert.ok(sheet.material instanceof MeshStandardMaterial);
        assert.equal(sheet.material.side, DoubleSide);
        for (const phase of [0, 1, 0]) {
          const values = Float64Array.from(rig.coordinates, ({ of, rest }) =>
            phase && of === "branch/port" ? 35 : phase && of === "branch/child" ? -18 : rest);
          const swept = AutoMovieKinematicsTreeSweep.sweep({
            rig, want: {}, pose: {
              body: 0, values, velocity: null, rates: null, root: {
                position: { x: phase, y: 0.9, z: -phase },
                rotation: { x: 0, y: phase, z: 0, w: 1 - phase },
              },
            },
          });
          assert.ok(swept.success);
          const { frames } = swept.value;
          binding.write(sample([...frames], [...values]));
          figure.object.updateMatrixWorld(true);
          for (const id of ids) {
            const group = figure.drawing.bones.get(id)!;
            const offset = 7 * rig.links.findIndex((one) => one.id === id);
            const position = new Vector3().fromArray(frames, offset);
            const rotation = new Quaternion().fromArray(frames, offset + 3);
            assert.equal(parts.get(id)?.parent, group);
            // Same binary64 metre and unit rotation bounds as the original rigid groups.
            assert.ok(group.getWorldPosition(new Vector3()).distanceTo(position) <= 1e-12, id);
            assert.ok(Math.abs(1 - Math.abs(group.getWorldQuaternion(new Quaternion()).dot(rotation))) <= 1e-12, id);
          }
        }
        figure.bindBody({ rig: simpleRig() });
        assert.ok(readDrawFaults(figure.object).some(
          ({ code, about }) => code === "carrier-unbound" && about === "branch/child",
        ));
        figure.bindBody({ rig });
        assert.deepEqual(readDrawFaults(figure.object), []);
      } finally {
        figure.dispose();
      }
      assert.equal(released, 6);
    } finally {
      compiler.close();
    }
  });

  it.each([0.125, 2])("places a rigid sheet and dial on an unrelated pivot at scale %s", (scale) => {
    const compiler = new AutoMovieCompiler();
    try {
      const bones = compiler.model.product(person, { type: "polygonBind" }).value;
      const anatomy = compiler.model.product(person, { type: "humanoid" }).value;
      assert.ok(bones && anatomy);
      const position = { x: 0, y: 0, z: scale };
      const origin = { x: 0, y: 0, z: 0 };
      const identity = { ...origin, w: 1 };
      const rotation = { ...origin, z: 1, w: 0 };
      const unit = { x: 1, y: 1, z: 1 };
      const pivot = "holder.2";
      const surfaces = ["dial.7", "sheet/fastener"].map((id, i) => ({
        id, closed: false, positions: [scale, 0, i, 0, scale, i, 0, 0, i], indices: [0, 1, 2],
      }));
      const profile = {
        type: "rig", id: "table",
        links: [
          { id: "base", mass: null, solids: [] },
          { id: pivot, mass: null, solids: surfaces.map(({ id, positions, indices, closed }) => ({
            id, closed, kind: "mesh" as const, material: "brass", positions: Float64Array.from(positions),
            indices: Uint32Array.from(indices), transform: { rotation: identity, position: origin },
          })) },
        ],
        materials: [{ id: "brass" }],
        joints: [{
          id: pivot, parent: "base", child: pivot, frame: { position, rotation },
          motion: { type: "axes", axes: [{
            id: "advance", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0,
          }] },
        }],
      } as const;
      const admitted = AutoMovieKinematicsRigAdmission.admit({ rig: profile });
      assert.ok(admitted.success);
      const figure = AutoMovieRenderHumanPolygon.createFigure({
        bones, profile,
        humanoid: {
          bones: [
            { bone: "base", parent: null, rest: { translation: origin, rotation: identity, scale: unit } },
            { bone: pivot, parent: "base", rest: { translation: position, rotation, scale: unit } },
          ],
          joints: anatomy.joints.map((joint) => ({ ...joint, carrier: "base" })),
          attachments: [{ bone: pivot, frame: { position, rotation }, decorative: false, surfaces }],
        },
      });
      try {
        const binding = figure.bindBody({ rig: admitted.value });
        assert.deepEqual(binding.bare, []);
        assert.deepEqual(readDrawFaults(figure.object), []);
        const held = surfaces.map(({ id }) => figure.drawing.parts.get(id)!);
        const contacts = readCollisionJointedBody(figure.object)!;
        assert.ok(contacts.exclusions.some((pair) => held.every((part) => pair.includes(part))));
        for (const step of [1, 0, 1, 1, 0]) {
          binding.write(sample([
            0, 0, 0, 0, 0, 0, 1,
            0, 0, scale, 0, 0, 1 - step, step,
          ], [180 * step]));
          figure.object.updateMatrixWorld(true);
          for (const [i, mesh] of held.entries()) {
            const vertex = mesh.getVertexPosition(0, new Vector3()).applyMatrix4(mesh.matrixWorld);
            // A half turn around +Z reverses the first local X coordinate.
            assert.ok(vertex.distanceTo(new Vector3(step ? scale : -scale, 0, scale + i)) <= 1e-12);
            assert.equal(mesh, figure.drawing.parts.get(surfaces[i]!.id));
          }
        }
      } finally {
        figure.dispose();
      }
    } finally {
      compiler.close();
    }
  });

  it("places the polygon joints at rig rest before the first write and after a change of root", (): void => {
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    try {
      compiler.replace([person]);
      assert.equal(person.type, "human");
      const body = compiler.model.product(person, { type: "rig" }).value;
      const bones = compiler.model.product(person, { type: "polygonBind" }).value;
      const humanoid = compiler.model.product(person, { type: "humanoid" }).value;
      assert.ok(body && bones && humanoid);
      const rig = AutoMovieKinematicsRigAdmission.admit({ rig: body }).value;
      assert.ok(rig);
      const figure = AutoMovieRenderHumanPolygon.createFigure({ bones, humanoid, profile: body });
      try {
        const binding = figure.bindBody({ rig });
        const values = Float64Array.from(rig.coordinates, ({ rest }) => rest);
        const frames = (position: Vector3, rotation: Quaternion): Float64Array => {
          const { value } = AutoMovieKinematicsTreeSweep.sweep({
            rig,
            pose: { body: 0, values, rates: null, velocity: null, root: { position, rotation } },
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
            const actual = new Vector3().setFromMatrixPosition(bone.matrixWorld);
            const expected = new Vector3().fromArray(placed, index * 7);
            // Double-precision matrix products of metre-scale poses.
            assert.ok(actual.distanceTo(expected) <= 1e-12, id);
          });
        };
        const root = figure.drawing.bones.get(rig.links[0]!.id)!;
        check(frames(root.getWorldPosition(new Vector3()), root.getWorldQuaternion(new Quaternion())));
        const moved = frames(new Vector3(1, 0.9, -2), new Quaternion(0, 1, 0, 0));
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

  it("places the bind at rig rest and keeps every group on its carrier through turns and a return", (): void => {
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    try {
      compiler.replace([person]);
      const body = compiler.model.product(person, { type: "rig" }).value;
      const bones = compiler.model.product(person, { type: "polygonBind" }).value;
      const humanoid = compiler.model.product(person, { type: "humanoid" }).value;
      assert(body && bones && humanoid);
      const admitted = AutoMovieKinematicsRigAdmission.admit({ rig: body });
      assert(admitted.success);
      const rig: IAutoMovieResolvedRig = admitted.value;
      // The first measured station on a carrier is its pivot, independent
      // of the parent-relative transforms used to bind the drawing.
      const pivots: Map<string, Vector3> = new Map();
      for (const { carrier, position } of humanoid.joints)
        if (!pivots.has(carrier)) pivots.set(carrier, new Vector3(...position));
      const figure = AutoMovieRenderHumanPolygon.createFigure({ bones, humanoid, profile: body });
      try {
        const binding = figure.bindBody({ rig });
        assert.deepEqual(binding.bare, []);
        assert.deepEqual(readDrawFaults(figure.object), []);
        const links = new Map(rig.links.map(({ id }, i) => [id, i]));
        const rest: Float64Array = Float64Array.from(rig.coordinates, ({ rest }) => rest);
        for (const stage of ["opening", "turn", "return"]) {
          const values: Float64Array = rest.slice();
          if (stage === "turn")
            for (const [i, { of, axis }] of rig.coordinates.entries()) {
              if (axis === "flexion" && ["spine", "leftFoot", "rightToes"].includes(of)) values[i] = 12;
              if (axis === "flexion" && ["chest", "rightFoot", "leftToes"].includes(of)) values[i] = 8;
            }
          const root: IAutoMovieRigidTransform = stage === "turn"
            ? { position: { x: 0.42, y: 1.2, z: -2.3 }, rotation: { x: 0, y: 1, z: 0, w: 0 } }
            : { position: pivots.get(rig.links[0]!.id)!, rotation: { x: 0, y: 0, z: 0, w: 1 } };
          const swept = AutoMovieKinematicsTreeSweep.sweep({
            rig, want: {}, pose: { body: 0, root, values, velocity: null, rates: null },
          });
          assert(swept.success);
          const { frames } = swept.value;
          if (stage !== "opening") {
            binding.write(sample([...frames], [...values]));
            figure.object.updateMatrixWorld(true);
          }
          for (const { bone, position, carrier } of humanoid.joints) {
            const at: number = 7 * links.get(carrier)!;
            const turn: Quaternion = new Quaternion().fromArray(frames, at + 3);
            const expected: Vector3 = new Vector3(...position).sub(pivots.get(carrier)!)
              .applyQuaternion(turn).add(new Vector3().fromArray(frames, at));
            for (const group of figure.drawing.bindings.get(bone)!) {
              // Same binary64 metre and unit rotation allowance as the two-link rig below.
              assert.ok(group.getWorldPosition(new Vector3()).distanceTo(expected) <= 1e-12, bone);
              assert.ok(Math.abs(1 - Math.abs(group.getWorldQuaternion(new Quaternion()).dot(turn))) <= 1e-12, bone);
            }
          }
        }
        // A reduced rig cannot carry all these parts. A complete rebind
        // reports no stale faults, even after an unrelated placement.
        figure.bindBody({ rig: simpleRig() });
        assert.ok(readDrawFaults(figure.object).some(
          ({ code, about }) => code === "carrier-unbound" && about === "leftHand",
        ));
        figure.bindBody({ rig });
        assert.deepEqual(readDrawFaults(figure.object), []);
      } finally {
        figure.dispose();
      }
    } finally {
      compiler.close();
    }
  });

  it("moves a figure, its diagnostics and its face by the samples of any rig that names its bones", (): void => {
    const fixture: ReturnType<typeof createHumanPolygonFixture> = createHumanPolygonFixture();
    const figure: AutoMovieRenderHumanPolygon.IFigure = AutoMovieRenderHumanPolygon.createFigure({
      evaluate: (): typeof fixture => fixture,
    });
    try {
      // The binding brings the figure to rest again before it measures it.
      figure.place({ posed: translatedPose(fixture.posed, 5) });
      const binding: IAutoMovieRenderBodyBinding = figure.bindBody({ rig: simpleRig() });
      assert.deepEqual(binding.bare, []);
      // The cartoon has a mark for the jaw and none for a pucker.
      assert.deepEqual(binding.silent, ["mouthPucker"]);

      // The hips stand 2 m along x, and the head is turned by a half turn about y.
      binding.write(sample([2, 0.9, 0, 0, 0, 0, 1, 2, 1.6, 0, 0, 1, 0, 0], [180, 0, 0, 0]));
      figure.object.updateMatrixWorld(true);
      for (const { matrixWorld: { elements } } of [
        figure.drawing.bones.get("head")!,
        figure.drawing.helpers.get("head")!,
      ]) {
        // Float64 products of metres and a unit quaternion.
        for (const [at, value] of [[0, -1], [5, 1], [10, -1], [12, 2], [13, 1.6], [14, 0]] as const)
          assert.ok(Math.abs(elements[at]! - value) <= 1e-12, `${at}: ${elements[at]}`);
      }
      // What no link of the rig names rides the hips.
      assert.ok(Math.abs(figure.drawing.bones.get("chest")!.matrixWorld.elements[12]! - 2) <= 1e-12);

      const closed: number[] = marks(figure);
      binding.write(sample([2, 0.9, 0, 0, 0, 0, 1, 2, 1.6, 0, 0, 0, 0, 1], [0, 1, 1, 0.02]));
      assert.notDeepEqual(marks(figure), closed);
      // The front of the chest goes in along z, and its middle by half of that.
      const chest: Object3D = figure.drawing.bones.get("chest")!;
      figure.object.updateMatrixWorld(true);
      assert.ok(chest.scale.z < 1);
      assert.ok(Math.abs(chest.matrixWorld.elements[14]! + 0.01) <= 1e-12);
      binding.write(sample([2, 0.9, 0, 0, 0, 0, 1, 2, 1.6, 0, 0, 0, 0, 1], [0, 1, 1, 0]));
      figure.object.updateMatrixWorld(true);
      assert.equal(chest.scale.z, 1);
      assert.ok(Math.abs(chest.matrixWorld.elements[14]!) <= 1e-12);
      assert.deepEqual(figure.unsupported, []);
      binding.write({ type: "absent" });
      assert.equal(figure.object.visible, false);
    } finally {
      figure.dispose();
    }
    assert.throws((): unknown => figure.bindBody({ rig: simpleRig() }), /disposed/u);
  });

  it("validates ordered placements and resolves shuffled placements by name", (): void => {
    const opening: ReturnType<typeof createHumanPolygonFixture> =
      createHumanPolygonFixture();
    const drawing: AutoMovieRenderHumanPolygon.IDrawing =
      AutoMovieRenderHumanPolygon.build(opening);
    try {
      const ordered: IAutoMovieRenderFigureBonePlacement[] = translatedPose(
        opening.posed,
        2,
      );
      drawing.setPose({ posed: ordered });
      assert.equal(drawing.head.object.matrixWorld.elements[12], 2);

      const shuffled: IAutoMovieRenderFigureBonePlacement[] = translatedPose(
        opening.posed,
        3,
      ).reverse();
      drawing.head.object.matrixAutoUpdate = false;
      drawing.setPose({ posed: shuffled });
      assert.equal(drawing.head.object.matrixWorld.elements[12], 3);

      const extra: IAutoMovieRenderFigureBonePlacement = {
        bone: "extra",
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      };
      drawing.setPose({ posed: [extra, ...shuffled] });
      assert.equal(drawing.head.object.matrixWorld.elements[12], 3);

      ordered[0] = { ...ordered[0]!, rotation: { x: 0, y: 0, z: 0, w: 2 } };
      assert.throws(
        (): void => drawing.setPose({ posed: ordered }),
        /Invalid or duplicate polygon placement: hips/u,
      );
      assert.throws(
        (): void => drawing.setPose({ posed: [extra, ...shuffled, extra] }),
        /Invalid or duplicate polygon placement: extra/u,
      );
      assert.throws(
        (): void => drawing.setPose({ posed: [extra, ...shuffled.slice(0, -1)] }),
        /Missing polygon placement: hips/u,
      );
      assert.equal(drawing.head.object.matrixWorld.elements[12], 3);
    } finally {
      drawing.dispose();
    }
  });
});

/** Hips and a head that turns on them, with two channels of a face. */
function simpleRig(): IAutoMovieResolvedRig {
  function at(y: number): IAutoMovieRigidTransform {
    return { position: { x: 0, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  }
  const admitted: ReturnType<typeof AutoMovieKinematicsRigAdmission.admit> =
    AutoMovieKinematicsRigAdmission.admit({
      rig: {
        type: "rig", id: "person",
        links: ["hips", "head"].map((id) => ({ id, mass: null, solids: [] })),
        joints: [{
          id: "head", parent: "hips", child: "head", frame: at(0.7),
          motion: {
            type: "axes",
            axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: null, rest: 0 }],
          },
        }],
        channels: ["jawOpen", "mouthPucker", "compression"].map((id) => ({ id, unit: "share", range: null, rest: 0 })),
      },
    });
  assert(admitted.success);
  return admitted.value;
}

function sample(frames: number[], values: number[]): IAutoMovieStagedSamplePresent {
  return {
    type: "present", frames: Float64Array.from(frames), values: Float64Array.from(values),
    velocities: null, rates: null, loose: [], looseSpeeds: null, cells: [],
  };
}

/** The heights of all marks of the face in the frame of the head. */
function marks(figure: AutoMovieRenderHumanPolygon.IFigure): number[] {
  const heights: number[] = [];
  figure.drawing.head.object.getObjectByName("human.cartoon.face")!.traverse((node: Object3D): void => {
    if (!(node instanceof Mesh)) return;
    const { min, max }: Box3 = new Box3().setFromBufferAttribute(node.geometry.getAttribute("position"));
    heights.push(node.position.y, node.scale.y, min.y, max.y);
  });
  return heights;
}

/** Translate every placement along the fixture's X axis. */
function translatedPose(
  posed: readonly IAutoMovieRenderFigureBonePlacement[],
  offset: number,
): IAutoMovieRenderFigureBonePlacement[] {
  return posed.map(
    (placement: IAutoMovieRenderFigureBonePlacement): IAutoMovieRenderFigureBonePlacement => ({
      ...placement,
      position: { ...placement.position, x: placement.position.x + offset },
    }),
  );
}
