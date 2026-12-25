import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { AutoMovieRenderHumanCartoon } from "../../scene/skeletal/AutoMovieRenderHumanCartoon";
import { readCollisionTopology } from "../collision-inspection/readCollisionTopology";
import { buildHumanCartoonFace } from "./buildHumanCartoonFace";

/** A 0.2 m cube head whose front is the plane z = 0.1. */
const head: AutoMovieRenderHumanCartoon.IHeadBounds = {
  min: [-0.1, -0.1, -0.1],
  max: [0.1, 0.1, 0.1],
  frontAt: (x: number, y: number): number | undefined => (Math.abs(x) <= 0.1 && Math.abs(y) <= 0.1 ? 0.1 : undefined),
};

function centre(face: THREE.Object3D, name: string): THREE.Vector3 {
  const part: THREE.Object3D | undefined = face.getObjectByName(name);
  assert.ok(part instanceof THREE.Mesh);
  part.geometry.computeBoundingBox();
  return part.geometry.boundingBox?.getCenter(new THREE.Vector3()) ?? new THREE.Vector3(NaN, NaN, NaN);
}

describe("buildHumanCartoonFace", (): void => {
  test("keeps each mounted face mark closed through expression and jaw changes", (): void => {
    const expressions: AutoMovieRenderHumanCartoon.IExpression[] = [
      { units: [] },
      { units: [{ unit: "lipCornerPuller", side: "both", intensity: 0.8 }] },
      { units: [{ unit: "browLowerer", side: "both", intensity: 0.8 }] },
    ];
    for (const expression of expressions)
      for (const opening of [0, 20]) {
        const face: ReturnType<typeof buildHumanCartoonFace> =
          buildHumanCartoonFace(head, expression, { jaw: { opening } });
        try {
          for (const mark of face.object.children) {
            assert.ok(mark instanceof THREE.Mesh);
            assert.equal(
              readCollisionTopology(mark.geometry)?.closed,
              true,
              `${mark.name} with ${opening} mm jaw opening`,
            );
          }
        } finally {
          face.dispose();
        }
      }
  });

  test("draws a neutral face of nose, eyes and pupils seated on the head front, the left eye at +X", (): void => {
    const face: ReturnType<typeof buildHumanCartoonFace> = buildHumanCartoonFace(head);
    try {
      assert.equal(face.object.name, "human.cartoon.face");
      for (const name of ["nose", "eye.left", "eye.right", "pupil.left", "pupil.right"])
        assert.ok(face.object.getObjectByName(`human.cartoon.${name}`) !== undefined, name);
      assert.ok(centre(face.object, "human.cartoon.eye.left").x > 0 && centre(face.object, "human.cartoon.eye.right").x < 0);
      assert.ok(centre(face.object, "human.cartoon.nose").z >= 0.1);
      assert.deepEqual(face.unsupported, []);
    } finally {
      face.dispose();
    }
  });

  test("writes a new expression into the same marks exactly as a new face draws it", (): void => {
    type Placement = [AutoMovieRenderHumanCartoon.IExpression | undefined, AutoMovieRenderHumanCartoon.IHeadPose | undefined];
    function units(...entries: [AutoMovieRenderHumanCartoon.ActionUnit, number][]): AutoMovieRenderHumanCartoon.IExpression {
      return { units: entries.map(([unit, intensity]) => ({ unit, intensity, side: "left" })) };
    }
    const placements: Placement[] = [
      [units(["lipCornerPuller", 0.7], ["innerBrowRaiser", 0.5]), undefined],
      [units(["jawDrop", 0.4], ["lipStretcher", 0.3]), { jaw: { opening: 6, protrusion: 2, lateralExcursion: 1 } }],
      [units(["mouthStretch", 0.8], ["eyesClosed", 0.6]), { eyes: { left: { horizontal: 15, vertical: -5 } } }],
      [units(["lipPressor", 0.9], ["browLowerer", 1]), undefined],
      [units(["lipsPart", 0.5], ["lipCornerDepressor", 0.5]), undefined],
      [undefined, undefined],
    ];
    const kept: ReturnType<typeof buildHumanCartoonFace> = buildHumanCartoonFace(head);
    const marks: THREE.Object3D[] = [...kept.object.children];
    const materials: unknown[] = marks.map((mark) => (mark as THREE.Mesh).material);
    const geometries: Set<THREE.BufferGeometry> = new Set();
    try {
      for (const [expression, pose] of placements) {
        kept.place(expression, pose);
        const fresh: ReturnType<typeof buildHumanCartoonFace> = buildHumanCartoonFace(head, expression, pose);
        try {
          assert.deepEqual(kept.object.children, marks);
          for (const [index, mark] of marks.entries()) {
            const other: THREE.Object3D = fresh.object.children[index]!;
            assert.ok(mark instanceof THREE.Mesh && other instanceof THREE.Mesh);
            assert.equal(mark, kept.object.children[index]);
            assert.equal(mark.material, materials[index]);
            assert.equal(mark.name, other.name);
            geometries.add(mark.geometry);
            for (const name of ["position", "normal"])
              assert.deepEqual(mark.geometry.getAttribute(name).array, other.geometry.getAttribute(name).array, `${mark.name} ${name}`);
            assert.deepEqual(mark.geometry.getIndex()?.array, other.geometry.getIndex()?.array, mark.name);
            assert.deepEqual(mark.geometry.boundingBox, other.geometry.boundingBox, mark.name);
          }
        } finally {
          fresh.dispose();
        }
      }
      // One geometry for each mark, and a second one for the open mouth.
      assert.equal(geometries.size, marks.length + 1);
      let disposals: number = 0;
      for (const geometry of geometries)
        geometry.addEventListener("dispose", (): void => { ++disposals; });
      kept.dispose();
      assert.equal(disposals, geometries.size);
    } finally {
      kept.dispose();
    }
  });

  test("writes only the marks that a placement changes and none for a refused expression", (): void => {
    const face: ReturnType<typeof buildHumanCartoonFace> = buildHumanCartoonFace(head);
    function versions(): Map<string, number> {
      return new Map(face.object.children.map((mark): [string, number] => {
        assert.ok(mark instanceof THREE.Mesh);
        const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = mark.geometry.getAttribute("position");
        assert.ok(position instanceof THREE.BufferAttribute);
        return [mark.name, position.version];
      }));
    }
    function changed(place: () => void): string[] {
      const before: Map<string, number> = versions();
      place();
      return [...versions()].filter(([name, version]) => before.get(name) !== version).map(([name]) => name);
    }
    try {
      assert.deepEqual(changed((): void => face.place({ units: [] }, { jaw: { opening: 0 } })), []);
      assert.deepEqual(
        changed((): void => face.place({ units: [{ unit: "browLowerer", side: "right", intensity: 0.5 }] }, undefined)),
        ["human.cartoon.brow.right"],
      );
      assert.deepEqual(
        changed((): void => face.place(undefined, { eyes: { left: { horizontal: 5 } } })),
        ["human.cartoon.pupil.left", "human.cartoon.brow.right"],
      );
      assert.deepEqual(changed((): void => {
        assert.throws((): void => face.place({
          units: [{ unit: "browLowerer", side: "both", intensity: 1 }, { unit: "jawDrop", side: "both", intensity: 2 }],
        }, undefined), /\[0, 1\]/u);
      }), []);
    } finally {
      face.dispose();
    }
  });

  test("moves the pupils with gaze and reports actions it does not draw", (): void => {
    const neutral: ReturnType<typeof buildHumanCartoonFace> = buildHumanCartoonFace(head);
    const looking: ReturnType<typeof buildHumanCartoonFace> = buildHumanCartoonFace(
      head,
      { units: [], mouth: { lips: { lipPucker: 0.5 } } },
      { eyes: { left: { horizontal: 20 }, right: { horizontal: 20 } } },
    );
    try {
      assert.notDeepEqual(centre(looking.object, "human.cartoon.pupil.left").toArray(), centre(neutral.object, "human.cartoon.pupil.left").toArray());
      assert.deepEqual(looking.unsupported, ["lipPucker"]);
    } finally {
      neutral.dispose();
      looking.dispose();
    }
  });

  test("keeps the lip line as the mouth parts and a full smile below eyes that stand close to it", (): void => {
    const near: AutoMovieRenderHumanCartoon.IHeadBounds = {
      ...head, anchors: { leftEye: [0.045, 0.02], rightEye: [-0.045, 0.02], nose: [0, 0], mouth: [0, -0.016] },
    };
    function box(face: ReturnType<typeof buildHumanCartoonFace>, name: string): THREE.Box3 {
      const part: THREE.Object3D | undefined = face.object.getObjectByName(`human.cartoon.${name}`);
      assert.ok(part instanceof THREE.Mesh);
      return new THREE.Box3().setFromObject(part);
    }
    /** Height of the mark at the middle of the mouth. */
    function middle(face: ReturnType<typeof buildHumanCartoonFace>): number {
      const part: THREE.Object3D | undefined = face.object.getObjectByName("human.cartoon.mouth");
      assert.ok(part instanceof THREE.Mesh);
      const at: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = part.geometry.getAttribute("position");
      const heights: number[] = Array.from({ length: at.count }, (_, i): number[] =>
        Math.abs(at.getX(i)) < 1e-6 ? [at.getY(i)] : []).flat();
      return Math.max(...heights) - Math.min(...heights);
    }
    const closed: ReturnType<typeof buildHumanCartoonFace> = buildHumanCartoonFace(near);
    try {
      // The line is 3 % of the head's height wide. The closed one is a faceted tube inside that width.
      const line: number = 0.03 * 0.2;
      assert.ok(middle(closed) > 0.9 * line && middle(closed) <= line, `${middle(closed)}`);
      for (const opening of [1e-6, 2, 8]) {
        closed.place(undefined, { jaw: { opening } });
        assert.ok(Math.abs(middle(closed) - line - opening / 1000) < 1e-8, `${opening} mm: ${middle(closed)}`);
      }
      for (const opening of [0, 1]) {
        closed.place({ units: [{ unit: "lipCornerPuller", side: "both", intensity: 1 }] }, { jaw: { opening } });
        const top: number = box(closed, "mouth").max.y;
        assert.ok(top < box(closed, "eye.left").min.y, `${opening} mm: ${top}`);
        assert.ok(top > near.anchors!.mouth[1] + line / 2, "the corners still rise");
      }
    } finally {
      closed.dispose();
    }
  });

  test("uses the public action names and discloses an unsupported external name", (): void => {
    const names: AutoMovieRenderHumanCartoon.ActionUnit[] = AutoMovieRenderHumanCartoon.supportedUnits();
    assert.equal(names[0], "innerBrowRaiser");
    assert.equal(names.length, 16);
    names.length = 0;
    assert.equal(AutoMovieRenderHumanCartoon.supportedUnits().length, 16);
    const supported: ReturnType<typeof buildHumanCartoonFace> = buildHumanCartoonFace(head, {
      units: AutoMovieRenderHumanCartoon.supportedUnits().map(
        (unit: AutoMovieRenderHumanCartoon.ActionUnit): AutoMovieRenderHumanCartoon.IUnitIntensity => ({
          unit, side: "both", intensity: 0.5,
        }),
      ),
    });
    const external: ReturnType<typeof buildHumanCartoonFace> = buildHumanCartoonFace(head, {
      // @ts-expect-error External JavaScript can supply a numeric FACS name.
      units: [{ unit: "AU12", side: "both", intensity: 0.5 }],
    });
    try {
      assert.deepEqual(supported.unsupported, []);
      assert.deepEqual(external.unsupported, ["AU12"]);
    } finally {
      supported.dispose();
      external.dispose();
    }
  });

  test("refuses empty bounds, an intensity outside [0, 1] and a repeated unit and side", (): void => {
    assert.throws((): unknown => buildHumanCartoonFace({ ...head, max: [-0.1, 0.1, 0.1] }), /positive polygon head bounds/u);
    assert.throws((): unknown => buildHumanCartoonFace(head, { units: [{ unit: "jawDrop", intensity: 2, side: "both" }] }), /\[0, 1\]/u);
    assert.throws(
      (): unknown => buildHumanCartoonFace(head, { units: [{ unit: "jawDrop", intensity: 0.5, side: "left" }, { unit: "jawDrop", intensity: 0.25, side: "left" }] }),
      /repeats an action unit and side/u,
    );
  });
});
