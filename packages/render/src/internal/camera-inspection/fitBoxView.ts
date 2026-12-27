import { AutoMovieGeometryMath } from "@automovie/geometry";
import * as THREE from "three";

import type { IBoxFit } from "./IBoxFit";
import type { IBoxFitProps } from "./IBoxFitProps";
import { orthographicViewClips } from "./orthographicViewClips";

/**
 * Stand an eye off a box so that its eight corners fit the picture.
 *
 * With camera axes x right, y up and z toward the eye, a corner fits a
 * perspective picture when the eye is at least `z + m max(|x| / tan h, |y| /
 * tan v)` from the centre, for the margin `m`. A box seen exactly end on has no
 * width or height; it takes half its diagonal for both.
 *
 * The near plane lies halfway to the nearest corner. The far plane holds
 * every corner and reaches back to `far` as long as the depth ratio stays under
 * `2^16`, at which a 24-bit buffer steps by 1/256 of the distance.
 */
export function fitBoxView(props: IBoxFitProps): IBoxFit {
  const { halfExtent, aspect, margin }: IBoxFitProps = props;
  const axes: THREE.Matrix4 = new THREE.Matrix4().lookAt(
    new THREE.Vector3(props.back.x, props.back.y, props.back.z),
    new THREE.Vector3(),
    new THREE.Vector3(props.up.x, props.up.y, props.up.z),
  );
  const view: THREE.Matrix4 = axes.clone().transpose();
  const corners: THREE.Vector3[] = Array.from(
    { length: 8 },
    (_: unknown, index: number): THREE.Vector3 =>
      new THREE.Vector3(
        index & 1 ? halfExtent.x : -halfExtent.x,
        index & 2 ? halfExtent.y : -halfExtent.y,
        index & 4 ? halfExtent.z : -halfExtent.z,
      ).applyMatrix4(view),
  );
  const radius: number = AutoMovieGeometryMath.hypot(
    halfExtent.x,
    halfExtent.y,
    halfExtent.z,
  );
  const flat: boolean = corners.every(
    ({ x, y }: THREE.Vector3): boolean =>
      Math.max(Math.abs(x), Math.abs(y)) <= 8 * Number.EPSILON * radius,
  );
  /** Half the picture height a corner needs at its own depth. */
  function halfOf({ x, y }: THREE.Vector3): number {
    return flat
      ? radius / Math.min(1, aspect)
      : Math.max(Math.abs(y), Math.abs(x) / aspect);
  }
  if (props.fovDeg === null) {
    const distance: number = 2 * radius;
    return {
      distance,
      half: margin * Math.max(...corners.map(halfOf)),
      ...orthographicViewClips(distance),
    };
  }
  const slope: number = AutoMovieGeometryMath.tan(
    THREE.MathUtils.degToRad(props.fovDeg) / 2,
  );
  const distance: number = Math.max(
    ...corners.map(
      (corner: THREE.Vector3): number =>
        corner.z + (margin * halfOf(corner)) / slope,
    ),
  );
  const depths: number[] = corners.map(
    ({ z }: THREE.Vector3): number => distance - z,
  );
  const last: number = Math.max(...depths) * (1 + (1 / 1024));
  // A margin under one can put the eye inside the box.
  const near: number = Math.max(Math.min(...depths) / 2, last / 65536);
  return {
    distance,
    half: distance * slope,
    near,
    far: Math.max(last, Math.min(props.far, near * 65536)),
  };
}
