import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/** Read the centre of a white Lambertian receiver under the shot's imported point light. */
export async function readExportLight(
  uri: string,
  x: number,
): Promise<number[][]> {
  const { scene, animations } = await new GLTFLoader().loadAsync(uri);
  if (
    animations.length !== 1 ||
    scene.getObjectsByProperty("isPointLight", true).length !== 1
  )
    throw new Error("Expected one animated shot with one point light.");
  const mixer = new THREE.AnimationMixer(scene);
  const action = mixer.clipAction(animations[0]!);
  action.clampWhenFinished = true;
  action.setLoop(THREE.LoopOnce, 1).play();
  mixer.setTime(0);
  const renderer = new THREE.WebGLRenderer();
  const target = new THREE.WebGLRenderTarget(1, 1);
  const camera = new THREE.OrthographicCamera(-0.25, 0.25, 0.25, -0.25, 0.1, 2);
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(),
    new THREE.MeshLambertMaterial(),
  );
  scene.add(plane);
  const readings: number[][] = [];
  try {
    renderer.setRenderTarget(target);
    // The two shots put the source at (3,3,1) and (7,3,1). The imported
    // marker is three metres below this view and cannot cover its centre.
    for (const [side, depth] of [
      [0, 4],
      [0, 8],
      [3, 4],
    ] as const) {
      plane.position.set(x + side, 3, 1 - depth);
      camera.position.copy(plane.position);
      camera.position.z += 1;
      renderer.render(scene, camera);
      const pixels = new Uint8Array(4);
      renderer.readRenderTargetPixels(target, 0, 0, 1, 1, pixels);
      readings.push(Array.from(pixels));
    }
    return readings;
  } finally {
    mixer.stopAllAction();
    mixer.uncacheRoot(scene);
    for (
      const mesh of
      scene.getObjectsByProperty("isMesh", true) as THREE.Mesh[]
    ) {
      mesh.geometry.dispose();
      for (const material of [mesh.material].flat()) material.dispose();
    }
    target.dispose();
    renderer.dispose();
  }
}
