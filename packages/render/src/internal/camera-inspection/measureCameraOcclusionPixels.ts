import type {
  IAutoMoviePlacedPixelsError,
  IAutoMovieResult,
  IAutoMovieSemanticMaskBinding,
  IAutoMovieSemanticMaskEntry,
} from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";
import { readRenderInspectionEntityPath } from "../inspection-identity/readRenderInspectionEntityPath";
import type { IOutlineBody } from "../render-modes/IOutlineBody";
import { findOutlineBody } from "../render-modes/findOutlineBody";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import { maskRoots } from "../semantic-mask/maskRoots";
import { nearestSemanticMaskRoot } from "../semantic-mask/nearestSemanticMaskRoot";
import { readSceneSemanticMask } from "../semantic-mask/readSceneSemanticMask";
import { isMesh } from "../three-kinds/isMesh";
import type { IBodyPictures } from "./IBodyPictures";
import type { ICameraOcclusionFrame } from "./ICameraOcclusionFrame";
import type { ICameraOcclusionLease } from "./ICameraOcclusionLease";
import type { ICameraOcclusionRegion } from "./ICameraOcclusionRegion";
import type { ICameraOcclusionScratch } from "./ICameraOcclusionScratch";
import type { IMeasureCameraOcclusionPixelsProps } from "./IMeasureCameraOcclusionPixelsProps";
import { OCCLUSION_SAMPLES } from "./OCCLUSION_SAMPLES";
import { countIsolatedSubjectPixels } from "./countIsolatedSubjectPixels";
import { countSubjectPixels } from "./countSubjectPixels";
import { readSubjectRange } from "./readSubjectRange";
import { refuseCameraMeasurement } from "./refuseCameraMeasurement";
import { subjectRegion } from "./subjectRegion";
import { withBodyPictures } from "./withBodyPictures";
import { withCameraOcclusionScratch } from "./withCameraOcclusionScratch";

