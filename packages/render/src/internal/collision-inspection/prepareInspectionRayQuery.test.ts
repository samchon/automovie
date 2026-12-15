import { nclose } from "@automovie/config";
import type { IAutoMovieInspectionRayHit } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import { ABSORBING_CHANNEL_PATCH } from "../material-textures/ABSORBING_CHANNEL_PATCH";
import { addRenderShaderPatch } from "../material-textures/addRenderShaderPatch";
import { bindSparseMorphTargets } from "../scene-assembly/bindSparseMorphTargets";
import { buildGeometry } from "../scene-assembly/buildGeometry";
import { PosedSkinnedMesh } from "../skeletal-pose/PosedSkinnedMesh";
import { SPARSE_MORPH_SHADER_KEY } from "../skeletal-pose/SPARSE_MORPH_SHADER_KEY";
import { applyDualQuaternionSkinning } from "../skeletal-pose/applyDualQuaternionSkinning";
import { applySparseMorphMaterial } from "../skeletal-pose/applySparseMorphMaterial";
import { applySubsurfaceShading } from "../subsurface-scattering/applySubsurfaceShading";

const origin: number[] = [0.25, 0.125, 0];
const direction: number[] = [0, 0, 3];

function prepare(
  scene: THREE.Scene,
  triangleBudget: number,
  opaqueOnly: boolean = false,
  camera: THREE.Camera = new THREE.PerspectiveCamera(),
): AutoMovieRenderInspection.IRayQuery {
  const result = AutoMovieRenderInspection.prepareRayQuery({
    scene, camera, triangleBudget, opaqueOnly,
  });
  assert.ok(result.success);
  return result.value;
}

test("freezes draw membership, side and identity independently of the camera frustum", (): void => {
  const scene: THREE.Scene = new THREE.Scene();
  const glass: THREE.MeshPhysicalMaterial = new THREE.MeshPhysicalMaterial({
    name: "glass", transmission: 0.7, side: THREE.BackSide,
  });
  const pane: THREE.Mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), glass);
  pane.name = "pane";
  pane.position.z = 2;
  pane.scale.x = -1;
  const group: THREE.Group = new THREE.Group();
  group.name = "window";
  group.add(pane);
  const hidden: THREE.Group = new THREE.Group();
  hidden.add(pane.clone());
  hidden.visible = false;
  const other: THREE.Mesh = pane.clone();
  other.layers.set(2);
  scene.add(hidden, other, group);
  for (const camera of [new THREE.PerspectiveCamera(), new THREE.OrthographicCamera()]) {
    const ray = prepare(scene, 2, false, camera);
    const reference = new THREE.Raycaster(
      new THREE.Vector3(...origin), new THREE.Vector3(0, 0, 1), 0, 3,
    ).intersectObject(pane)[0]!;
    const hit = ray.nearest(origin, direction, 2, 2);
    assert.ok(hit && nclose(hit.distance, reference.distance, 1e-14));
    assert.ok(nclose(hit.normal.z, -1, 1e-14));
    assert.ok(nclose(hit.point.x, reference.point.x, 1e-14));
    assert.ok(nclose(hit.point.y, reference.point.y, 1e-14));
    assert.equal(hit.frontFacing, true);
    assert.equal(hit.node, "window");
    assert.equal(hit.path, "window/pane");
    assert.equal(hit.material, "glass");
    assert.equal(hit.opaque, false);
    assert.equal(ray.blocked(origin, direction, 1), false);
    assert.equal(ray.blocked(origin, direction, 2, 2), true);
  }
  assert.equal(prepare(scene, 0, true).blocked(origin, direction, 4), false);
  const frozen = prepare(scene, 2);
  glass.transmission = 0;
  glass.side = THREE.FrontSide;
  glass.name = "wood";
  pane.name = "changed";
  pane.position.z = 5;
  const hit = frozen.all(origin, direction, 2)[0]!;
  hit.point.z = hit.vertices[0] = hit.barycentric[0] = 99;
  const again = frozen.nearest(origin, direction, Infinity);
  assert.ok(again && nclose(again.point.z, 2, 1e-14));
  assert.ok(again.vertices[0] < 4 && again.barycentric[0] <= 1);
  assert.equal(again.material, "glass");
  assert.equal(again.opaque, false);
  assert.equal(again.path, "window/pane");
  assert.equal(prepare(scene, 2).nearest(origin, direction, Infinity), null);
});

