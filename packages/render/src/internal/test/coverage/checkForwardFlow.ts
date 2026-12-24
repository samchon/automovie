import * as THREE from "three";

import { FLOW_UNKNOWN } from "../../optical-flow/FLOW_UNKNOWN";
import type { IFlowFrame } from "../../optical-flow/IFlowFrame";
import type { IFlowState } from "../../optical-flow/IFlowState";
import { createFlowState } from "../../optical-flow/createFlowState";
import { disposeFlowState } from "../../optical-flow/disposeFlowState";
import { measureForwardFlow } from "../../optical-flow/measureForwardFlow";
import { readFlowFrame } from "../../optical-flow/readFlowFrame";
import type { IPlacedDeformation } from "../../vertex-deformation/IPlacedDeformation";
import { bindVertexDeformations } from "../../vertex-deformation/bindVertexDeformations";
import { createPlacedDeformation } from "../../vertex-deformation/createPlacedDeformation";

const WIDTH: number = 40;
const HEIGHT: number = 30;

/** Focal length in pixels of a 60 degree lens over the raster height. */
const FOCAL: number = HEIGHT / 2 / Math.tan(Math.PI / 6);

/**
 * Measure the forward flow of scenes whose flow is known from the pinhole: a
 * card that rests, moves, is hidden, turned away, cut anew or shown in another
 * shot, and one that a morph, a bound deformation or an instance of a crowd
 * that is sorted anew moves.
 */
export function checkForwardFlow(
  renderer: THREE.WebGLRenderer,
  errors: string[],
  report?: (line: string) => void,
): void {
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(60, WIDTH / HEIGHT, 0.1, 100);
  const state: IFlowState = createFlowState();
  const owned: { dispose: () => void }[] = [];

  /** A card at four metres, 13 pixels wide and high for a size of two. */
  function card(width: number, side: THREE.Side = THREE.FrontSide): THREE.Mesh {
    const mesh: THREE.Mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(width, 2),
      new THREE.MeshBasicMaterial({ side }),
    );
    mesh.position.z = -4;
    owned.push(mesh.geometry, mesh.material as THREE.Material);
    return mesh;
  }

  function read(scene: THREE.Scene, shot: string, kept?: IFlowFrame): IFlowFrame {
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    return readFlowFrame({ state, renderer, scene, camera, width: WIDTH, height: HEIGHT, shot, kept });
  }

  /** Compare the flow after a change with what the listed pixels are to have. */
  function check(
    label: string,
    meshes: THREE.Object3D[],
    change: () => void,
    expected: readonly (readonly [x: number, y: number, flow: readonly [number, number] | null])[],
    shot: string = "a",
  ): void {
    const scene: THREE.Scene = new THREE.Scene().add(...meshes);
    const now: IFlowFrame = read(scene, "a");
    change();
    const flow: Float32Array = measureForwardFlow(state, renderer, now, read(scene, shot, now));
    for (const [x, y, wanted] of expected) {
      const at: number = (y * WIDTH + x) * 2;
      const got: number[] = [flow[at]!, flow[at + 1]!];
      report?.(`flow ${label} at ${x},${y} ${got.join(",")}`);
      const right: boolean =
        wanted === null
          ? got.every((value: number): boolean => value === FLOW_UNKNOWN)
          : wanted.every((value: number, axis: number): boolean =>
              // What rests has a flow of exactly zero.
              wanted[0] === 0 && wanted[1] === 0
                ? got[axis] === 0
                : Math.abs(got[axis]! - value) < 1e-3,
            );
      if (!right) errors.push(`the flow of ${label} at ${x},${y} is ${got.join(",")}, not ${wanted?.join(",") ?? "unknown"}`);
    }
  }

  try {
    const still: THREE.Mesh = card(2);
    check("a card at rest", [still], (): void => {}, [[19, 14, [0, 0]], [2, 2, null]]);

    const moved: THREE.Mesh = card(2);
    check("a moved and renamed card", [moved], (): void => {
      moved.position.set(0.3, 0.2, -4);
      moved.name = "elsewhere";
    }, [[19, 14, [0.075 * FOCAL, -0.05 * FOCAL]]]);

    const wall: THREE.Mesh = card(2);
    const post: THREE.Mesh = card(0.4);
    post.position.set(-3, 0, -2);
    check("a wall behind a post", [wall, post], (): void => {
      post.position.x = 0;
    }, [[19, 14, null], [15, 14, [0, 0]]]);

    // The centre of pixel 22 stands 2.5 pixels right of the turning axis.
    const front: THREE.Mesh = card(2);
    check("a card turned away", [front], (): void => {
      front.rotation.y = Math.PI;
    }, [[22, 14, null]]);
    const both: THREE.Mesh = card(2, THREE.DoubleSide);
    check("a turned card of two sides", [both], (): void => {
      both.rotation.y = Math.PI;
    }, [[22, 14, [-5, 0]]]);

    check("a card of another shot", [still], (): void => {}, [[19, 14, null]], "b");

    const recut: THREE.Mesh = card(2);
    check("a card cut anew", [recut], (): void => {
      const index: THREE.BufferAttribute = recut.geometry.index!;
      index.setX(0, index.getX(1));
      index.needsUpdate = true;
    }, [[17, 16, null], [22, 12, null]]);

    const morphed: THREE.Mesh = card(2);
    morphed.geometry.morphTargetsRelative = true;
    morphed.geometry.morphAttributes.position = [
      new THREE.Float32BufferAttribute([0.4, 0, 0, 0.4, 0, 0, 0.4, 0, 0, 0.4, 0, 0], 3),
    ];
    morphed.updateMorphTargets();
    check("a morphed card", [morphed], (): void => {
      morphed.morphTargetInfluences![0] = 1;
    }, [[19, 14, [0.1 * FOCAL, 0]]]);

    const lift: IPlacedDeformation = createPlacedDeformation({
      key: "flowLift",
      uniforms: { flowLiftHeight: { value: 0 } },
      declarations: "uniform float flowLiftHeight;",
      prepare: "",
      normal: "",
      position: "transformed.y += flowLiftHeight;",
      bounded: false,
    });
    const lifted: THREE.Mesh = card(2);
    bindVertexDeformations(lifted, [lift]);
    check("a deformed card", [lifted], (): void => {
      lift.uniforms.flowLiftHeight!.value = 0.2;
    }, [[19, 14, [0, -0.05 * FOCAL]]]);

    const source: THREE.Mesh = card(0.8);
    const crowd: THREE.InstancedMesh = new THREE.InstancedMesh(source.geometry, source.material, 2);
    owned.push(crowd);
    function stand(members: readonly number[], up: number): void {
      crowd.userData.automovieSlots = [...members];
      for (const [at, member] of members.entries())
        crowd.setMatrixAt(at, new THREE.Matrix4().makeTranslation(member === 5 ? -0.6 : 0.6, up, -4));
      crowd.instanceMatrix.needsUpdate = true;
      crowd.computeBoundingSphere();
    }
    stand([5, 9], 0);
    check("a crowd sorted anew", [crowd], (): void => stand([9, 5], 0.1), [
      [16, 14, [0, -0.025 * FOCAL]],
      [23, 14, [0, -0.025 * FOCAL]],
    ]);
  } finally {
    disposeFlowState(state);
    for (const item of owned) item.dispose();
  }
}
