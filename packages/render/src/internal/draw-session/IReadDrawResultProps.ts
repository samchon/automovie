import type {
  IAutoMovieDrawCall,
  IAutoMovieDrawnFilmCameras,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionLegendEntry,
  IAutoMovieInspectionPick,
  IAutoMovieInspectionTrail,
  IAutoMovieTrackedPoint,
} from "@automovie/interface";
import type * as THREE from "three";

import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";
import type { IAutoMovieRenderInspectionHandle } from "../../scene/inspection/IAutoMovieRenderInspectionHandle";
import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import type { IDrawDownsampler } from "./IDrawDownsampler";
import type { IInstanceInspection } from "./IInstanceInspection";

/** What reading a drawn picture needs. */
export interface IReadDrawResultProps extends IInstanceInspection {
  /**
   * The page's renderer, whose canvas holds the picture.
   */
  renderer: THREE.WebGLRenderer;

  /**
   * The draw call.
   */
  call: IAutoMovieDrawCall;

  /**
   * Drawn raster width, the call's times `factor`.
   */
  width: number;

  /**
   * Drawn raster height, the call's times `factor`.
   */
  height: number;

  /**
   * Supersampling side the picture is averaged down by.
   */
  factor: number;

  /**
   * The inspection the picture was drawn under.
   */
  handle: IAutoMovieRenderInspectionHandle;

  /**
   * The witness legend of the picture.
   */
  diagnosticLegend: readonly IAutoMovieInspectionLegendEntry[];

  /**
   * The drawn scene.
   */
  scene: THREE.Scene;

  /**
   * The view resolved at the drawn second.
   */
  resolved: AutoMovieRenderInspectionCamera.IResolveViewResult;

  /**
   * The pass of the picture.
   */
  pass: IAutoMovieRenderPass;

  /**
   * The diagnostics observed at the placement, if any.
   */
  diagnostics: IAutoMovieInspectionDiagnostics | undefined;

  /**
   * What lies under the request's picked points, if it picks any.
   */
  picks: readonly IAutoMovieInspectionPick[] | undefined;

  /**
   * Where the call's tracked surface points are, if it tracks any.
   */
  tracked: readonly IAutoMovieTrackedPoint[] | undefined;


  /**
   * The source-backed trails sampled for this placed picture, if any.
   */
  motionTrails: readonly IAutoMovieInspectionTrail[] | undefined;

  /** How far each speaking actor stands in its open sound, in a delivery. */
  voices: readonly (number | null)[] | undefined;

  /**
   * The cameras of a delivered beauty picture, if this is one.
   */
  filmCameras: IAutoMovieDrawnFilmCameras | undefined;

  /**
   * Optional reusable `gl.readPixels` scratch buffer (`width * height * 4`).
   */
  readBuffer?: Uint8Array;

  /**
   * Optional reusable half-float `gl.readPixels` scratch buffer for synchronous
   * deep fallback (`width * height * 4`).
   */
  deepReadBuffer?: Uint16Array;

  /**
   * Optional reusable downsampled RGBA scratch buffer (`call.width * call.height * 4`).
   */
  packedBuffer?: Uint8Array;

  /**
   * Optional lazy WebGL2 GPU area-filter downsampler.
   */
  downsampler?: IDrawDownsampler;

  /**
   * When set, return top-down 16-bit RGBA (`rgba64le`, 8 bytes per pixel) in
   * the stated transfer encoding.
   */
  deep?: "srgb" | "pq" | "hlg";

  /**
   * True when the currently bound render target holds RGBA16F half-floats
   * ready to read back with `HALF_FLOAT`.
   */
  halfFloatBound?: boolean;
}
