import type { IAutoMovieFilmShading } from "@automovie/interface";
import type * as THREE from "three";

import type { IFilmIndirectStage } from "../../internal/film-compositing/IFilmIndirectStage";
import { createFilmIndirectStage } from "../../internal/film-compositing/createFilmIndirectStage";
import { disposeFilmIndirectStage } from "../../internal/film-compositing/disposeFilmIndirectStage";
import { drawFilmIndirectStage } from "../../internal/film-compositing/drawFilmIndirectStage";
import type { IAutoMovieRenderFilmIndirectRenderer } from "./IAutoMovieRenderFilmIndirectRenderer";

/**
 * The indirect light of a directly rendered film's beauty pass: measures what a
 * film's `shading` asks for at one second and holds it in the uniforms every
 * lit material of the scene reads while the beauty pass draws.
 *
 * `draw` with a shading that has `probes` or `occlusion`:
 *
 * 1. Patches every lit material in the scene once with `applyFilmIndirectPatch`;
 * 2. With `probes`, bakes them with `AutoMovieRenderFilmShading.bakeProbes` unless
 *    the last bake had the same box, spacing, layer and revision, which by the
 *    contract's meaning of `revision` is exactly what a new bake would give,
 *    and stores the bake as a float texture of nine coefficient texels per
 *    probe;
 * 3. With `occlusion`, renders a depth and view-space normal prepass of the scene
 *    through the beauty camera at the beauty raster, background and display
 *    overlays (`toneMapped: false`, which the response stage draws last) off,
 *    using a double-sided normal material (cached vertex-matched variants for
 *    meshes with formation cycles, dual-quaternion skinning, influences beyond four in a vertex, or
 *    CSR sparse morph targets);
 * 4. Runs the horizon search of `AutoMovieRenderFilmOcclusionShaders` and its 4 ×
 *    4 blur into a visibility target;
 * 5. Turns on the patch's terms that were asked for, calls `beauty`, which draws
 *    the beauty pass (the film response stage), and turns them off again.
 *
 * Without shading, or with a shading that asks for nothing, `draw` only calls
 * `beauty`. The renderer's target, clear policy, the scene's background and
 * override material are restored before it returns or throws, and the patch is
 * off outside `beauty`, so structural passes and other draws see the materials
 * as before. Every occlusion target is filled from this draw's scene and camera
 * alone, so no occlusion result is reused from an earlier frame. Targets are
 * made on the first draw that needs them, resized with the raster and released
 * by `dispose`. The stage retains its most recent probe bake.
 *
 * Masked or deformed meshes use cached normal materials. The stage keeps
 * the last two occlusion layer bindings so an outgoing and an incoming
 * layer can alternate. A binding can contain several materials. Each draw
 * refreshes mask textures, cutoffs and opacity. An interrupted preparation
 * discards partially updated bindings. A failure after preparation leaves
 * both bindings available for a retry.
 *
 * A cached material can still refer to borrowed maps, alpha maps and
 * formation cycles after its mesh leaves the scene. Retirement or stage
 * disposal releases these references. The caller owns the source textures
 * and cycles and disposes them after their last use.
 */
export class AutoMovieRenderFilmIndirectStage {
  /** The stage's programs, targets, probe bake and shared uniforms. */
  private readonly stage_: IFilmIndirectStage;

  /**
   * Make the stage's programs; no GPU resource is allocated until a draw needs
   * one.
   */
  public constructor() {
    this.stage_ = createFilmIndirectStage();
  }

  /**
   * The uniforms every patched material shares; their values hold only during
   * `beauty`.
   */
  public get uniforms(): Readonly<Record<string, THREE.IUniform>> {
    return this.stage_.uniforms;
  }

  /** Measure the shading of one second, then draw the beauty pass with it. */
  public draw(
    props: AutoMovieRenderFilmIndirectStage.IDrawProps,
    beauty: () => void,
  ): void {
    drawFilmIndirectStage(this.stage_, props, beauty);
  }

  /** Release targets, probe bake, cached normal materials, programs and quad. */
  public dispose(): void {
    disposeFilmIndirectStage(this.stage_);
  }
}
export namespace AutoMovieRenderFilmIndirectStage {
  /** Inputs for measuring one second's shading and drawing its beauty pass. */
  export interface IDrawProps {
    /** The renderer; its current target receives the beauty pass. */
    renderer: IAutoMovieRenderFilmIndirectRenderer;
    /** The scene drawn. */
    scene: THREE.Scene;
    /** The beauty camera. */
    camera: THREE.Camera;
    /** The film's shading at the second; absent draws plainly. */
    shading: IAutoMovieFilmShading | undefined;
    /** Whether the film supplies optics at the second. */
    optics: boolean;
    /** The drawn second, which a refusal names. */
    seconds: number;
    /**
     * Beauty raster width in pixels.
     *
     * @minimum 1
     * @multipleOf 1
     */
    width: number;
    /**
     * Beauty raster height in pixels.
     *
     * @minimum 1
     * @multipleOf 1
     */
    height: number;
    /**
     * Start each layer at sample zero, including a single-sample layer.
     * Later samples reuse the layer binding when the set of normal
     * variants is unchanged. A membership change advances retirement
     * even within a layer. Each sample still measures its own occlusion.
     *
     * @minimum 0
     * @multipleOf 1
     */
    sample: number;
    /**
     * Samples that the picture is the mean of. They share the directions of its
     * occlusion. Absent, the picture has one.
     *
     * @minimum 1
     * @multipleOf 1
     */
    samples?: number;
    /**
     * Raster pixels per side of an output pixel. Occlusion is searched once for
     * each output pixel. Absent, the raster is the output.
     *
     * @minimum 1
     * @multipleOf 1
     */
    supersample?: number;
  }
}
