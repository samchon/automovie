import type {
  IAutoMoviePlacedPixelsError,
  IAutoMovieResult,
  IAutoMovieSemanticMaskBinding,
  IAutoMovieSemanticMaskEntry,
} from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";
import { readRenderInspectionEntityPath } from "../inspection-identity/readRenderInspectionEntityPath";
import { findOutlineBody } from "../render-modes/findOutlineBody";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import { maskRoots } from "../semantic-mask/maskRoots";
import { nearestSemanticMaskRoot } from "../semantic-mask/nearestSemanticMaskRoot";
import { readSceneSemanticMask } from "../semantic-mask/readSceneSemanticMask";
import { isMesh } from "../three-kinds/isMesh";
import type { IBodyPictures } from "./IBodyPictures";
import type { ICameraOcclusionLease } from "./ICameraOcclusionLease";
import type { ICameraOcclusionRegion } from "./ICameraOcclusionRegion";
import type { ICameraOcclusionScratch } from "./ICameraOcclusionScratch";
import type { IMeasureCameraOcclusionPixelsProps } from "./IMeasureCameraOcclusionPixelsProps";
import { OCCLUSION_SAMPLES } from "./OCCLUSION_SAMPLES";
import { countSubjectPixels } from "./countSubjectPixels";
import { readSubjectRange } from "./readSubjectRange";
import { refuseCameraMeasurement } from "./refuseCameraMeasurement";
import { subjectRegion } from "./subjectRegion";
import { withBodyPictures } from "./withBodyPictures";
import { withCameraOcclusionScratch } from "./withCameraOcclusionScratch";

/**
 * Measure how much of a subject the delivery camera sees, from two drawn
 * pictures: the subject alone, and the whole scene.
 *
 * Both hold the number of the body at each sample, so any surface is counted as
 * it is drawn, whatever its material, and what hides the subject is known by
 * name. A surface that is seen through hides its share. A subject that has few
 * samples at the delivery's raster is drawn again with finer ones, through the
 * same camera.
 *
 * Only the window the subject can reach is drawn. The subject is what stands
 * beneath `target`, without what the scene's semantic mask gives to others.
 *
 * @returns The counted samples and the bodies that hide the subject, or why this
 *   renderer cannot draw such a picture.
 */
