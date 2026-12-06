import * as THREE from "three";

import { SceneTrack } from "@automovie/gallery";

/**
 * Expand a box by every position a packed track records, exactly.
 *
 * Figure groups come first in each frame; each bone's world position is its
 * stored position through `reflect`. Each prop group's frame position is
 * world, and each part's model-local position goes through the frame's
 * rotation and position. Interpolated placements lie between the recorded
 * endpoints, so the recorded ones bound the take. It scans each frame's
 * figure span and each prop group contiguously, reading every row once.
 *
 * @param box The box to expand.
 * @param values The track's values.
 * @param reader The track's reader, for its frame width and group offsets.
 * @param figures How many leading groups are figures.
 * @param reflect The matrix that puts a figure's own frame in the world.
 */
export function expandSceneTrackBounds(
  box: THREE.Box3,
  values: SceneTrack.Values,
  reader: SceneTrack.IReader,
  figures: number,
  reflect: THREE.Matrix4,
): void {
  const { width, offsets }: SceneTrack.IReader = reader;
  const point: THREE.Vector3 = new THREE.Vector3();
  const frame: THREE.Vector3 = new THREE.Vector3();
  const rotation: THREE.Quaternion = new THREE.Quaternion();
  const figureWidth: number = offsets[figures] ?? width;
  for (let base: number = 0; base < values.length; base += width) {
    for (
      let offset: number = base;
      offset < base + figureWidth;
      offset += SceneTrack.STRIDE
    )
      box.expandByPoint(
        point
          .fromArray(values, offset)
          .divideScalar(SceneTrack.POSITION_SCALE)
          .applyMatrix4(reflect),
      );
    for (let group: number = figures; group < offsets.length; group++) {
      const first: number = base + offsets[group]!;
      const end: number = base + (offsets[group + 1] ?? width);
      frame.fromArray(values, first).divideScalar(SceneTrack.POSITION_SCALE);
      box.expandByPoint(frame);
      if (first + SceneTrack.STRIDE === end) continue;
      rotation.fromArray(values, first + 3).normalize();
      for (
        let offset: number = first + SceneTrack.STRIDE;
        offset < end;
        offset += SceneTrack.STRIDE
      )
        box.expandByPoint(
          point
            .fromArray(values, offset)
            .divideScalar(SceneTrack.POSITION_SCALE)
            .applyQuaternion(rotation)
            .add(frame),
        );
    }
  }
}