const EMPTY_SOLID: ReadonlySet<THREE.Object3D> = new Set();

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
  shared?: ICameraOcclusionFrame,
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

  if (shared?.worldCurrent !== true) {
    updateWorldPlacement(camera);
    scene.updateMatrixWorld();
  }
  const subject: ReadonlySet<THREE.Mesh> =
    shared?.subject ?? listSubject(scene, camera, target, shared?.roots);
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

  function measureWith(
    scratch: ICameraOcclusionScratch,
    pictures: IBodyPictures,
  ): Measured {
    const { bodies, draw } = pictures;
    pictures.setSolid?.(subject);
    let passes: number = 1;
    let alone: Float32Array = draw(
      scratch.isolated,
      window!,
      subject,
      scratch.pixels?.("isolated", 4 * window!.width * window!.height),
    );
    const integerScale: boolean = Number.isInteger(scale) && scale >= 1;
    const canRefine: boolean = integerScale ? fits(look(scale + 1)) : true;
    const found: number = countIsolatedSubjectPixels(
      alone,
      !integerScale
        ? Infinity
        : canRefine
          ? OCCLUSION_SAMPLES.least
          : 1,
    );
    if (found === 0)
      return { success: true, value: { passes, pixels: { isolated: 0, visible: 0 }, hiders: [] } };
    if (!integerScale || (canRefine && found < OCCLUSION_SAMPLES.least)) {
      let finer: number = Math.ceil(
        scale * Math.sqrt(OCCLUSION_SAMPLES.least / found),
      );
      while (finer > scale && !fits(look(finer))) --finer;
      if (finer > scale) {
        window = look(finer)!;
        alone = draw(
          scratch.isolated,
          window,
          subject,
          scratch.pixels?.("isolated", 4 * window.width * window.height),
        );
        ++passes;
      }
    }
    const isOwn: (body: number) => boolean = buildSubjectBodyPredicate(
      bodies,
      subject,
    );
    let counted: ReturnType<typeof countSubjectPixels>;
    const cacheKey: string = `${window!.rasterWidth}x${window!.rasterHeight}`;
    // Only share a shifted whole-scene union window when the scene has zero
    // translucent meshes, so `gl_FragCoord.xy` stipple noise never shifts.
    const cachedWhole =
      shared?.wholeCache !== undefined && pictures.hasTranslucent === false
        ? shared.wholeCache.get(cacheKey)
        : undefined;
    if (
      cachedWhole !== undefined &&
      window!.x >= cachedWhole.window.x &&
      window!.y >= cachedWhole.window.y &&
      window!.x + window!.width <= cachedWhole.window.x + cachedWhole.window.width &&
      window!.y + window!.height <= cachedWhole.window.y + cachedWhole.window.height
    ) {
      if (cachedWhole.pixels === null) {
        pictures.setSolid?.(EMPTY_SOLID);
        const buf: Float32Array = new Float32Array(
          4 * cachedWhole.window.width * cachedWhole.window.height,
        );
        cachedWhole.pixels =
          draw(scratch.whole, cachedWhole.window, undefined, buf);
      }
      counted = countSubjectPixels(alone, cachedWhole.pixels, isOwn, {
        offsetX: window!.x - cachedWhole.window.x,
        offsetY: window!.y - cachedWhole.window.y,
        width: window!.width,
        height: window!.height,
        wholeStride: cachedWhole.window.width,
      });
    } else {
      pictures.setSolid?.(subject);
      const whole: Float32Array = draw(
        scratch.whole,
        window!,
        undefined,
        scratch.pixels?.("whole", 4 * window!.width * window!.height),
      );
      counted = countSubjectPixels(alone, whole, isOwn);
    }
    const hiders: Map<string, number> = new Map();
    for (const [body, samples] of counted.hiders) {
      const mesh: THREE.Mesh | undefined = findOutlineBody(bodies, body)?.mesh;
      if (mesh === undefined) continue;
      const path: string = readRenderInspectionEntityPath({
        root: scene,
        object: mesh,
      });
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
  }

  if (shared !== undefined) return measureWith(shared.scratch, shared.pictures);

  function audit(scratch: ICameraOcclusionScratch): Measured {
    return withBodyPictures(
      { renderer, scene, camera, solid: subject },
      (pictures: IBodyPictures): Measured => measureWith(scratch, pictures),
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

/** Maximum body ID backed by a direct Uint8Array lookup table. */
const LUT_LIMIT: number = 65_536;

/**
 * Build an O(1) subject body-ID membership predicate from sorted outline bodies,
 * replacing per-pixel binary search and `Set.has`.
 */
function buildSubjectBodyPredicate(
  bodies: readonly IOutlineBody[],
  subject: ReadonlySet<THREE.Mesh>,
): (body: number) => boolean {
  if (bodies.length === 0) return (): boolean => false;
  const maxFirst: number = bodies[bodies.length - 1]!.first;
  const lastOwn: boolean = subject.has(bodies[bodies.length - 1]!.mesh);
  if (maxFirst <= LUT_LIMIT) {
    const lut: Uint8Array = new Uint8Array(maxFirst + 1);
    for (let i: number = 0; i < bodies.length; ++i) {
      if (!subject.has(bodies[i]!.mesh)) continue;
      const start: number = Math.max(0, bodies[i]!.first);
      const end: number =
        i + 1 < bodies.length
          ? Math.min(maxFirst + 1, bodies[i + 1]!.first)
          : maxFirst + 1;
      for (let id: number = start; id < end; ++id) lut[id] = 1;
    }
    return (body: number): boolean =>
      body >= maxFirst ? lastOwn : body >= 0 && lut[body | 0] === 1;
  }
  // Sparse merged half-open intervals for very large instanced body ranges.
  const starts: number[] = [];
  const ends: number[] = [];
  for (let i: number = 0; i < bodies.length; ++i) {
    if (!subject.has(bodies[i]!.mesh)) continue;
    const start: number = bodies[i]!.first;
    const end: number = i + 1 < bodies.length ? bodies[i + 1]!.first : Infinity;
    if (ends.length > 0 && ends[ends.length - 1] === start)
      ends[ends.length - 1] = end;
    else {
      starts.push(start);
      ends.push(end);
    }
  }
  if (starts.length === 0) return (): boolean => false;
  if (starts.length === 1) {
    const s0: number = starts[0]!;
    const e0: number = ends[0]!;
    return (body: number): boolean => body >= s0 && body < e0;
  }
  return (body: number): boolean => {
    let lo: number = 0;
    let hi: number = starts.length;
    while (lo < hi) {
      const mid: number = (lo + hi) >>> 1;
      if (starts[mid]! <= body) lo = mid + 1;
      else hi = mid;
    }
    return lo > 0 && body < ends[lo - 1]!;
  };
}

/** The visible meshes of the subject on the camera's layers. */
function listSubject(
  scene: THREE.Scene,
  camera: THREE.Camera,
  target: THREE.Object3D,
  precomputedRoots?: ReadonlyMap<THREE.Object3D, IAutoMovieSemanticMaskEntry> | null,
): ReadonlySet<THREE.Mesh> {
  let roots: ReadonlyMap<THREE.Object3D, IAutoMovieSemanticMaskEntry> | undefined;
  if (precomputedRoots !== undefined) {
    roots = precomputedRoots ?? undefined;
  } else {
    const binding: IAutoMovieSemanticMaskBinding | null = readSceneSemanticMask(
      scene,
    );
    roots =
      binding === null ? undefined : maskRoots({ scene, mask: binding.mask });
  }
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
