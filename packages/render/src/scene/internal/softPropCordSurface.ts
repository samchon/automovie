import type {
  IAutoMovieSoftBodySurface,
  IAutoMovieSoftBounds,
} from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderCollisionSource } from "../AutoMovieRenderCollisionSource";

/** UVs and triangle winding shared by visible frames of the same ring count. */
export interface ISoftPropCordTopology {
  readonly ringCount: number;
  readonly uvs: number[];
  readonly indices: number[];
}

/** The drawable tube, its reusable topology and the particles it follows. */
export interface ISoftPropCordSurface {
  readonly surface: IAutoMovieSoftBodySurface;
  readonly topology: ISoftPropCordTopology;
  readonly source: AutoMovieRenderCollisionSource.ICord;
}

const RADIAL_SEGMENTS: number = 8;
const RING_SIZE: number = RADIAL_SEGMENTS + 1;
const RING_DIRECTIONS: readonly THREE.Vector2[] = Array.from(
  { length: RING_SIZE },
  (_, side: number): THREE.Vector2 => {
    const angle: number = (side / RADIAL_SEGMENTS) * Math.PI * 2;
    return new THREE.Vector2(-Math.cos(angle), Math.sin(angle));
  },
);

/** Project an unindexed cord in world metres, or return null if it collapses. */
export function softPropCordSurface(
  surface: IAutoMovieSoftBodySurface,
  radius: number,
  previous: ISoftPropCordTopology | undefined,
): ISoftPropCordSurface | null {
  const positions: readonly number[] = surface.mesh.positions;
  if (
    Math.fround(radius) <= 0 ||
    surface.bounds !== null ||
    (surface.mesh.indices?.length ?? 0) !== 0 ||
    positions.length < 6 ||
    positions.length % 3 !== 0
  )
    throw new Error(
      `Soft prop domain "${surface.domain}" needs an unindexed cord of at least two particles and a positive radius.`,
    );

  const points: number[] = [];
  for (let offset: number = 0; offset < positions.length; offset += 3) {
    const x: number = positions[offset]!;
    const y: number = positions[offset + 1]!;
    const z: number = positions[offset + 2]!;
    // Detects overflow of this code's own Float32 tube buffer, which a
    // binary64 particle past Float32 range rounds to an infinity.
    if (
      Math.abs(Math.fround(x)) === Infinity ||
      Math.abs(Math.fround(y)) === Infinity ||
      Math.abs(Math.fround(z)) === Infinity
    )
      throw new Error(
        `Soft prop domain "${surface.domain}" has an unrepresentable cord particle.`,
      );
    const end: number = points.length;
    if (
      end === 0 ||
      points[end - 3] !== x ||
      points[end - 2] !== y ||
      points[end - 1] !== z
    )
      points.push(x, y, z);
  }
  if (points.length < 6) return null;

  const ringCount: number = points.length / 3;
  const segments: number = ringCount - 1;
  const path: ParticlePath = new ParticlePath(points, segments);
  const frames: ReturnType<ParticlePath["computeFrenetFrames"]> =
    path.computeFrenetFrames(segments, false);
  const vertices: number[] = [];
  const normals: number[] = [];
  const box: THREE.Box3 = new THREE.Box3();
  const centre: THREE.Vector3 = new THREE.Vector3();
  const normal: THREE.Vector3 = new THREE.Vector3();
  const vertex: THREE.Vector3 = new THREE.Vector3();

  // Open rings follow three.js r187 TubeGeometry (MIT, © 2010–2026 three.js authors).
  // https://github.com/mrdoob/three.js/blob/r187/src/geometries/TubeGeometry.js
  for (let ring: number = 0; ring < ringCount; ++ring) {
    path.getPointAt(ring / segments, centre);
    const ringNormal: THREE.Vector3 = frames.normals[ring]!;
    const binormal: THREE.Vector3 = frames.binormals[ring]!;
    for (const { x: cosine, y: sine } of RING_DIRECTIONS) {
      normal
        .set(
          cosine * ringNormal.x + sine * binormal.x,
          cosine * ringNormal.y + sine * binormal.y,
          cosine * ringNormal.z + sine * binormal.z,
        )
        .normalize();
      normals.push(
        Math.fround(normal.x),
        Math.fround(normal.y),
        Math.fround(normal.z),
      );
      // The extents follow the exact Float32 vertices uploaded to the mesh.
      vertex.set(
        Math.fround(centre.x + radius * normal.x),
        Math.fround(centre.y + radius * normal.y),
        Math.fround(centre.z + radius * normal.z),
      );
      vertices.push(vertex.x, vertex.y, vertex.z);
      box.expandByPoint(vertex);
    }
  }
  const bounds: IAutoMovieSoftBounds = {
    min: { x: box.min.x, y: box.min.y, z: box.min.z },
    max: { x: box.max.x, y: box.max.y, z: box.max.z },
  };
  const topology: ISoftPropCordTopology =
    previous?.ringCount === ringCount ? previous : cordTopology(ringCount);
  return {
    surface: {
      domain: surface.domain,
      step: surface.step,
      bounds,
      mesh: {
        positions: vertices,
        normals,
        uvs: topology.uvs,
        indices: topology.indices,
        skin: null,
      },
    },
    topology,
    source: { radius, points },
  };
}

