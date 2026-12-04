import { AutoMovieEngineFilmResponse } from "@automovie/engine";
import type {
  IAutoMovieFilmBeautyComposition,
  IAutoMovieFilmBeautyLayer,
  IAutoMovieFilmOptics,
} from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderFilmAlpha } from "./AutoMovieRenderFilmAlpha";
import { AutoMovieRenderFilmResponseShaders } from "./AutoMovieRenderFilmResponseShaders";
import type { IAutoMovieRenderFilmGlareKernel } from "./IAutoMovieRenderFilmGlareKernel";
import type { IAutoMovieRenderFilmResponseRenderer } from "./IAutoMovieRenderFilmResponseRenderer";
import { AutoMovieFilmSampleSum } from "../internal/film-compositing/AutoMovieFilmSampleSum";
import { allocateFilmTargets } from "../internal/film-compositing/allocateFilmTargets";
import type { IFilmKernelTargets } from "../internal/film-compositing/IFilmKernelTargets";
import type { IFilmTargets } from "../internal/film-compositing/IFilmTargets";
import { collectFilmOverlays } from "../internal/film-compositing/collectFilmOverlays";
import { filmCurveIndex } from "../internal/film-compositing/filmCurveIndex";
import { freeFilmOverlayLayer } from "../internal/film-compositing/freeFilmOverlayLayer";
import { planFilmGlareImplementation } from "../internal/film-compositing/planFilmGlareImplementation";
import { resolveFilmBeautyCompositionImplementation } from "../internal/film-compositing/resolveFilmBeautyCompositionImplementation";
import { AutoMovieFilmMediumPass } from "../internal/volumetric-lighting/AutoMovieFilmMediumPass";
import { readSceneMedium } from "../internal/volumetric-lighting/readSceneMedium";

/**
 * The beauty stage of a directly rendered film: draw a scene's linear light
 * into a half-float target and give it a camera's response in one final pass.
 *
 * `draw` with optics:
 *
 * 1. Renders the scene into a linear half-float target at the drawn raster with
 *    the renderer's own curve at none and its exposure at one, whatever the
 *    host set, so `IAutoMovieFilmOptics` alone decides the response; the
 *    scene's background, fog, image lighting and shadows draw as they would to
 *    the canvas;
 * 2. With a glare strength above zero, box-filters a pyramid of the frame as deep
 *    as the widest kernel needs and blurs each kernel at the level
 *    `AutoMovieRenderFilmResponseStage.planGlare` gives it, rows then columns;
 * 3. Draws one full-frame quad into the target the host had set (the canvas for
 *    the draw host and the inspector) that applies the glare,
 *    `filmResponseMatrix`, the tone curve, the sRGB encoding and the grade, and
 *    writes the linear frame's depth;
 * 4. Draws the display overlays last over that picture, with the scene's depth
 *    occluding them: every drawn object whose materials all set `toneMapped:
 *    false`, the convention by which inspection colours, marks and witness
 *    boxes state display colours rather than scene light. They are left out of
 *    step 1, so under optics they cast no shadow.
 *
 * A sampled film's second replaces step 1 with `accumulate`, once per sub-frame
 * sample, and then `draw` with `accumulated: true`. A scene carrying a medium
 * (`applySceneMedium`) is marched by `AutoMovieFilmMediumPass` right after each
 * linear render; without optics such a scene is refused, since only the linear
 * target can carry it.
 *
 * With `alpha`, for a picture over a transparent clear, the linear target's
 * alpha is the scene's coverage and its colour is associated with it. Every
 * step carries it as `AutoMovieRenderFilmResponseShaders` states: the samples'
 * average, the glare and the medium act on associated colour and alpha, and the
 * final pass gives exposure, white balance, the tone curve, the encoding and
 * the grade to straight colour and writes it associated with the unchanged
 * alpha, the convention the renderer's own canvas draws use. Without `alpha`
 * the picture is opaque and drawn exactly as before.
 *
 * Without optics `draw` is one `renderer.render` into the current target,
 * exactly what the host drew before the stage existed. The renderer's target,
 * curve, exposure, clear policy and shadow-map updates, the scene's background,
 * and every object and camera layer mask it changes are restored before it
 * returns or throws.
 *
 * GPU targets and programs are made on the first draw with optics, resized when
 * the raster changes, and released by `dispose`. Every fragment reads only its
 * own pixel's texels and the uniforms of this draw, so a frame depends on
 * nothing drawn before it. A pyramid level whose parent has an odd side is
 * rounded up, so that level's box is misaligned by under one of its pixels;
 * frame edges repeat their border texels into the blur.
 */
