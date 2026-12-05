import * as THREE from "three";
import { captureFramebufferRestore } from "../raster-processing/captureFramebufferRestore";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import { countCameraOcclusionPixels } from "./countCameraOcclusionPixels";
import type { ICameraOcclusionPixelMeasurement } from "./ICameraOcclusionPixelMeasurement";
import type { ICameraOcclusionRegion } from "./ICameraOcclusionRegion";
import type { ICameraOcclusionDrawable } from "./ICameraOcclusionDrawable";
import { withCameraOcclusionScratch } from "./withCameraOcclusionScratch";

/**
 * Paint the admitted binary variant of the scene in a depth-matched scratch
 * framebuffer the size of the subject's region, viewed through the full
 * delivery viewport, and count the subject's delivered pixels.
 *
 * The first pass draws the subject white alone; the second draws every
 * drawable, the subject white and the rest black, so a subject pixel stays
 * white only where nothing nearer covers it.
 * Parameter props: The admitted scene, drawables, region and pass count.
 * Returns: The measured isolated and visible pixel counts, or the reason the
 * scratch framebuffer could not reproduce the delivered raster.
 */
export function renderCameraOcclusionMasks(
  props: IProps,
  scratch?: IPictureScratch,
): ICameraOcclusionPixelMeasurement {
  return scratch?.renderer === props.renderer
    ? renderMasks(props, scratch)
    : withCameraOcclusionScratch(
        props.renderer,
        (owned: IPictureScratch): ICameraOcclusionPixelMeasurement =>
          renderMasks(props, owned),
      );
}

type IPictureScratch = Parameters<
  Parameters<typeof withCameraOcclusionScratch>[1]
>[0];

function renderMasks(
  props: IProps,
  scratch: IPictureScratch,
): ICameraOcclusionPixelMeasurement {
  const {
    renderer,
    scene,
    camera,
    sampleWidth,
    sampleHeight,
    region,
    factor,
    depthBits,
    drawables,
    passes,
  } = props;
  const context: WebGLRenderingContext | WebGL2RenderingContext =
    renderer.getContext();
  const restoreFramebuffer: () => void = captureFramebufferRestore(renderer);
  const background: THREE.Scene["background"] = scene.background;
  const {
    target: renderTarget,
    white,
    black,
  }: ReturnType<IPictureScratch["masks"]> = scratch.masks(
    region.width,
    region.height,
  );

  // The delivered raster's viewport, shifted so the region's corner is the origin.
  renderTarget.viewport.set(-region.x, -region.y, sampleWidth, sampleHeight);
  const restore: (() => void)[] = [
    (): void => {
      for (const drawable of drawables) {
        drawable.mesh.layers.mask = drawable.layers;
        drawable.mesh.material = drawable.material;
      }
    },
    (): void => {
      scene.background = background;
    },
    restoreFramebuffer,
  ];
  let result: ICameraOcclusionPixelMeasurement;
  try {
    result = draw();
  } catch (error: unknown) {
    return restoreRenderModeState(restore, { error });
  }
  restoreRenderModeState(restore);
  if (!result.success) scratch.discardTarget();
  return result;

  /**
   * Reads one indistinguishable-depth output raster without changing the
   * camera.
   */
  function draw(): ICameraOcclusionPixelMeasurement {
    renderer.setRenderTarget(renderTarget);
    if (
      context.checkFramebufferStatus(context.FRAMEBUFFER) !==
        context.FRAMEBUFFER_COMPLETE ||
      context.getParameter(context.DEPTH_BITS) !== depthBits
    )
      return {
        success: false,
        reason: "delivery scratch depth precision mismatch",
      };
    const bytes: Uint8Array = scratch.readback(region.width, region.height);
    function read(
      pack: boolean,
      isolated?: Uint8Array,
    ): ReturnType<typeof countCameraOcclusionPixels> {
      bytes.fill(127);
      renderer.render(scene, camera);
      renderer.readRenderTargetPixels(
        renderTarget,
        0,
        0,
        region.width,
        region.height,
        bytes,
      );
      return countCameraOcclusionPixels({
        bytes,
        sampleWidth: region.width,
        sampleHeight: region.height,
        factor,
        pack,
        isolated,
      });
    }
    scene.background = new THREE.Color(0x000000);
    for (const drawable of drawables) {
      drawable.mesh.material = drawable.required ? white : black;
      if (!drawable.required) drawable.mesh.layers.mask = 0;
    }
    const isolated: ReturnType<typeof countCameraOcclusionPixels> = read(
      passes === 2,
    );
    if (isolated === undefined)
      return {
        success: false,
        reason: "invalid isolated delivery pixels",
      };
    if (passes === 1 || isolated.count === 0)
      return {
        success: true,
        passes: 1,
        pixels: { isolated: isolated.count, visible: isolated.count },
      };
    for (const drawable of drawables)
      drawable.mesh.layers.mask = drawable.layers;
    const composite: ReturnType<typeof countCameraOcclusionPixels> = read(
      false,
      isolated.occupancy,
    );
    if (composite === undefined)
      return {
        success: false,
        reason: "composite pixels fall outside the isolated subject",
      };
    return {
      success: true,
      passes,
      pixels: { isolated: isolated.count, visible: composite.count },
    };
  }
}

/**
 * The admitted scene, its drawables and the subject's raster region.
 */
interface IProps {
  /**
   * Native Draw renderer, with the default framebuffer selected.
   */
  renderer: THREE.WebGLRenderer;

  /**
   * Original scene before inspection.
   */
  scene: THREE.Scene;

  /**
   * Original delivery camera with the delivery aspect and crop realized.
   */
  camera: THREE.PerspectiveCamera;

  /**
   * Delivered raster width in native samples.
   */
  sampleWidth: number;

  /**
   * Delivered raster height in native samples.
   */
  sampleHeight: number;

  /**
   * Native sample rectangle the subject can reach.
   */
  region: ICameraOcclusionRegion;

  /**
   * Native Draw samples along a side of each delivered pixel.
   */
  factor: 1 | 2;

  /**
   * Depth bits of the delivered canvas, which the scratch target must match.
   */
  depthBits: number;

  /**
   * Every admitted drawable of the delivery scene.
   */
  drawables: readonly ICameraOcclusionDrawable[];

  /**
   * One isolated pass, or a second composite pass when a blocker may cover the
   * subject.
   */
  passes: 1 | 2;
}
