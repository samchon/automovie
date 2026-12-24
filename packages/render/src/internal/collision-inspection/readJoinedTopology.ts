import * as THREE from "three";

import type { ICollisionGeometryReadings } from "./ICollisionGeometryReadings";
import type { ICollisionTopology } from "./ICollisionTopology";
import type { IJoinedTopology } from "./IJoinedTopology";
import { matchesTopologyInput } from "./matchesTopologyInput";
import { readCollisionTopology } from "./readCollisionTopology";
import { readTopologyInput } from "./readTopologyInput";

/**
 * Read the surface that the pieces of one part draw together.
 *
 * The vertices of the pieces follow one another. The pieces meet at equal rest
 * positions, so a body that was cut into regions is closed again.
 */
export function readJoinedTopology(
  pieces: readonly THREE.Mesh[],
  readings: ICollisionGeometryReadings,
): ICollisionTopology | null {
  const first: THREE.BufferGeometry = pieces[0]!.geometry;
  if (pieces.length === 1) return readCollisionTopology(first);
  const held: IJoinedTopology | undefined = readings.joined?.get(first);
  if (
    held !== undefined &&
    held.pieces.length === pieces.length &&
    held.pieces.every(
      ({ geometry, input }, index: number): boolean =>
        geometry === pieces[index]!.geometry && matchesTopologyInput(input, geometry),
    )
  )
    return held.topology;

  const positions: number[] = [];
  const triangles: number[] = [];
  const point: THREE.Vector3 = new THREE.Vector3();
  for (const { geometry } of pieces) {
    const topology: ICollisionTopology | null = readCollisionTopology(geometry);
    const base: number = positions.length / 3;
    const rest: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = geometry.getAttribute(
      "position",
    );
    for (let i: number = 0; i < rest.count; ++i) {
      point.fromBufferAttribute(rest, i);
      positions.push(point.x, point.y, point.z);
    }
    for (const vertex of topology?.triangles ??
      [])
      triangles.push(base + vertex);
  }
  const whole: THREE.BufferGeometry = new THREE.BufferGeometry();
  whole.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  whole.setIndex(new THREE.Uint32BufferAttribute(triangles, 1));
  const topology: ICollisionTopology | null = readCollisionTopology(whole);
  readings.joined?.set(first, {
    pieces: pieces.map(
      ({ geometry }: THREE.Mesh): IJoinedTopology["pieces"][number] => ({
        geometry,
        input: readTopologyInput(geometry),
      }),
    ),
    topology,
  });
  return topology;
}
