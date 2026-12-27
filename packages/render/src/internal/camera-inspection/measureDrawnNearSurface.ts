import { AutoMovieGeometryText } from "@automovie/geometry";
import * as THREE from "three";

import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";
import { readRenderInspectionPath } from "../inspection-identity/readRenderInspectionPath";
import type { IOutlineBody } from "../render-modes/IOutlineBody";
import { findOutlineBody } from "../render-modes/findOutlineBody";
import type { IBodyPictures } from "./IBodyPictures";
import type { ICameraOcclusionLease } from "./ICameraOcclusionLease";
import type { ICameraOcclusionScratch } from "./ICameraOcclusionScratch";
import { NEAR_SURFACE_COLUMNS } from "./NEAR_SURFACE_COLUMNS";
import { withBodyPictures } from "./withBodyPictures";
import { withCameraOcclusionScratch } from "./withCameraOcclusionScratch";

/**
 * Measure how much of the frame surfaces nearer than a distance cover, from a
 * drawn picture of bodies and distances.
 *
 * It answers like `measureInspectionNearSurface` for every surface the renderer
 * draws, so it skips none. A surface that is seen through counts for its share.
 */
export function measureDrawnNearSurface(
  props: Omit<AutoMovieRenderInspectionCamera.INearSurfaceProps, "triangleBudget"> & {
    readonly renderer: THREE.WebGLRenderer;
    readonly width: number;
    readonly height: number;
  },
  lease?: ICameraOcclusionLease,
  shared?: {
    readonly pictures: IBodyPictures;
    readonly scratch: ICameraOcclusionScratch;
  },
): AutoMovieRenderInspectionCamera.INearSurface {
  const { renderer, scene, camera, subjects, distance }: typeof props = props;
  const held: Set<THREE.Object3D> = new Set();
  for (const root of subjects)
    root.traverse((object: THREE.Object3D): void => void held.add(object));
  const width: number = NEAR_SURFACE_COLUMNS;
  const height: number = Math.max(
    1,
    Math.round((width * props.height) / props.width),
  );
  function measureWith(
    scratch: ICameraOcclusionScratch,
    pictures: IBodyPictures,
  ): AutoMovieRenderInspectionCamera.INearSurface {
    const { bodies, draw } = pictures;
    pictures.setSolid?.(held);
    const read: Float32Array = draw(
      scratch.whole,
      { x: 0, y: 0, width, height, rasterWidth: width, rasterHeight: height },
      undefined,
      scratch.pixels?.("whole", 4 * width * height),
    );
    const lookupMesh: (body: number) => THREE.Mesh | undefined =
      buildNonHeldBodyLookup(bodies, held);
    const tallies: Map<THREE.Mesh, { samples: number; depth: number; at: number }> = new Map();
    let near: number = 0;
    const total: number = width * height;
    for (let at: number = 0; at < total; ++at) {
      const depth: number = Math.abs(read[at * 4]!);
      if (depth === 0 || depth >= distance) continue;
      const mesh: THREE.Mesh | undefined = lookupMesh(read[at * 4 + 1]!);
      if (mesh === undefined) continue;
      ++near;
      const tally: { samples: number; depth: number; at: number } | undefined = tallies.get(
        mesh,
      );
      if (tally === undefined) tallies.set(mesh, { samples: 1, depth, at });
      else {
        ++tally.samples;
        if (depth < tally.depth) Object.assign(tally, { depth, at });
      }
    }
    const rays: number = total;
    const inverseProjection: THREE.Matrix4 | null =
      tallies.size > 0 ? camera.projectionMatrix.clone().invert() : null;
    return {
      rays,
      fraction: near / rays,
      triangles: 0,
      skipped: [],
      nodes: [...tallies]
        .map((
          [mesh, { samples, depth, at }],
        ): AutoMovieRenderInspectionCamera.INearSurfaceNode => ({
          path: readRenderInspectionPath({ root: scene, object: mesh }),
          fraction: samples / rays,
          depth,
          point: place(
            camera,
            inverseProjection!,
            ((at % width) + 0.5) / width,
            (Math.floor(at / width) + 0.5) / height,
            depth,
          ),
        }))
        .sort((a, b): number =>
          b.fraction - a.fraction || AutoMovieGeometryText.compareCodeUnits(a.path, b.path)),
    };
  }
  if (shared !== undefined) return measureWith(shared.scratch, shared.pictures);
  function run(
    scratch: ICameraOcclusionScratch,
  ): AutoMovieRenderInspectionCamera.INearSurface {
    return withBodyPictures(
      { renderer, scene, camera, solid: held },
      (pictures: IBodyPictures): AutoMovieRenderInspectionCamera.INearSurface =>
        measureWith(scratch, pictures),
    );
  }
  return lease !== undefined && lease.renderer === renderer
    ? run(lease.scratch)
    : withCameraOcclusionScratch(run);
}

/** Maximum body ID backed by a direct mesh lookup table. */
const LUT_LIMIT: number = 65_536;

/** O(1) lookup of the non-subject mesh owning a body ID. */
function buildNonHeldBodyLookup(
  bodies: readonly IOutlineBody[],
  held: ReadonlySet<THREE.Object3D>,
): (body: number) => THREE.Mesh | undefined {
  if (bodies.length === 0) return (): undefined => undefined;
  const maxFirst: number = bodies[bodies.length - 1]!.first;
  const lastMesh: THREE.Mesh | undefined = held.has(
    bodies[bodies.length - 1]!.mesh,
  )
    ? undefined
    : bodies[bodies.length - 1]!.mesh;
  if (maxFirst <= LUT_LIMIT) {
    const lut: (THREE.Mesh | undefined)[] = new Array(maxFirst + 1);
    for (let i: number = 0; i < bodies.length; ++i) {
      const mesh: THREE.Mesh = bodies[i]!.mesh;
      if (held.has(mesh)) continue;
      const start: number = Math.max(0, bodies[i]!.first);
      const end: number =
        i + 1 < bodies.length
          ? Math.min(maxFirst + 1, bodies[i + 1]!.first)
          : maxFirst + 1;
      for (let id: number = start; id < end; ++id) lut[id] = mesh;
    }
    return (body: number): THREE.Mesh | undefined =>
      body >= maxFirst ? lastMesh : body >= 0 ? lut[body | 0] : undefined;
  }
  return (body: number): THREE.Mesh | undefined => {
    const mesh: THREE.Mesh | undefined = findOutlineBody(bodies, body)?.mesh;
    return mesh === undefined || held.has(mesh) ? undefined : mesh;
  };
}

/** The world point at a distance along the camera's axis, at a place of the frame from the bottom left. */
function place(
  camera: THREE.Camera,
  inverse: THREE.Matrix4,
  x: number,
  y: number,
  depth: number,
): { x: number; y: number; z: number } {
  const from: THREE.Vector3 = new THREE.Vector3(2 * x - 1, 2 * y - 1, 0.25).applyMatrix4(
    inverse,
  );
  const to: THREE.Vector3 = new THREE.Vector3(2 * x - 1, 2 * y - 1, 0.75).applyMatrix4(
    inverse,
  );
  const point: THREE.Vector3 = from
    .lerp(to, (-depth - from.z) / (to.z - from.z))
    .applyMatrix4(camera.matrixWorld);
  return { x: point.x, y: point.y, z: point.z };
}
