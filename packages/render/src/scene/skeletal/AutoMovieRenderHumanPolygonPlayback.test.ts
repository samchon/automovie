import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigidTransform,
  IAutoMovieStagedSamplePresent,
} from "@automovie/interface";
import { AutoMovieKinematicsRigAdmission } from "@automovie/kinematics";
import { AutoMovieRenderHumanPolygon, type IAutoMovieRenderBodyBinding } from "../../index";

import { Box3, Mesh, type Object3D } from "three";

import { createHumanPolygonFixture } from "../../internal/test/human/createHumanPolygonFixture";
import type { IAutoMovieRenderFigureBonePlacement } from "./IAutoMovieRenderFigureBonePlacement";

describe("AutoMovieRenderHumanPolygon playback", (): void => {
  it("moves a figure, its diagnostics and its face by the samples of any rig that names its bones", (): void => {
    const fixture: ReturnType<typeof createHumanPolygonFixture> = createHumanPolygonFixture();
    const figure: AutoMovieRenderHumanPolygon.IFigure = AutoMovieRenderHumanPolygon.createFigure({
      evaluate: (): typeof fixture => fixture,
    });
    try {
      // The binding brings the figure to rest again before it measures it.
      figure.place({ posed: translatedPose(fixture.posed, 5) });
      const binding: IAutoMovieRenderBodyBinding = figure.bindBody({ rig: rig() });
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
    assert.throws((): unknown => figure.bindBody({ rig: rig() }), /disposed/u);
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
function rig(): IAutoMovieResolvedRig {
  function at(y: number): IAutoMovieRigidTransform {
    return { position: { x: 0, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  }
  const admitted: ReturnType<typeof AutoMovieKinematicsRigAdmission.admit> =
    AutoMovieKinematicsRigAdmission.admit({
      rig: {
        type: "rig", id: "person", location: { file: "rigs.ts", line: 1, column: 1 },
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
