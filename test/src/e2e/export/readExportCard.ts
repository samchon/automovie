import * as THREE from "three";
import {
  GLTFLoader,
  type GLTF,
} from "three/examples/jsm/loaders/GLTFLoader.js";

/** Read the imported coverage on both sides of the card without scene lighting. */
export async function readExportCard(uri: string): Promise<number[][]> {
  const gltf: GLTF = await new GLTFLoader().loadAsync(uri);
  const mesh: THREE.Object3D | undefined = gltf.scene.getObjectByProperty(
    "isMesh",
    true,
  );
  if (
    !(mesh instanceof
    THREE.Mesh) ||
    !(mesh.material instanceof
    THREE.MeshStandardMaterial)
  )
    throw new Error("The imported scene has no metallic-roughness card.");
  const source: THREE.MeshStandardMaterial = mesh.material;
  const { map, metalnessMap, roughnessMap }: THREE.MeshStandardMaterial = source;
  if (!source.normalMap || source.normalScale.y !== 0.75
    || mesh.geometry.getAttribute("tangent")?.getW(0) !== -1)
    throw new Error("The normal map lost its signed V axis.");
  if (!map || !metalnessMap || metalnessMap !== roughnessMap
    || map.colorSpace !== THREE.SRGBColorSpace || metalnessMap.colorSpace !== THREE.NoColorSpace
    || map.flipY || metalnessMap.flipY || map.minFilter !== THREE.NearestFilter
    || map.magFilter !== THREE.NearestFilter || map.wrapS !== THREE.MirroredRepeatWrapping
    || map.wrapT !== THREE.RepeatWrapping || metalnessMap.wrapS !== THREE.ClampToEdgeWrapping
    || metalnessMap.minFilter !== THREE.LinearMipmapLinearFilter
    || source.metalness !== 0.5 || source.roughness !== 0.25 || source.transparent)
    throw new Error("The GLTFLoader result changed color, data, coverage or sampling.");
  const renderer: THREE.WebGLRenderer = new THREE.WebGLRenderer({
    alpha: true,
  });
  const target: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(2, 2);
  const camera: THREE.OrthographicCamera = new THREE.OrthographicCamera(
    -1,
    1,
    1,
    -1,
    0.1,
    4,
  );
  const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial({
    color: source.color,
    opacity: source.opacity,
    side: source.side,
    alphaTest: source.alphaTest,
    map,
  });
  mesh.material = material;
  const readings: number[][] = [];
  try {
    renderer.setRenderTarget(target);
    renderer.setClearColor(0, 0);
    for (const z of [2, -2]) {
      camera.position.z = z;
      camera.lookAt(0, 0, 0);
      renderer.render(gltf.scene, camera);
      const pixels: Uint8Array = new Uint8Array(16);
      renderer.readRenderTargetPixels(target, 0, 0, 2, 2, pixels);
      readings.push(Array.from(pixels));
    }
    camera.position.z = 2;
    camera.lookAt(0, 0, 0);
    const imported: THREE.MeshNormalMaterial = new THREE.MeshNormalMaterial({
      normalMap: source.normalMap,
      normalScale: source.normalScale,
    });
    const derivative: THREE.MeshNormalMaterial = new THREE.MeshNormalMaterial({
      normalMap: source.normalMap,
      normalScale: new THREE.Vector2(0.75, 0.75),
    });
    // Recreate the original tangentless shader on the same plane, UVs and
    // pixels. Do not change the loader's imported orientation or slope sign.
    const restored: THREE.BufferGeometry = mesh.geometry.clone();
    restored.deleteAttribute("tangent");
    const original: THREE.BufferGeometry = mesh.geometry;
    try {
      for (const shader of [imported, derivative]) {
        mesh.material = shader;
        mesh.geometry = shader === imported ? original : restored;
        renderer.render(gltf.scene, camera);
        const pixels: Uint8Array = new Uint8Array(16);
        renderer.readRenderTargetPixels(target, 0, 0, 2, 2, pixels);
        readings.push(Array.from(pixels));
      }
    } finally {
      mesh.geometry = original;
      restored.dispose();
      imported.dispose();
      derivative.dispose();
    }
  } finally {
    material.dispose();
    source.dispose();
    map.dispose();
    metalnessMap.dispose();
    source.normalMap.dispose();
    mesh.geometry.dispose();
    target.dispose();
    renderer.dispose();
  }
  return readings;
}