test("culls before nearest selection and orders coincident paths by ordinal then traversal", (): void => {
  const scene: THREE.Scene = new THREE.Scene();
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(
    [0, 1, 2, 2].flatMap((z: number): number[] => [0, 0, z, 1, 0, z, 0, 1, z]), 3,
  ));
  geometry.addGroup(0, 6, 0);
  geometry.addGroup(6, 6, 1);
  geometry.setDrawRange(3, 9);
  for (const [index, name] of ["b", "a", "a"].entries()) {
    const mesh: THREE.Mesh = new THREE.Mesh(geometry, [
      new THREE.MeshBasicMaterial(),
      new THREE.MeshBasicMaterial({ name: String(index), side: THREE.BackSide, alphaTest: 0.5 }),
    ]);
    mesh.name = name;
    scene.add(mesh);
  }
  const query = prepare(scene, 9, true);
  const hits = query.all(origin, direction, 2);
  assert.deepEqual(hits.map((hit: IAutoMovieInspectionRayHit) =>
    [hit.path, hit.triangle, hit.material]), [
    ["a", 1, "1"], ["a", 1, "2"], ["a", 2, "1"], ["a", 2, "2"], ["b", 1, "0"], ["b", 2, "0"],
  ]);
  assert.deepEqual(hits[0]!.vertices, [6, 7, 8]);
  assert.equal(query.nearest(origin, direction, Infinity)?.material, "1");
  assert.equal(query.blocked(origin, direction, 1), false);
});

test("refuses the budget before reading vertices and keeps queries off the scene", (): void => {
  class CountedMesh extends THREE.Mesh {
    public reads: number = 0;
    public override getVertexPosition(index: number, point: THREE.Vector3): THREE.Vector3 {
      ++this.reads;
      return super.getVertexPosition(index, point);
    }
  }
  const mesh: CountedMesh = new CountedMesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial({
    side: THREE.DoubleSide,
  }));
  mesh.position.z = 2;
  const scene: THREE.Scene = new THREE.Scene().add(mesh);
  for (const triangleBudget of [-1, 1.5, Number.MAX_SAFE_INTEGER + 1, 1]) {
    const result = AutoMovieRenderInspection.prepareRayQuery({
      scene, camera: new THREE.PerspectiveCamera(), triangleBudget, opaqueOnly: false,
    });
    assert.ok(!result.success);
    assert.equal(result.errors[0]?.cause, triangleBudget === 1 ? "over-budget" : "invalid-budget");
  }
  assert.equal(mesh.reads, 0);
  const query = prepare(scene, 2);
  assert.equal(mesh.reads, 4);
  scene.clear();
  assert.equal(query.all(origin, direction, 3).length, 1);
  assert.equal(query.blocked(origin, direction, 3), true);
  assert.ok(query.nearest(origin, direction, 3));
  assert.equal(mesh.reads, 4);
});

test("reports skipped-only coverage and still validates an empty query", (): void => {
  const scene: THREE.Scene = new THREE.Scene();
  const geometry: THREE.PlaneGeometry = new THREE.PlaneGeometry();
  const copies = new THREE.InstancedMesh(geometry, new THREE.MeshBasicMaterial(), 1);
  copies.name = "copies";
  const displaced = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
    displacementMap: new THREE.Texture(),
  }));
  displaced.name = "displaced";
  const batch = new THREE.BatchedMesh(1, 4, 6, new THREE.MeshBasicMaterial());
  batch.addInstance(batch.addGeometry(geometry));
  batch.name = "batch";
  scene.add(copies, displaced, batch, new THREE.Mesh());
  const ray = prepare(scene, 0);
  assert.deepEqual(ray.skipped, ["copies", "displaced", "batch"]);
  assert.equal(ray.triangles, 0);
  assert.equal(ray.nearest(origin, direction, Infinity), null);
  assert.equal(ray.blocked(origin, direction, Infinity), false);
  assert.deepEqual(ray.all(origin, direction, Infinity), []);
  assert.throws(() => ray.nearest(origin, [0, 0, 0], 1), /direction/);
  assert.throws(() => ray.all(origin, direction, 1, 2), /minimum/);
  assert.throws(() => ray.blocked([0, 0], direction, 2), /origin/);
  batch.dispose();
});

