import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import { AutoMovieHumanParameters } from "@automovie/human";
import type {
  IAutoMovieHumanBranch,
  IAutoMovieHumanInput,
  IAutoMovieModel,
  IAutoMovieResolvedRig,
  IAutoMovieStagedSamplePresent,
} from "@automovie/interface";
import { AutoMovieKinematicsRigAdmission } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { afterAll, beforeAll, describe, test } from "vitest";
import * as THREE from "three";

import type { IAutoMovieRenderBodyBinding } from "../../scene/mesh/IAutoMovieRenderBodyBinding";
import type { AutoMovieRenderHumanPolygon } from "../../scene/skeletal/AutoMovieRenderHumanPolygon";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import type { IMountedModel } from "../scene-assembly/IMountedModel";
import type { IOwnedResource } from "../scene-assembly/IOwnedResource";
import { buildModelTemplate } from "../scene-assembly/buildModelTemplate";
import { mountModelTemplate } from "../scene-assembly/mountModelTemplate";
import { bindStagedBody } from "../skeletal-pose/bindStagedBody";
import { stagedLinkFrames } from "../skeletal-pose/stagedLinkFrames";
import { createRenderPolygonFigure } from "./createRenderPolygonFigure";

const UPRIGHT = { x: 0, y: 0, z: 0, w: 1 } as const;

function outline(at: number, size: number): IAutoMovieHumanBranch.ISection {
  return { at, outline: [
    { x: size, y: 0 }, { x: 0, y: size }, { x: -size, y: 0 }, { x: 0, y: -size },
  ] };
}

/** An adult with a wing, whose skin is a sheet, and a crest that touches nothing. */
const person: IAutoMovieHumanInput = {
  type: "human", id: "adult", ...AutoMovieHumanParameters.fromRecord({ sex: "male" }),
  branches: [{
    id: "port", anchor: "chest",
    frame: { position: { x: 0.1, y: 0.1, z: -0.08 }, rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 } },
    sections: [outline(0, 0.02), outline(0.3, 0.01)],
    membrane: { corner: 0, edge: [{ x: 0.13, y: 0 }, { x: 0.08, y: 0 }] },
  }, {
    id: "crest", anchor: "head", decorative: true,
    frame: { position: { x: 0, y: 0.08, z: 0 }, rotation: UPRIGHT },
    sections: [outline(0, 0.02), outline(0.1, 0.01)],
  }],
};
const COLORS: Readonly<Record<string, string>> = {
  chest: "#378245", "branch/port/sheet": "#378245", leftHand: "#C08060",
};
const HAIR = { color: "#583628", style: "bun" } as const;

/**
 * Two roundings of a stored corner, a 32-bit number below 2 metres, for each of the
 * two drawings, and as much again for the bind that the copy leaves out of its frames.
 */
const ROUNDING: number = 2 ** -21;

/**
 * The model of `@automovie/human` on the path of every model, beside the drawing that this
 * package makes of the same person. It goes together with that drawing.
 */
