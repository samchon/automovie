import type { IAutoMoviePlacedPixelsError, IAutoMovieResult } from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderInspectionCamera } from "../../../scene/inspection/AutoMovieRenderInspectionCamera";
import { measureCameraOcclusionPixels } from "../../camera-inspection/measureCameraOcclusionPixels";
import { measureDrawnNearSurface } from "../../camera-inspection/measureDrawnNearSurface";

const WIDTH: number = 40;
const HEIGHT: number = 30;

/**
 * Count what is left of a card behind walls whose share is known: none, one over
 * its left half, one seen through, one that a shader cuts, a crowd of two, and
 * one that only adds light. The same half wall then covers half of the frame as
 * a near surface.
 */
export function checkSubjectVisibility(
  renderer: THREE.WebGLRenderer,
  errors: string[],
  report?: (line: string) => void,
): void {
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(60, WIDTH / HEIGHT, 0.1, 100);
  const owned: { dispose: () => void }[] = [];

  function card(width: number, height: number, state: THREE.MeshBasicMaterialParameters = {}): THREE.Mesh {
    const mesh: THREE.Mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshBasicMaterial(state),
    );
    owned.push(mesh.geometry, mesh.material as THREE.Material);
    return mesh;
  }

  /** A wall two metres off that ends at the middle of the frame. */
  function half(state?: THREE.MeshBasicMaterialParameters): THREE.Mesh {
    const wall: THREE.Mesh = card(4, 4, state);
    wall.name = "wall";
    wall.position.set(-2, 0, -2);
    return wall;
  }

  function check(label: string, hidden: number, tolerance: number, wall?: THREE.Object3D): void {
    const subject: THREE.Mesh = card(2, 2);
    subject.name = "subject";
    subject.position.z = -4;
    const scene: THREE.Scene = new THREE.Scene().add(subject);
    if (wall !== undefined) scene.add(wall);
    const mask: number = subject.layers.mask;
    const material: THREE.Material | THREE.Material[] = subject.material;
    const measured: IAutoMovieResult<AutoMovieRenderInspectionCamera.IMeasuredPlacedPixels, IAutoMoviePlacedPixelsError, null> =
      measureCameraOcclusionPixels({ renderer, scene, camera, target: subject, width: WIDTH, height: HEIGHT, factor: 1 });
    if (!measured.success) {
      errors.push(`the visibility behind ${label} is not measured: ${measured.errors[0]?.reason}`);
      return;
    }
    const { pixels, hiders }: AutoMovieRenderInspectionCamera.IMeasuredPlacedPixels = measured.value;
    const share: number = 1 - pixels.visible / pixels.isolated;
    report?.(`visibility ${label} ${pixels.visible}/${pixels.isolated} ${hiders.map(({ path }): string => path).join(",")}`);
    if (pixels.isolated < 9_000) errors.push(`the card behind ${label} has only ${pixels.isolated} samples`);
    if (!(Math.abs(share - hidden) <= tolerance))
      errors.push(`${label} hides ${share} of the card, not ${hidden}`);
    if (hidden > 0 ? !hiders[0]?.path.includes("wall") : hiders.length !== 0)
      errors.push(`${label} is told to be ${hiders.map(({ path }): string => path).join(",")}`);
    if (subject.layers.mask !== mask || subject.material !== material)
      errors.push(`the audit behind ${label} leaves the scene changed`);
  }

  try {
    check("no wall", 0, 0);
    check("a half wall", 0.5, 0.01, half());
    check("a half wall seen through", 0.125, 0.01, half({ transparent: true, opacity: 0.25 }));
    check("a wall of light", 0, 0, half({ transparent: true, blending: THREE.AdditiveBlending }));

    const cut: THREE.Mesh = half({ alphaTest: 0.5, opacity: 0.25 });
    check("a wall that is cut out", 0, 0, cut);

    const crowd: THREE.InstancedMesh = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(4, 4),
      new THREE.MeshBasicMaterial(),
      2,
    );
    crowd.name = "wall";
    crowd.setMatrixAt(0, new THREE.Matrix4().makeTranslation(-2, 0, -2));
    // The second copy stands behind the card and hides nothing.
    crowd.setMatrixAt(1, new THREE.Matrix4().makeTranslation(2, 0, -6));
    owned.push(crowd, crowd.geometry, crowd.material as THREE.Material);
    check("a crowd of two", 0.5, 0.01, crowd);

    const wall: THREE.Mesh = half();
    wall.scale.set(4, 4, 1);
    wall.position.x = -8;
    const scene: THREE.Scene = new THREE.Scene().add(wall);
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    const near: AutoMovieRenderInspectionCamera.INearSurface = measureDrawnNearSurface({
      renderer, scene, camera, subjects: [], distance: 3, width: WIDTH, height: HEIGHT,
    });
    report?.(`near surface ${near.fraction} at ${near.nodes[0]?.depth}`);
    if (Math.abs(near.fraction - 0.5) > 0.01 || Math.abs((near.nodes[0]?.point.z ?? 0) + 2) > 1e-3)
      errors.push(`the near half wall covers ${near.fraction} at ${near.nodes[0]?.point.z}`);
  } finally {
    for (const resource of owned) resource.dispose();
  }
}