export class AutoMovieRenderFilmResponseStage {
  /**
   * Plan the pyramid level and separable Gaussian taps used to blur glare for a
   * linear frame of the given height. The taps are sampled at whole level-pixel
   * offsets and normalized so the centre plus twice the remaining weights sums
   * to one. The pyramid blur and bilinear readback variance are subtracted from
   * the requested deviation, preserving its second moment.
   *
   * Throws when `height` is not a positive safe integer.
   */
  public static planGlare(height: number): IAutoMovieRenderFilmGlareKernel[] {
    return planFilmGlareImplementation(height);
  }

  /**
   * Resolve a builder-sampled beauty layer list into one explicit compositor.
   *
   * One fractional layer means color over black, while two complementary layers
   * retain the existing cross-dissolve. Invalid weights and cardinalities are
   * refused by name instead of being clamped or rendered as an opaque shot.
   */
  public static resolveBeautyComposition<
    Layer extends IAutoMovieFilmBeautyLayer,
  >(layers: readonly Layer[]): IAutoMovieFilmBeautyComposition<Layer> {
    return resolveFilmBeautyCompositionImplementation(layers);
  }

  /*
   * The targets of the current raster, or null before the first draw with
   * optics.
   */
  private targets_: IFilmTargets | null = null;

  /*
   * The full-frame quad every pass of the stage draws, carrying the pass's
   * program.
   */
  private readonly quad_: THREE.Mesh<
    THREE.PlaneGeometry,
    THREE.RawShaderMaterial
  >;

  /*
   * The scene holding only the quad.
   */
  private readonly frame_: THREE.Scene = new THREE.Scene();

  /*
   * A camera the quad's clip-space vertices ignore; `render` needs one.
   */
  private readonly camera_: THREE.OrthographicCamera =
    new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  /*
   * The pyramid step program.
   */
  private readonly downsample_: THREE.RawShaderMaterial;

  /*
   * The separable Gaussian program.
   */
  private readonly blur_: THREE.RawShaderMaterial;

  /*
   * The final response program.
   */
  private readonly final_: THREE.RawShaderMaterial;

  /*
   * The running sum of a sampled second's sub-frame samples.
   */
  private readonly sum_: AutoMovieFilmSampleSum = new AutoMovieFilmSampleSum();

  /*
   * The participating medium's march over the linear light.
   */
  private readonly medium_: AutoMovieFilmMediumPass =
    new AutoMovieFilmMediumPass();

  /*
   * The blur's texel step, shared by its uniform.
   */
  private readonly step_: THREE.Vector2 = new THREE.Vector2();

  /*
   * The blur's kernel weights, shared by its uniform.
   */
  private readonly weights_: number[] = new Array<number>(32).fill(0);

  /*
   * The glare levels' weights, shared by the final pass's uniform.
   */
  private readonly glareWeights_: THREE.Vector3 = new THREE.Vector3();

  /*
   * The sensor response matrix, shared by the final pass's uniform.
   */
  private readonly response_: THREE.Matrix3 = new THREE.Matrix3();

  /*
   * The grade's slope, shared by the final pass's uniform.
   */
  private readonly slope_: THREE.Vector3 = new THREE.Vector3(1, 1, 1);

  /*
   * The grade's offset, shared by the final pass's uniform.
   */
  private readonly offset_: THREE.Vector3 = new THREE.Vector3();

  /*
   * The grade's power, shared by the final pass's uniform.
   */
  private readonly power_: THREE.Vector3 = new THREE.Vector3(1, 1, 1);