describe("the polygon man of the human package on the path of any model", () => {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  const owned: IOwnedResource[] = [];
  let rig: IAutoMovieResolvedRig;
  let mounted: IMountedModel["built"];
  let model: IAutoMovieModel;
  let figure: AutoMovieRenderHumanPolygon.IFigure;
  let bindings: readonly IAutoMovieRenderBodyBinding[];

  beforeAll(() => {
    const own = <Resource extends IOwnedResource>(resource: Resource): Resource => {
      owned.push(resource);
      return resource;
    };
    model = read(compiler.model.product(person, { type: "polygon", colors: COLORS, hair: HAIR }));
    const profile = read(compiler.model.product(person, { type: "rig" }));
    rig = read(AutoMovieKinematicsRigAdmission.admit({ rig: profile }));
    mounted = mountModelTemplate(model, buildModelTemplate(model, undefined, own), own).built;
    figure = createRenderPolygonFigure({
      bones: read(compiler.model.product(person, { type: "polygonBind" })),
      humanoid: read(compiler.model.product(person, { type: "humanoid" })),
      profile,
      partColors: Object.fromEntries(Object.entries(COLORS).map(
        ([id, color]) => [id, Number.parseInt(color.slice(1), 16)],
      )),
    });
    figure.drawing.attachHair({ ...HAIR, color: Number.parseInt(HAIR.color.slice(1), 16) });
    bindings = [bindStagedBody(mounted, { rig }, own), figure.bindBody({ rig })];
  });
  afterAll(() => {
    figure?.dispose();
    for (const resource of owned) resource.dispose();
    compiler.close();
  });

  /** The most that the chest gives way, metres. */
  function deepest(): number {
    return model.rig!.rig.channels!.find(({ id }) => id === "compression")!.range!.most;
  }

  /** The two drawings of each part that the model states. */
  function pairs(): readonly { id: string; drawn: THREE.Mesh; copy: THREE.Mesh }[] {
    const crown = (name: string): THREE.Object3D => figure.drawing.head.object.getObjectByName(name)!;
    const copies: ReadonlyMap<string, THREE.Object3D> = new Map([
      ...figure.drawing.parts, ["hair", crown("crown")], ["hair.bun", crown("bun")],
    ]);
    assert.deepEqual([...mounted.parts.keys()].sort(), [...copies.keys()].sort());
    return [...mounted.parts].map(([id, drawn]) => {
      const copy: THREE.Object3D = copies.get(id)!;
      assert.ok(drawn instanceof THREE.Mesh && copy instanceof THREE.Mesh, id);
      return { id, drawn, copy };
    });
  }

  /** Put both drawings into one pose, whose channel `compression` presses the chest. */
  function pose(turn: number, compression: number): void {
    const whole = AutoMovieGeometryRigPoseOperations.prepareWholeRig(rig);
    const values: Float64Array = whole.values(Float64Array.from(rig.coordinates, ({ of, motion, rest }) =>
      motion === "channel" ? (of === "compression" ? compression : rest) : motion === "slide" ? rest : rest + turn));
    const frames: Float64Array = stagedLinkFrames(whole.rig, {
      position: { x: 0.4, y: 1, z: -0.3 }, rotation: { x: 0, y: 0.6, z: 0, w: 0.8 },
    }, values);
    const sample: IAutoMovieStagedSamplePresent = {
      type: "present", frames, values,
      velocities: null, rates: null, loose: [], looseSpeeds: null, cells: [],
    };
    for (const binding of bindings) {
      binding.write(sample);
      binding.object.updateMatrixWorld(true);
    }
  }

  /**
   * The parts of which one surface leaves the other. Two diagonals of a flat side draw the
   * same side, so each triangle is looked up on the other surface by its corners, the
   * middles of its edges and its own middle.
   */
  function apart(): readonly string[] {
    return pairs().flatMap(({ id, drawn, copy }) => {
      const [a, b] = [drawn, copy].map((mesh) =>
        facets(mesh).map(([p, q, r]) => new THREE.Triangle(p, q, r))) as [THREE.Triangle[], THREE.Triangle[]];
      const metres: number = Math.max(leaves(a, b), leaves(b, a));
      return a.length === b.length && metres <= ROUNDING
        ? []
        : [`${id}: ${metres} m, ${a.length} triangles and ${b.length} in the copy`];
    });
  }

  test("binds to the rig of the person without a fault", () => {
    for (const binding of bindings) {
      assert.deepEqual(binding.bare, []);
      assert.deepEqual(readDrawFaults(binding.object), []);
    }
  });

  test("lies where the copy lies at rest, in a pose and with a pressed chest", () => {
    const most: number = deepest();
    for (const [turn, compression] of [[0, 0], [7, 0], [7, most / 2], [0, most], [0, 0]] as const) {
      pose(turn, compression);
      assert.deepEqual(apart(), [], `at ${turn} degrees and ${compression} m`);
    }
  });

  test("states the normal of each drawn facet, also of a pressed chest", () => {
    pose(7, deepest());
    for (const { id, drawn } of pairs()) {
      const turned: THREE.Matrix3 = new THREE.Matrix3().getNormalMatrix(drawn.matrixWorld);
      const normals = drawn.geometry.getAttribute("normal");
      for (const [i, [a, b, c]] of facets(drawn).entries()) {
        const facet: THREE.Vector3 = b!.clone().sub(a!).cross(c!.clone().sub(a!)).normalize();
        for (const k of [0, 1, 2]) {
          const stated = new THREE.Vector3().fromBufferAttribute(normals, 3 * i + k).applyMatrix3(turned).normalize();
          // The shortest edges are millimetres, so a rounded corner turns a facet by 1e-4.
          assert.ok(stated.distanceTo(facet) < 1e-3, `${id} ${i}: ${stated.distanceTo(facet)}`);
        }
      }
    }
  });

  test("shows each part in the paint and from the sides of the copy", () => {
    for (const { id, drawn, copy } of pairs()) {
      const [a, b] = [drawn.material, copy.material];
      assert.ok(a instanceof THREE.MeshStandardMaterial && b instanceof THREE.MeshStandardMaterial);
      assert.equal(a.color.getHex(), b.color.getHex(), id);
      assert.deepEqual(
        [a.roughness, a.metalness, a.side, a.opacity, a.transparent],
        [b.roughness, b.metalness, b.side, b.opacity, b.transparent], id,
      );
    }
  });
});

function read<T>(
  result: { readonly success: true; readonly value: T } | { readonly success: false; readonly errors: unknown },
): T {
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value;
}

/** How far some triangle lies from those of another surface that face the same way, metres. */
function leaves(own: readonly THREE.Triangle[], other: readonly THREE.Triangle[]): number {
  const faced = other.map((triangle) => ({ triangle, normal: triangle.getNormal(new THREE.Vector3()) }));
  return Math.max(...own.map((one) => {
    const normal: THREE.Vector3 = one.getNormal(new THREE.Vector3());
    const same = faced.filter((face) => face.normal.distanceTo(normal) < 1e-3);
    const { a, b, c } = one;
    const middle = (...points: readonly THREE.Vector3[]): THREE.Vector3 =>
      points.reduce((sum, point) => sum.add(point), new THREE.Vector3()).divideScalar(points.length);
    return Math.max(...[a, b, c, middle(a, b), middle(b, c), middle(c, a), middle(a, b, c)].map((point) =>
      Math.min(...same.map(({ triangle }) =>
        triangle.closestPointToPoint(point, new THREE.Vector3()).distanceTo(point)))));
  }));
}

/** The triangles of a mesh in the world that have an area, in their stored order. */
function facets(mesh: THREE.Mesh): readonly (readonly THREE.Vector3[])[] {
  const { index } = mesh.geometry;
  const positions = mesh.geometry.getAttribute("position");
  const list: (readonly THREE.Vector3[])[] = [];
  for (let i: number = 0; i < (index?.count ?? positions.count); i += 3) {
    const stored: readonly THREE.Vector3[] = [0, 1, 2].map((k) =>
      new THREE.Vector3().fromBufferAttribute(positions, index ? index.getX(i + k) : i + k));
    const [a, b, c] = stored as [THREE.Vector3, THREE.Vector3, THREE.Vector3];
    // A pole of a globe repeats one corner, which rounding can part by some 1e-16.
    if (b.clone().sub(a).cross(c.clone().sub(a)).length() < 1e-12) continue;
    list.push(stored.map((corner) => corner.applyMatrix4(mesh.matrixWorld)));
  }
  return list;
}