export function measureCameraOcclusionPixels(
  props: IMeasureCameraOcclusionPixelsProps,
  lease?: ICameraOcclusionLease,
): Measured {
  const { renderer, scene, camera, target, width, height, factor } = props;
  const context: WebGLRenderingContext | WebGL2RenderingContext = renderer.getContext();
  function refuse(reason: string): Measured {
    return refuseCameraMeasurement(
      "placed-pixels",
      "unmeasured",
      "$input",
      { width, height, target: target.name },
      reason,
      "Audit a raster of at least one pixel on a WebGL2 renderer that draws float pictures.",
    );
  }
  if (width < 1 || height < 1 || factor < 1)
    return refuse("The delivery raster has no pixels.");
  if (
    context.isContextLost() ||
    context.getExtension("EXT_color_buffer_float") === null
  )
    return refuse("This renderer cannot draw a float picture.");

  updateWorldPlacement(camera);
  scene.updateMatrixWorld();
  const subject: ReadonlySet<THREE.Mesh> = listSubject(scene, camera, target);
  if (subject.size === 0)
    return refuse("The subject draws no surface for this camera.");

  const viewport: ArrayLike<number> = context.getParameter(
    context.MAX_VIEWPORT_DIMS,
  );
  const range: ReturnType<typeof readSubjectRange> = readSubjectRange(
    subject,
    camera,
  );
  /** The subject's window at so many samples along a side of a delivered pixel. */
  function look(scale: number): IBodyPictures.IWindow | undefined {
    const rasterWidth: number = width * scale;
    const rasterHeight: number = height * scale;
    const region: ICameraOcclusionRegion | undefined = subjectRegion(
      range,
      rasterWidth,
      rasterHeight,
      1,
    );
    return region === undefined
      ? undefined
      : { ...region, rasterWidth, rasterHeight };
  }
  function fits(window: IBodyPictures.IWindow | undefined): boolean {
    return window !== undefined &&
      window.rasterWidth <= viewport[0]! && window.rasterHeight <= viewport[1]! &&
      Math.max(window.width, window.height) <= renderer.capabilities.maxTextureSize &&
      window.width * window.height <= OCCLUSION_SAMPLES.most;
  }

  let scale: number = factor;
  while (scale > 1 && !fits(look(scale))) --scale;
  let window: IBodyPictures.IWindow | undefined = look(scale);
  if (window === undefined)
    return { success: true, value: { passes: 0, pixels: { isolated: 0, visible: 0 }, hiders: [] } };
  if (!fits(window))
    return refuse("The delivery raster is larger than this renderer draws.");

  function audit(scratch: ICameraOcclusionScratch): Measured {
    return withBodyPictures(
      { renderer, scene, camera, solid: subject },
      ({ bodies, draw }: IBodyPictures): Measured => {
        let passes: number = 1;
        let alone: Float32Array = draw(scratch.isolated, window!, subject);
        const found: number = countSubjectPixels(alone, alone, (): boolean => true).isolated;
        if (found === 0)
          return { success: true, value: { passes, pixels: { isolated: 0, visible: 0 }, hiders: [] } };
        let finer: number = Math.ceil(scale * Math.sqrt(OCCLUSION_SAMPLES.least / found));
        while (finer > scale && !fits(look(finer))) --finer;
        if (finer > scale) {
          window = look(finer)!;
          alone = draw(scratch.isolated, window, subject);
          ++passes;
        }
        const counted: ReturnType<typeof countSubjectPixels> = countSubjectPixels(
          alone,
          draw(scratch.whole, window!),
          (body: number): boolean => {
            const mesh: THREE.Mesh | undefined = findOutlineBody(bodies, body)?.mesh;
            return mesh !== undefined && subject.has(mesh);
          },
        );
        const hiders: Map<string, number> = new Map();
        for (const [body, samples] of counted.hiders) {
          const mesh: THREE.Mesh | undefined = findOutlineBody(bodies, body)?.mesh;
          if (mesh === undefined) continue;
          const path: string = readRenderInspectionEntityPath({ root: scene, object: mesh });
          hiders.set(path, (hiders.get(path) ?? 0) + samples);
        }
        return {
          success: true,
          value: {
            passes: passes + 1,
            pixels: { isolated: counted.isolated, visible: counted.visible },
            hiders: [...hiders]
              .map((
                [path, pixels],
              ): AutoMovieRenderInspectionCamera.IHidingBody => ({ path, pixels }))
              .sort((a, b): number => b.pixels - a.pixels),
          },
        };
      },
    );
  }
  return lease !== undefined && lease.renderer === renderer
    ? audit(lease.scratch)
    : withCameraOcclusionScratch(audit);
}

type Measured = IAutoMovieResult<
  AutoMovieRenderInspectionCamera.IMeasuredPlacedPixels,
  IAutoMoviePlacedPixelsError,
  null
>;

/** The visible meshes of the subject on the camera's layers. */
function listSubject(
  scene: THREE.Scene,
  camera: THREE.Camera,
  target: THREE.Object3D,
): ReadonlySet<THREE.Mesh> {
  const binding: IAutoMovieSemanticMaskBinding | null = readSceneSemanticMask(
    scene,
  );
  const roots: Map<THREE.Object3D, IAutoMovieSemanticMaskEntry> | undefined =
    binding === null ? undefined : maskRoots({ scene, mask: binding.mask });
  const own: string | undefined = roots?.get(target)?.id;
  const meshes: Set<THREE.Mesh> = new Set();
  // What is above the target may be hidden, which hides the target too.
  scene.traverseVisible((object: THREE.Object3D): void => {
    if (
      !isMesh(object) || !object.layers.test(camera.layers) || !stands(object)
    )
      return;
    if (
      own !== undefined && nearestSemanticMaskRoot(object, roots!)?.id !== own
    )
      return;
    meshes.add(object);
  });
  return meshes;

  function stands(object: THREE.Object3D): boolean {
    for (
      let above: THREE.Object3D | null = object;
      above !== null;
      above = above.parent
    )
      if (above === target) return true;
    return false;
  }
}
