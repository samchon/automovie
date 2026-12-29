import type {
  IAutoMovieModel,
  IAutoMovieRenderCapabilities,
  IAutoMovieSceneDisplay,
  IAutoMovieShot,
  IAutoMovieSurfaceGraphicLayerFootage,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderFilmResponseRenderer } from "../lighting/IAutoMovieRenderFilmResponseRenderer";
import type { IAutoMovieRenderModelObject } from "../mesh/IAutoMovieRenderModelObject";
import type { AutoMovieRenderTextureLoader } from "./AutoMovieRenderTextureLoader";
import type { IAutoMovieRenderSurfaceGraphicsObject } from "./IAutoMovieRenderSurfaceGraphicsObject";

/** Inputs for mounting and playing one shot's surface graphics. */
export interface IAutoMovieRenderPrepareSurfaceGraphicsProps {
  /** The shot: its surface graphic tracks and the font sources its text layers name. */
  shot: Pick<IAutoMovieShot, "id" | "surfaceGraphics" | "fonts">;

  /** The shot's staged scene, which maps each node to its model id. */
  scene: Pick<IAutoMovieSceneDisplay, "nodes">;

  /**
   * The registered models, which hold each surface's affordance frame and
   * extents and the images a model carries.
   */
  models: readonly IAutoMovieModel[];

  /**
   * The mounted model object for a scene node. A fixed graphic attaches to its
   * root. A moving graphic attaches to the corresponding entry in `parts`, so
   * it uses the same rigid part as the staged articulation.
   */
  resolveNode: (node: string) => IAutoMovieRenderModelObject | undefined;

  /**
   * Loader for an image layer's project asset, an id no model carries. The
   * graphics take ownership of each returned texture. Absent, such an image is
   * left out with a finding.
   */
  loadImage?: AutoMovieRenderTextureLoader;

  /**
   * Reader of an `"asset"` font source's bytes by its project asset path.
   * Absent, such a source gives a finding and its text the font of the system.
   */
  readFontAsset?: (path: string) => Promise<Uint8Array>;

  /**
   * What the renderer that draws the graphics can do. A feed or shot screen
   * whose raster is longer than its largest texture edge is drawn with fewer
   * pixels, with a finding. Absent, no raster is checked.
   */
  capabilities?: Pick<IAutoMovieRenderCapabilities, "textureEdge">;

  /**
   * Render another declared shot at `sourceSecond` into `target` for a `"shot"`
   * screen layer. Called only when the screen is visible at `depth === 0` and
   * its mapped `sourceSecond` changes; nested screens inside the shown shot
   * receive `depth >= 1` and draw their graphic background only.
   *
   * Return `false` when the shot cannot be drawn so the screen records a draw
   * fault and shows dark.
   */
  renderShotLayer?: (props: {
    readonly shot: string;
    readonly sourceSecond: number;
    readonly target: THREE.WebGLRenderTarget;
    readonly renderer: IAutoMovieRenderFilmResponseRenderer;
    readonly response?: IAutoMovieRenderSurfaceGraphicsObject.IResponsePass;
    readonly depth: number;
  }) => boolean;

  /**
   * Optional raw-byte loader for moving-footage assets (`"decoded"` stream or
   * `"sequence"` frame paths). Defaults to fetching
   * `/__automovie/footage?asset=<encodeURIComponent(asset)>` on the same-origin
   * draw or inspector server lazily on visible demand, decoding Netpbm P6 bytes
   * in memory via `@automovie/exchange`. Return `null` when an asset is missing.
   */
  readFootageAsset?: (asset: string) => Promise<Uint8Array | null>;

  /**
   * Decode or supply one frame texture for a `"footage"` screen layer lazily on
   * first visible demand for `frameIndex`. The graphics handle takes ownership
   * of each returned texture and disposes it on `dispose()`.
   *
   * Absent, moving-footage layers automatically load bytes via
   * {@link readFootageAsset} (or `/__automovie/footage`) during `ready()` and
   * decode visible frames in memory with `@automovie/exchange`.
   */
  decodeFootageFrame?: (props: {
    readonly source: IAutoMovieSurfaceGraphicLayerFootage["source"];
    readonly frameIndex: number;
    readonly sourceSecond: number;
    readonly fps: number;
  }) => THREE.Texture | null;

  /**
   * Optional total frame counts keyed by decoded footage asset id, used when
   * Film's resolved `screenLayers` are not supplied on `apply(view)`.
   */
  footageFrames?: ReadonlyMap<string, number>;

  /**
   * Optional source durations in seconds keyed by referenced shot id, used when
   * Film's resolved `screenLayers` are not supplied on `apply(view)`.
   */
  shotDurations?: ReadonlyMap<string, number>;
}
