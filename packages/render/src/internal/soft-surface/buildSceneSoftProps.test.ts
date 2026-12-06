import type { IAutoMovieRenderSoftPropFrame, IAutoMovieSoftBodySurface } from "@automovie/interface";
import * as THREE from "three";

import { readBoundCollisionCord } from "../collision-inspection/readBoundCollisionCord";
import type { IAutoMovieRenderSceneSoftProps } from "../../scene/IAutoMovieRenderSceneSoftProps";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { buildSceneSoftProps } from "./buildSceneSoftProps";

const sheet: IAutoMovieSoftBodySurface = {
  domain: "sheet",
  step: 1,
  mesh: {
    positions: [0, 0, 0, 1, 0, 0, 0, 0, 1],
    normals: [0, 1, 0, 0, 1, 0, 0, 1, 0],
    uvs: [0, 0, 1, 0, 0, 1],
    indices: [0, 2, 1],
    skin: null,
  },
  bounds: { min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 0, z: 1 } },
};

function rope(positions: number[]): IAutoMovieSoftBodySurface {
  return { domain: "rope", step: 1, bounds: null, mesh: { positions, normals: null, uvs: null, indices: null, skin: null } };
}

function frame(subject: string, surface: IAutoMovieSoftBodySurface, cordRadius?: number): IAutoMovieRenderSoftPropFrame {
  return cordRadius === undefined ? { subject, surface, status: "solved" } : { subject, surface, status: "solved", cordRadius };
}

describe("buildSceneSoftProps", (): void => {
  test("mounts each subject once, shadow-participating, and updates it in place", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const props: IAutoMovieRenderSceneSoftProps = buildSceneSoftProps(scene);
    props.update([frame("cloth", sheet)]);
    const [cloth] = scene.children;
    assert.ok(cloth !== undefined);
    assert.deepEqual([scene.children.length, cloth.name, cloth.castShadow, cloth.receiveShadow], [1, "soft:cloth", true, true]);
    props.update([frame("cloth", { ...sheet, step: 2 })]);
    assert.deepEqual(scene.children, [cloth]);
    assert.equal(cloth.userData.step, 2);
  });

  test("draws a cord as a tube and binds the particles it was drawn through for collision", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const props: IAutoMovieRenderSceneSoftProps = buildSceneSoftProps(scene);
    props.update([frame("line", rope([0, 0, 0, 1, 0, 0, 2, 0, 0]), 0.1)]);
    const [line] = scene.children;
    assert.ok(line instanceof THREE.Mesh);
    // Three rings of nine vertices.
    assert.equal(line.geometry.getAttribute("position").count, 27);
    assert.deepEqual(readBoundCollisionCord(line), { radius: 0.1, points: [0, 0, 0, 1, 0, 0, 2, 0, 0] });
    // A frame drawn as a plain surface drops the binding.
    props.update([frame("line", sheet)]);
    assert.equal(readBoundCollisionCord(line), undefined);
  });

  test("removes and retires subjects a frame omits", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const props: IAutoMovieRenderSceneSoftProps = buildSceneSoftProps(scene);
    props.update([frame("a", sheet), frame("b", sheet)]);
    const [first, second] = scene.children;
    assert.ok(second instanceof THREE.Mesh);
    let retired: boolean = false;
    second.geometry.addEventListener("dispose", (): void => {
      retired = true;
    });
    props.update([frame("a", sheet)]);
    assert.deepEqual(scene.children, [first]);
    assert.equal(retired, true);
  });

  test("refuses blank and repeated subjects before mounting anything", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const props: IAutoMovieRenderSceneSoftProps = buildSceneSoftProps(scene);
    assert.throws((): void => props.update([frame(" ", sheet)]), /Invalid or repeated soft prop subject/u);
    assert.throws((): void => props.update([frame("a", sheet), frame("a", sheet)]), /Invalid or repeated soft prop subject/u);
    assert.equal(scene.children.length, 0);
  });

  test("empties the scene on dispose and refuses later frames", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const props: IAutoMovieRenderSceneSoftProps = buildSceneSoftProps(scene);
    props.update([frame("a", sheet)]);
    props.dispose();
    props.dispose();
    assert.equal(scene.children.length, 0);
    assert.throws((): void => props.update([]), /closed/u);
  });
});
