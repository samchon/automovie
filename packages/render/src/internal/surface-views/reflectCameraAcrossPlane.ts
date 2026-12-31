import * as THREE from "three";

import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";

/**
 * Reflect a point, direction or camera across a world-space plane
 * `(planePoint, planeNormal)` with front half-space clipping plane and
 * optional Schlick Fresnel reflectance (#8800 G1).
 *
 * - Reflection law: `P' = P - 2 * dot(P - planePoint, n) * n`.
 * - Front half-space clip plane: `dot(P - planePoint, n) >= 0`.
 */
export function reflectCameraAcrossPlane(props: {
  readonly camera: THREE.Camera;
  readonly planePoint: THREE.Vector3;
  readonly planeNormal: THREE.Vector3;
}): {
  readonly reflectedCamera: THREE.Camera;
  readonly clipPlane: THREE.Plane;
  readonly cameraInFront: boolean;
  reflectPoint(point: THREE.Vector3): THREE.Vector3;
  isSphereInFront(sphere: THREE.Sphere): boolean;
  fresnelReflectance(baseReflectance: number, fresnel: boolean): number;
} {
  const n: THREE.Vector3 = props.planeNormal.clone().normalize();
  const p0: THREE.Vector3 = props.planePoint.clone();
  const clipPlane: THREE.Plane = new THREE.Plane().setFromNormalAndCoplanarPoint(
    n,
    p0,
  );

  function reflectPoint(point: THREE.Vector3): THREE.Vector3 {
    const dist: number = clipPlane.distanceToPoint(point);
    return point.clone().addScaledVector(n, -2 * dist);
  }

  function reflectDirection(dir: THREE.Vector3): THREE.Vector3 {
    const proj: number = dir.dot(n);
    return dir.clone().addScaledVector(n, -2 * proj);
  }

  updateWorldPlacement(props.camera);
  const eye: THREE.Vector3 = new THREE.Vector3().setFromMatrixPosition(
    props.camera.matrixWorld,
  );
  const cameraDist: number = clipPlane.distanceToPoint(eye);
  const cameraInFront: boolean = cameraDist > 0;

  const camQuat: THREE.Quaternion = new THREE.Quaternion().setFromRotationMatrix(
    props.camera.matrixWorld,
  );
  const forward: THREE.Vector3 = new THREE.Vector3(0, 0, -1).applyQuaternion(
    camQuat,
  );
  const up: THREE.Vector3 = new THREE.Vector3(0, 1, 0).applyQuaternion(camQuat);

  const reflectedEye: THREE.Vector3 = reflectPoint(eye);
  const reflectedTarget: THREE.Vector3 = reflectPoint(
    eye.clone().add(forward),
  );
  const reflectedUp: THREE.Vector3 = reflectDirection(up).normalize();

  const reflectedCamera: THREE.Camera = props.camera.clone();
  reflectedCamera.parent = null;
  reflectedCamera.position.copy(reflectedEye);
  reflectedCamera.up.copy(reflectedUp);
  reflectedCamera.lookAt(reflectedTarget);
  reflectedCamera.projectionMatrix.copy(props.camera.projectionMatrix);
  reflectedCamera.projectionMatrixInverse.copy(
    props.camera.projectionMatrixInverse,
  );
  reflectedCamera.updateMatrixWorld(true);

  function isSphereInFront(sphere: THREE.Sphere): boolean {
    return clipPlane.distanceToPoint(sphere.center) + sphere.radius > 0;
  }

  function fresnelReflectance(
    baseReflectance: number,
    fresnel: boolean,
  ): number {
    const r0: number = Math.max(0, Math.min(1, baseReflectance));
    if (!fresnel) return r0;
    const toEye: THREE.Vector3 = eye.clone().sub(p0);
    const len: number = toEye.length();
    if (len <= 0) return r0;
    const cosTheta: number = Math.max(0, Math.min(1, toEye.dot(n) / len));
    const oneMinus: number = 1 - cosTheta;
    const pow5: number = oneMinus * oneMinus * oneMinus * oneMinus * oneMinus;
    return r0 + (1 - r0) * pow5;
  }

  return {
    reflectedCamera,
    clipPlane,
    cameraInFront,
    reflectPoint,
    isSphereInFront,
    fresnelReflectance,
  };
}
