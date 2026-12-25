import type { AutoMovieHumanModel } from "@automovie/human";
import * as THREE from "three";

import type { AutoMovieRenderHumanCartoon } from "../../scene/skeletal/AutoMovieRenderHumanCartoon";
import { projectCartoonGaze } from "./projectCartoonGaze";

/**
 * Prepare the gaze of a figure's eye joints from the groups its pose places.
 *
 * The drawing places every joint from the same rest axes, so an eye that has
 * not turned in the head looks along the head's +Z.
 *
 * @returns A reader of the current placement, or undefined when the skeleton
 *   has no head joint or no eye joint.
 */
export function prepareCartoonEyeReader(
  bones: ReadonlyMap<string, THREE.Object3D>,
  roles: Pick<AutoMovieHumanModel.IRings["parts"], "head" | "eyes">,
): (() => AutoMovieRenderHumanCartoon.IHeadPoseEyes) | undefined {
  const head: THREE.Object3D | undefined = bones.get(roles.head);
  const left: THREE.Object3D | undefined = bones.get(roles.eyes.left);
  const right: THREE.Object3D | undefined = bones.get(
    roles.eyes.right,
  );
  if (head === undefined || (left === undefined && right === undefined))
    return undefined;
  const inverse: THREE.Quaternion = new THREE.Quaternion();
  const forward: THREE.Vector3 = new THREE.Vector3();
  function gaze(
    eye: THREE.Object3D | undefined,
  ): AutoMovieRenderHumanCartoon.IEyeGaze | undefined {
    return eye === undefined
      ? undefined
      : projectCartoonGaze(
          forward
            .set(0, 0, 1)
            .applyQuaternion(eye.quaternion)
            .applyQuaternion(inverse),
        );
  }
  return (): AutoMovieRenderHumanCartoon.IHeadPoseEyes => {
    inverse.copy(head.quaternion).invert();
    const leftGaze: AutoMovieRenderHumanCartoon.IEyeGaze | undefined =
      gaze(left);
    const rightGaze: AutoMovieRenderHumanCartoon.IEyeGaze | undefined =
      gaze(right);
    return {
      ...(leftGaze === undefined ? {} : { left: leftGaze }),
      ...(rightGaze === undefined ? {} : { right: rightGaze }),
    };
  };
}