/** Create the open tube's seam UVs and two triangles per adjacent ring side. */
function cordTopology(ringCount: number): ISoftPropCordTopology {
  const uvs: number[] = [];
  const indices: number[] = [];
  const segments: number = ringCount - 1;
  for (let ring: number = 0; ring < ringCount; ++ring) {
    const u: number = Math.fround(ring / segments);
    for (let side: number = 0; side < RING_SIZE; ++side)
      uvs.push(u, side / RADIAL_SEGMENTS);
  }
  for (let ring: number = 0; ring < segments; ++ring) {
    const start: number = ring * RING_SIZE;
    for (let side: number = 0; side < RADIAL_SEGMENTS; ++side) {
      const here: number = start + side;
      const next: number = here + RING_SIZE;
      indices.push(here, next, here + 1, next, next + 1, here + 1);
    }
  }
  return { ringCount, uvs, indices };
}

/*
 * A piecewise straight path with one uniformly indexed parameter per particle.
 */
class ParticlePath extends THREE.Curve<THREE.Vector3> {
  private readonly start: THREE.Vector3 = new THREE.Vector3();
  private readonly end: THREE.Vector3 = new THREE.Vector3();

  /*
   * At least two points, with each consecutive pair distinct.
   */
  public constructor(
    private readonly points: readonly number[],
    private readonly segments: number,
  ) {
    super();
  }

  /*
   * Interpolate between the adjacent particle indices around this parameter.
   */
  public override getPoint(
    t: number,
    target: THREE.Vector3 = new THREE.Vector3(),
  ): THREE.Vector3 {
    const scaled: number = t * this.segments;
    const from: number = Math.min(this.segments - 1, Math.floor(scaled));
    const offset: number = from * 3;
    return target.lerpVectors(
      this.start.fromArray(this.points, offset),
      this.end.fromArray(this.points, offset + 3),
      scaled - from,
    );
  }

  /*
   * Tube rings use the authored particle spacing in place of arc-length
   * spacing.
   */
  public override getPointAt(u: number, target?: THREE.Vector3): THREE.Vector3 {
    return this.getPoint(u, target);
  }

  /*
   * Use the outgoing segment at each SDK ring, with an incoming one at the end.
   */
  public override getTangentAt(
    u: number,
    target: THREE.Vector3 = new THREE.Vector3(),
  ): THREE.Vector3 {
    const offset: number =
      Math.min(this.segments - 1, Math.round(u * this.segments)) * 3;
    return target
      .subVectors(
        this.end.fromArray(this.points, offset + 3),
        this.start.fromArray(this.points, offset),
      )
      .normalize();
  }
}
