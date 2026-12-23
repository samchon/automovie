import type {
  IAutoMovieInspectionPass,
  IAutoMovieWholeBodyLandmarkState,
} from "@automovie/interface";
import type * as THREE from "three";

import type { AutoMovieRenderInspection } from "../inspection/AutoMovieRenderInspection";
import type { IAutoMovieRenderModeHandle } from "./IAutoMovieRenderModeHandle";

/**
 * One way to draw a scene's surfaces: its description and what draws it.
 *
 * A subject adds one for its own scene through its draw scene's `passes`, such
 * as a picture of each part's speed or temperature. The request grammar, the
 * inspector, a capture and the inspection read it like a built-in pass.
 *
 * ```ts
 * const speed: IAutoMovieRenderPass = {
 *   id: "speed",
 *   label: "Speed",
 *   description: "Speed of each part, black at rest and white at the limit.",
 *   parameters: [
 *     { type: "number", id: "limit", label: "White at", unit: "m/s", minimum: 0, default: 10 },
 *   ],
 *   apply: (scene, values) =>
 *     AutoMovieRenderSceneRenderMode.replaceMaterials({
 *       scene,
 *       mode: "speed",
 *       make: () => speedMaterial(Number(values.limit)),
 *     }),
 * };
 * ```
 */
export interface IAutoMovieRenderPass
  extends Omit<IAutoMovieInspectionPass, "colors"> {
  /**
   * Bring the scene to the state this pass draws, with a value for every
   * parameter, and return what puts it back.
   */
  readonly apply: (
    scene: THREE.Scene,
    values: IAutoMovieInspectionPass.IValues,
  ) => IAutoMovieRenderModeHandle;

  /**
   * Refuse values that no picture can be drawn with by throwing why. Each value
   * is already of its parameter's type and range.
   */
  readonly admit?: (values: IAutoMovieInspectionPass.IValues) => void;

  /**
   * Open what draws the applied scene, for a pass that needs work of its own on
   * the GPU. Without it the applied scene is rendered as it stands.
   */
  readonly open?: () => IAutoMovieRenderPass.IDrawer;

  /**
   * Make the material of an object to which the request assigns a colour, given
   * as sRGB hex. Without it the pass refuses such an assignment, because its
   * own colours encode something.
   */
  readonly recolor?: (color: number) => THREE.Material;

  /**
   * The fixed colours this pass gives surfaces. No kind of mark takes one of
   * them, and those with a `legend` stand in the picture's legend.
   */
  readonly surfaces?: readonly IAutoMovieRenderPass.ISurfaceColor[];
}

/** What a pass draws with. */
export namespace IAutoMovieRenderPass {
  /** A colour a pass gives surfaces. */
  export interface ISurfaceColor {
    /** What the colour stands for, as a refusal of a second use names it. */
    readonly use: string;

    /** The colour, as sRGB hex. */
    readonly color: number;

    /** Text of its legend entry; no entry when absent. */
    readonly legend?: string;
  }

  /** A drawing path with its own GPU resources. */
  export interface IDrawer {
    /** Draw one frame of the applied scene. */
    draw(props: IDrawProps): void;

    /** Release the GPU resources. */
    dispose(): void;
  }

  /** One frame of an applied scene, at the output raster. */
  export interface IDrawProps {
    /** The renderer, able to draw into render targets. */
    readonly renderer: THREE.WebGLRenderer;

    /** The scene the pass was applied to. */
    readonly scene: THREE.Scene;

    /** The camera drawing the frame. */
    readonly camera: THREE.Camera;

    /** A value for every parameter. */
    readonly values: IAutoMovieInspectionPass.IValues;

    /** The output raster width in pixels. */
    readonly width: number;

    /** The output raster height in pixels. */
    readonly height: number;

    /** Keypoints bound to skins, placed before the pass changed the scene. */
    readonly landmarks?: readonly AutoMovieRenderInspection.IPlacedLandmark[];

    /** Receives what was drawn of each of `landmarks`, in their order. */
    readonly onLandmarks?: (
      states: readonly IAutoMovieWholeBodyLandmarkState[],
    ) => void;
  }
}
