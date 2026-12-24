import type {
  IAutoMovieInspectionRequest,
  IAutoMovieMark,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderPass } from "../viewer/IAutoMovieRenderPass";
import type { IAutoMovieRenderSectionRenderer } from "./IAutoMovieRenderSectionRenderer";

/**
 * The built scene, request, and inputs supplied by the subject and renderer for
 * the inspection.
 */
export interface IAutoMovieRenderApplyInspectionProps {
  /**
   * The scene to inspect. It is changed in place and put back by the handle's
   * `restore`.
   */
  scene: THREE.Scene;

  /** What to show, as `parseInspectionRequest` returns it. */
  request: IAutoMovieInspectionRequest;

  /**
   * Mark geometry and styles supplied by the scene's owners for its current
   * state. Absent when the frame supplies none.
   */
  marks?: readonly IAutoMovieMark[];

  /**
   * Kind names the subject declares for its lifetime. Admission also includes
   * supplied and measured kinds. Current marks provide geometry and styles.
   */
  markKinds?: readonly string[];

  /**
   * Reference images the subject supplies by name, such as a storyboard, plan
   * or photo, which a request's `underlay` lays on the floor. The inspection
   * borrows them and never disposes them. Absent supplies none.
   */
  references?: Readonly<Record<string, THREE.Texture>>;

  /**
   * Passes the subject adds to the built-in ones, which the request's `shade`
   * can name. Absent adds none.
   */
  passes?: readonly IAutoMovieRenderPass[];

  /**
   * The WebGL renderer drawing the scene, whose local clipping a section needs
   * switched on. Absent, a section sets the planes on the materials and a
   * renderer must have local clipping on to honour them.
   */
  renderer?: IAutoMovieRenderSectionRenderer;
}