  /**
   * Make the stage's programs; no GPU resource is allocated until the first
   * draw with optics.
   */
  public constructor() {
    function material(
      fragment: string,
      uniforms: Record<string, THREE.IUniform>,
    ): THREE.RawShaderMaterial {
      return new THREE.RawShaderMaterial({
        glslVersion: THREE.GLSL3,
        vertexShader: AutoMovieRenderFilmResponseShaders.vertex,
        fragmentShader: fragment,
        uniforms,
        // The final pass writes the linear frame's depth for the overlays; a disabled depth test would also disable that write, so it tests against nothing instead.
        depthTest: fragment === AutoMovieRenderFilmResponseShaders.final,
        depthFunc: THREE.AlwaysDepth,
        depthWrite: fragment === AutoMovieRenderFilmResponseShaders.final,
      });
    }
    this.downsample_ = material(AutoMovieRenderFilmResponseShaders.downsample, {
      tSource: { value: null },
    });
    this.blur_ = material(AutoMovieRenderFilmResponseShaders.blur, {
      tSource: { value: null },
      uStep: { value: this.step_ },
      uWeights: { value: this.weights_ },
      uRadius: { value: 0 },
    });
    this.final_ = material(AutoMovieRenderFilmResponseShaders.final, {
      tLinear: { value: null },
      tDepth: { value: null },
      tGlare0: { value: null },
      tGlare1: { value: null },
      tGlare2: { value: null },
      uGlareWeights: { value: this.glareWeights_ },
      uGlareStrength: { value: 0 },
      uResponse: { value: this.response_ },
      uCurve: { value: 0 },
      // three.js's tone-mapping chunk scales by this; uResponse already carries the film's exposure.
      toneMappingExposure: { value: 1 },
      uGrade: { value: 0 },
      uSlope: { value: this.slope_ },
      uOffset: { value: this.offset_ },
      uPower: { value: this.power_ },
      uSaturation: { value: 1 },
      uAlpha: { value: 0 },
    });
    this.quad_ = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.final_);
    this.quad_.frustumCulled = false;
    this.frame_.add(this.quad_);
  }

  /**
   * The final pass's program, whose uniforms carry the response of the last
   * draw with optics.
   */
  public get final(): THREE.RawShaderMaterial {
    return this.final_;
  }

  /**
   * Draw `scene` through `camera` into the renderer's current target at `width`
   * by `height` pixels, with the response of `optics`, or plainly when it is
   * absent.
   */
  public draw(props: AutoMovieRenderFilmResponseStage.IDrawProps): void {
    const { renderer, scene, camera, optics }: typeof props = props;
    if (optics === undefined) {
      if (readSceneMedium(scene) !== null)
        throw new Error(
          `At ${props.seconds} s the scene carries a medium, which needs the film's optics to draw`,
        );
      renderer.render(scene, camera);
      return;
    }
    const targets: IFilmTargets = this.prepare(
      props.width,
      props.height,
      optics,
    );
    this.final_.uniforms.uAlpha!.value = props.alpha === undefined ? 0 : 1;
    const prior: IAutoMovieRenderFilmResponseStagePrior = {
      target: renderer.getRenderTarget(),
      toneMapping: renderer.toneMapping,
      exposure: renderer.toneMappingExposure,
      autoClear: renderer.autoClear,
      shadowUpdate: renderer.shadowMap.autoUpdate,
      background: scene.background,
      cameraMask: camera.layers.mask,
    };
    const overlays: Map<THREE.Object3D, number> = collectFilmOverlays(scene);
    try {
      // 1. The scene's linear light, without the display overlays.
      for (const object of overlays.keys()) object.layers.mask = 0;
      renderer.toneMapping = THREE.NoToneMapping;
      renderer.toneMappingExposure = 1;
      renderer.autoClear = true;
      if (props.accumulated !== true) {
        renderer.setRenderTarget(targets.linear);
        renderer.render(scene, camera);
        this.medium_.apply({ ...props, linear: targets.linear, index: 0 });
      }

      // 2. The glare kernels, each at its pyramid level.
      if (optics.glare !== undefined && optics.glare.strength > 0)
        this.glare(renderer, targets);

      // 3. The response, into the host's target.
      this.quad_.material = this.final_;
      renderer.setRenderTarget(prior.target);
      renderer.render(this.frame_, this.camera_);

      // 4. Display overlays over the picture, occluded by the scene's depth.
      if (overlays.size !== 0) {
        const bit: number = freeFilmOverlayLayer(scene, prior.cameraMask);
        for (const object of overlays.keys()) object.layers.mask = bit;
        camera.layers.mask = bit;
        scene.background = null;
        renderer.autoClear = false;
        renderer.shadowMap.autoUpdate = false;
        renderer.render(scene, camera);
      }
    } finally {
      for (const [object, mask] of overlays) object.layers.mask = mask;
      camera.layers.mask = prior.cameraMask;
      scene.background = prior.background;
      renderer.setRenderTarget(prior.target);
      renderer.toneMapping = prior.toneMapping;
      renderer.toneMappingExposure = prior.exposure;
      renderer.autoClear = prior.autoClear;
      renderer.shadowMap.autoUpdate = prior.shadowUpdate;
    }
  }

  /**
   * Render sample `index` of `count` sub-frame samples of one second, placed by
   * the caller in sample order, and add it to the running average that `draw`
   * with `accumulated: true` then responds to. The sum itself is
   * `AutoMovieFilmSampleSum`'s.
   */
  public accumulate(
    props: Omit<
      Parameters<AutoMovieRenderFilmResponseStage["draw"]>[0],
      "optics" | "accumulated"
    > &
      AutoMovieRenderFilmResponseStage.IAccumulationSample,
  ): void {
    const linear: THREE.WebGLRenderTarget = this.prepare(
      props.width,
      props.height,
      props.optics,
    ).linear;
    this.sum_.add({
      ...props,
      linear,
      march: (): void => this.medium_.apply({ ...props, linear }),
    });
  }
  /** Release the stage's targets, programs and quad. */
  public dispose(): void {
    this.release();
    this.sum_.dispose();
    this.medium_.dispose();
    this.downsample_.dispose();
    this.blur_.dispose();
    this.final_.dispose();
    this.quad_.geometry.dispose();
  }

  /*
   * Size the targets to the raster and set the final pass's uniforms from the
   * optics.
   */
  private prepare(
    width: number,
    height: number,
    optics: IAutoMovieFilmOptics,
  ): IFilmTargets {
    if (
      this.targets_ === null ||
      this.targets_.width !== width ||
      this.targets_.height !== height
    ) {
      this.release();
      this.targets_ = allocateFilmTargets(width, height);
    }
    const targets: IFilmTargets = this.targets_;
    const uniforms: Record<string, THREE.IUniform> = this.final_.uniforms;
    const m: number[] =
      AutoMovieEngineFilmResponse.autoMovieFilmResponseMatrix(optics);
    uniforms.tLinear!.value = targets.linear.texture;
    uniforms.tDepth!.value = targets.linear.depthTexture;
    this.response_.set(
      m[0]!,
      m[1]!,
      m[2]!,
      m[3]!,
      m[4]!,
      m[5]!,
      m[6]!,
      m[7]!,
      m[8]!,
    );
    uniforms.uCurve!.value = filmCurveIndex(optics.toneMapping);
    uniforms.uGlareStrength!.value = optics.glare?.strength ?? 0;
    targets.kernels.forEach(
      (kernel: IFilmKernelTargets, index: number): void => {
        uniforms[`tGlare${index}`]!.value = kernel.output.texture;
      },
    );
    this.glareWeights_.set(
      targets.kernels[0]!.plan.weight,
      targets.kernels[1]!.plan.weight,
      targets.kernels[2]!.plan.weight,
    );
    const grade: IAutoMovieFilmOptics.IGrade | undefined = optics.grade;
    uniforms.uGrade!.value = grade === undefined ? 0 : 1;
    if (grade !== undefined) {
      this.slope_.set(grade.slope.r, grade.slope.g, grade.slope.b);
      this.offset_.set(grade.offset.r, grade.offset.g, grade.offset.b);
      this.power_.set(grade.power.r, grade.power.g, grade.power.b);
      uniforms.uSaturation!.value = grade.saturation;
    }
    return targets;
  }

  /*
   * Blur the linear frame by every kernel at its level, building the pyramid as
   * deep as the deepest kernel.
   */
  private glare(
    renderer: IAutoMovieRenderFilmResponseRenderer,
    targets: IFilmTargets,
  ): void {
    const quad: THREE.Mesh<THREE.PlaneGeometry, THREE.RawShaderMaterial> =
      this.quad_;
    const frame: THREE.Scene = this.frame_;
    const camera: THREE.OrthographicCamera = this.camera_;
    function pass(
      material: THREE.RawShaderMaterial,
      output: THREE.WebGLRenderTarget,
    ): void {
      quad.material = material;
      renderer.setRenderTarget(output);
      renderer.render(frame, camera);
    }
    const levels: THREE.WebGLRenderTarget[] = [
      targets.linear,
      ...targets.pyramid,
    ];
    for (let level: number = 1; level < levels.length; ++level) {
      this.downsample_.uniforms.tSource!.value = levels[level - 1]!.texture;
      pass(this.downsample_, levels[level]!);
    }
    const uniforms: Record<string, THREE.IUniform> = this.blur_.uniforms;
    for (const kernel of targets.kernels) {
      const source: THREE.WebGLRenderTarget = levels[kernel.plan.level]!;
      const weights: number[] = this.weights_;
      weights.fill(0);
      kernel.plan.weights.forEach((value: number, offset: number): void => {
        weights[offset] = value;
      });
      uniforms.uRadius!.value = kernel.plan.weights.length - 1;
      uniforms.tSource!.value = source.texture;
      this.step_.set(1 / source.width, 0);
      pass(this.blur_, kernel.across);
      uniforms.tSource!.value = kernel.across.texture;
      this.step_.set(0, 1 / source.height);
      pass(this.blur_, kernel.output);
    }
  }

  /*
   * Release the targets, keeping the programs.
   */
  private release(): void {
    if (this.targets_ === null) return;
    this.targets_.linear.depthTexture?.dispose();
    this.targets_.linear.dispose();
    for (const target of this.targets_.pyramid) target.dispose();
    for (const kernel of this.targets_.kernels) {
      kernel.across.dispose();
      kernel.output.dispose();
    }
    this.targets_ = null;
  }
}

