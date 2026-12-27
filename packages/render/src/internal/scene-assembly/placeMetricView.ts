import { AutoMovieGeometryMath } from "@automovie/geometry";
import * as THREE from "three";

import type { AutoMovieRenderSceneLayout } from "../../scene/assembly/AutoMovieRenderSceneLayout";

/**
 * Stand an orthographic camera before a scene, looking along any direction.
 *
 * The camera's axes are `z = -d`, `x = u x z` and `y = z x x` for the direction
 * `d` and the up vector `u`. An up vector along `d` gives way to the world axis
 * with the smallest share in `d`. The clips enclose the scene's box along `d`.
 */
export function placeMetricView(
  camera: THREE.OrthographicCamera,
  input: AutoMovieRenderSceneLayout.IMetricViewProps,
): void {
  const direction: THREE.Vector3 = new THREE.Vector3(
    input.direction.x,
    input.direction.y,
    input.direction.z,
  );
  if (direction.length() === 0)
    throw new Error("A metric view needs a direction to look along");
  direction.normalize();
  const back: THREE.Vector3 = direction.clone().negate();
  const up: THREE.Vector3 =
    input.up === undefined
      ? new THREE.Vector3(0, 1, 0)
      : new THREE.Vector3(input.up.x, input.up.y, input.up.z).normalize();
  const right: THREE.Vector3 = new THREE.Vector3().crossVectors(up, back);
  if (right.length() <= (1 / 1048576)) {
    const shares: number[] = direction.toArray().map(Math.abs);
    up.set(0, 0, 0).setComponent(shares.indexOf(Math.min(...shares)), 1);
    right.crossVectors(up, back);
  }
  right.normalize();
  up.crossVectors(back, right);

  const centre: THREE.Vector3 = new THREE.Vector3(
    input.centerMeters.x,
    input.centerMeters.y,
    input.centerMeters.z,
  );
  if (input.alignPixels === true)
    for (const axis of [right, up]) {
      const along: number = centre.dot(axis);
      const pitch: number = input.pixelPitchMeters;
      centre.addScaledVector(axis, Math.round(along / pitch) * pitch - along);
    }

  const { min, max }: AutoMovieRenderSceneLayout.IMetricViewProps["bounds"] =
    input.bounds;
  const depths: number[] = Array.from(
    { length: 8 },
    (_: unknown, index: number): number =>
      new THREE.Vector3(
        index & 1 ? max.x : min.x,
        index & 2 ? max.y : min.y,
        index & 4 ? max.z : min.z,
      )
        .sub(centre)
        .dot(direction),
  );
  const first: number = Math.min(...depths);
  const span: number = Math.max(...depths) - first;
  // Room before and behind the box, also for a box without depth.
  const room: number =
    Math.max(
      span,
      AutoMovieGeometryMath.hypot(max.x - min.x, max.y - min.y, max.z - min.z),
      input.pixelPitchMeters,
    ) / 64;
  camera.near = room;
  camera.far = span + 3 * room;
  camera.position.copy(centre).addScaledVector(direction, first - 2 * room);
  camera.up.copy(up);
  camera.quaternion.setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(right, up, back),
  );
}
