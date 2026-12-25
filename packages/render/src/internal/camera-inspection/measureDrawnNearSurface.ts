import { AutoMovieGeometryText } from "@automovie/geometry";
import * as THREE from "three";

import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";
import { readRenderInspectionPath } from "../inspection-identity/readRenderInspectionPath";
import { findOutlineBody } from "../render-modes/findOutlineBody";
import type { IBodyPictures } from "./IBodyPictures";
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
  return withCameraOcclusionScratch(
    (
      { whole }: ICameraOcclusionScratch,
    ): AutoMovieRenderInspectionCamera.INearSurface =>
      withBodyPictures(
        { renderer, scene, camera, solid: held },
        (
          { bodies, draw }: IBodyPictures,
        ): AutoMovieRenderInspectionCamera.INearSurface => {
          const read: Float32Array = draw(whole, {
            x: 0, y: 0, width, height, rasterWidth: width, rasterHeight: height,
          });
          const tallies: Map<THREE.Mesh, { samples: number; depth: number; at: number }> = new Map();
          let near: number = 0;
          for (let at: number = 0; at < width * height; ++at) {
            const depth: number = Math.abs(read[at * 4]!);
            if (depth === 0 || depth >= distance) continue;
            const mesh: THREE.Mesh | undefined = findOutlineBody(bodies, read[at * 4 + 1]!)?.mesh;
            if (mesh === undefined || held.has(mesh)) continue;
            ++near;
            const tally: { samples: number; depth: number; at: number } | undefined = tallies.get(mesh);
            if (tally === undefined)
              tallies.set(mesh, { samples: 1, depth, at });
            else {
              ++tally.samples;
              if (depth < tally.depth) Object.assign(tally, { depth, at });
            }
          }
          const rays: number = width * height;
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
                point: place(camera, ((at % width) + 0.5) / width, (Math.floor(at / width) + 0.5) / height, depth),
              }))
              .sort((a, b): number =>
                b.fraction - a.fraction || AutoMovieGeometryText.compareCodeUnits(a.path, b.path)),
          };
        },
      ),
  );
}

/** The world point at a distance along the camera's axis, at a place of the frame from the bottom left. */
function place(
  camera: THREE.Camera,
  x: number,
  y: number,
  depth: number,
): { x: number; y: number; z: number } {
  const inverse: THREE.Matrix4 = camera.projectionMatrix.clone().invert();
  const [from, to]: THREE.Vector3[] = [0.25, 0.75].map(
    (z: number): THREE.Vector3 =>
      new THREE.Vector3(2 * x - 1, 2 * y - 1, z).applyMatrix4(inverse),
  );
  const point: THREE.Vector3 = from!
    .lerp(to!, (-depth - from!.z) / (to!.z - from!.z))
    .applyMatrix4(camera.matrixWorld);
  return { x: point.x, y: point.y, z: point.z };
}