export namespace AutoMovieRenderFilmResponseStage {
  /** Inputs for drawing a scene with the film's response. */
  export interface IDrawProps {
    /** The renderer, whose current target receives the picture. */
    renderer: IAutoMovieRenderFilmResponseRenderer;
    /** The scene drawn. */
    scene: THREE.Scene;
    /** The camera drawn through. */
    camera: THREE.Camera;
    /** The film's response at the drawn second; absent draws plainly. */
    optics: IAutoMovieFilmOptics | undefined;
    /** The drawn second, which a refusal of `optics` names. */
    seconds: number;
    /** Drawn raster width in pixels. */
    width: number;
    /** Drawn raster height in pixels. */
    height: number;
    /**
     * True when `accumulate` has just averaged this second's sub-frame samples
     * into the linear target: step 1 is skipped and the response is given to
     * that average, whose depth is the last sample's. Absent or false renders
     * the scene once.
     */
    accumulated?: boolean;
    /**
     * How the picture's alpha is kept, for a picture drawn over a transparent
     * clear; absent writes an opaque picture, alpha 1, as before alpha was
     * carried.
     */
    alpha?: AutoMovieRenderFilmAlpha;
  }

  /** Which sub-frame sample of one second `accumulate` renders. */
  export interface IAccumulationSample {
    /** The film's response at the frame's second. */
    optics: IAutoMovieFilmOptics;
    /** This sample's index, from 0. */
    index: number;
    /** The number of samples of the second, at least 2. */
    count: number;
  }
}

interface IAutoMovieRenderFilmResponseStagePrior {
  target: THREE.WebGLRenderTarget | null;
  toneMapping: THREE.ToneMapping;
  exposure: number;
  autoClear: boolean;
  shadowUpdate: boolean;
  background: THREE.Scene["background"];
  cameraMask: number;
}