test("reports unbounded shader motion even outside the CPU ray box", (): void => {
  const scene = new THREE.Scene();
  const geometry = new THREE.PlaneGeometry(2, 2);
  const custom = new THREE.MeshStandardMaterial();
  custom.onBeforeCompile = (shader): void => {
    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>", "vec3 transformed = position - vec3(5.,0.,0.);",
    );
  };
  const forged = new THREE.MeshStandardMaterial();
  addRenderShaderPatch(forged, {
    key: SPARSE_MORPH_SHADER_KEY,
    apply: (shader): void => { shader.vertexShader = "void main(){gl_Position=vec4(0.);}"; },
  });
  const glass = new THREE.MeshPhysicalMaterial();
  addRenderShaderPatch(glass, ABSORBING_CHANNEL_PATCH);
  applySubsurfaceShading(glass, { r: 0.01, g: 0.02, b: 0.03 });
  for (const [name, material] of [
    ["shader", new THREE.ShaderMaterial()], ["hook", custom], ["forged", forged], ["glass", glass],
  ] as const) {
    const panel = new THREE.Mesh(geometry, material);
    panel.name = name;
    panel.position.set(material === custom ? 5 : 0, 0, -2);
    scene.add(panel);
  }
  const query = prepare(scene, 2);
  const expected = ["shader", "hook", "forged"];
  assert.deepEqual(query.skipped, expected);
  assert.equal(query.nearest(origin, [0, 0, -1], 3)?.path, "glass");
  const pick = AutoMovieRenderInspection.pick({
    scene, camera: new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10), point: { u: 0.5, v: 0.5 },
  });
  assert.deepEqual(pick.skipped, expected);
  assert.deepEqual(pick.hits.map((hit) => hit.path), ["glass"]);
});

test("clips the original draw interval before budgeting and picking", (): void => {
  const scene = new THREE.Scene();
  const material = new THREE.MeshBasicMaterial();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  for (const indexed of [false, true]) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(
      [-3, -2].flatMap((z: number): number[] => [-2,-2,z, 2,-2,z, 0,2,z]), 3,
    ));
    if (indexed) geometry.setIndex([0,1,2, 3,4,5]);
    geometry.setDrawRange(-3, 6);
    geometry.addGroup(0, 6, 0);
    scene.clear().add(new THREE.Mesh(geometry, indexed ? [material] : material));
    const query = prepare(scene, 1);
    assert.equal(query.triangles, 1);
    assert.equal(query.blocked(origin, [0, 0, -1], 2.5), false);
    const pick = AutoMovieRenderInspection.pick({ scene, camera, point: { u: 0.5, v: 0.5 } });
    assert.equal(pick.hits.length, 1);
    assert.ok(nclose(pick.hits[0]!.depth, 3, 1e-12));
    geometry.setDrawRange(-3, 3);
    assert.equal(prepare(scene, 0).triangles, 0);
  }
});

test("reads sparse morphs before both skinning methods and keeps the camera box posed", (): void => {
  const result = buildGeometry({
    type: "mesh",
    mesh: {
      positions: [2, 0, -2, 3, 0, -2, 2, 1, -2],
      indices: [0, 1, 2], normals: null, uvs: null, skin: null,
      targets: [{
        name: "slide", positions: [-2, 0, 0, -2, 0, 0, -2, 0, 0], normals: null,
      }],
    },
  });
  assert.ok(result.success);
  const geometry: THREE.BufferGeometry = result.value;
  const material = new THREE.MeshBasicMaterial();
  const camera = new THREE.OrthographicCamera(-0.75, 1.25, 1.125, -0.875, 0.1, 10);
  camera.updateMatrixWorld();
  const rigid: THREE.Mesh = new THREE.Mesh(geometry, material);
  applySparseMorphMaterial(material);
  bindSparseMorphTargets(rigid);
  rigid.morphTargetInfluences![0] = 1;
  const pick = AutoMovieRenderInspection.pick({
    scene: new THREE.Scene().add(rigid), camera, point: { u: 0.5, v: 0.5 },
  });
  assert.equal(pick.hits.length, 1);
  assert.ok(nclose(pick.hits[0]!.depth, 2, 1e-6));
  geometry.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(new Uint16Array(12), 4));
  geometry.setAttribute("skinWeight", new THREE.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], 4));
  for (const method of ["linear", "dual-quaternion"] as const) {
    if (method === "dual-quaternion") applyDualQuaternionSkinning(material);
    const mesh = new PosedSkinnedMesh(geometry, material, method);
    const root = new THREE.Bone();
    mesh.add(root);
    mesh.bind(new THREE.Skeleton([root]));
    bindSparseMorphTargets(mesh);
    mesh.morphTargetInfluences![0] = 1;
    root.position.z = -1;
    mesh.invalidatePose();
    const scene = new THREE.Scene().add(mesh);
    const ray = prepare(scene, 1);
    const hit = ray.nearest(origin, [0, 0, -4], 4);
    assert.ok(hit && nclose(hit.distance, 3, 1e-6));
    root.position.z = -3;
    assert.equal(prepare(scene, 1).blocked(origin, [0, 0, -1], 4), false);
    assert.equal(ray.blocked(origin, [0, 0, -1], 4), true);
  }
  geometry.dispose();
  material.dispose();
});
