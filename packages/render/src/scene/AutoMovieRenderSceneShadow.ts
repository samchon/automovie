import { AutoMovieEngineRenderShadow } from "@automovie/engine";
import type {
  IAutoMovieLight,
  IAutoMovieRenderTextureTarget,
  IAutoMovieSceneEnvironment,
} from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderSceneTexture } from "./AutoMovieRenderSceneTexture";
import { AutoMovieRenderThreeKind } from "./AutoMovieRenderThreeKind";
import type { IAutoMovieRenderFramebufferContext } from "./IAutoMovieRenderFramebufferContext";
import type { IAutoMovieRenderFramebufferRenderer } from "./IAutoMovieRenderFramebufferRenderer";
import type { IAutoMovieRenderShadowRetirement } from "./IAutoMovieRenderShadowRetirement";
import type { IAutoMovieRenderShadowRetirementHost } from "./IAutoMovieRenderShadowRetirementHost";
import type { IAutoMovieRenderShadowTextureHost } from "./IAutoMovieRenderShadowTextureHost";
import { AutoMovieRenderSpaceGroupName } from "./buildSpace";
import { captureFramebufferRestore } from "../internal/raster-processing/captureFramebufferRestore";
import { matchesShadowTextureProfile } from "../internal/environment-lighting/matchesShadowTextureProfile";
import { planShadowTextureTarget } from "../internal/environment-lighting/planShadowTextureTarget";
import { readShadowLightSource } from "../internal/environment-lighting/readShadowLightSource";
import { restoreRenderModeState } from "../internal/render-modes/restoreRenderModeState";

/** Public operations for Auto Movie Scene Shadow. */
export namespace AutoMovieRenderSceneShadow {
  /** Guard retirement and later reads while shadow resources are uncertain. */
  export function guardRetirement(
    scene: THREE.Scene | undefined,
    renderer: IAutoMovieRenderShadowRetirementHost,
    attempt?: IGuardSceneShadowRetirementAttempt,
  ): void {
    const previous: IAutoMovieRenderShadowRetirement | undefined =
      renderer.autoMovieShadowRetirement;
    if (previous !== undefined) throw previous.error;
    if (attempt === undefined) return;
    const current: IAutoMovieRenderShadowRetirement = {
      scene,
      resources: [...attempt.resources],
      nativeDepth: [...attempt.nativeDepth],
      error: new Error("The scene's shadow resources are still being retired."),
    };
    renderer.autoMovieShadowRetirement = current;
    try {
      attempt.run();
      delete renderer.autoMovieShadowRetirement;
    } catch (error) {
      current.error = error;
      throw error;
    }
  }

  /**
   * Retire every scene light's retained shadow attachment after a filter
   * change.
   *
   * PCF comparison depth and VSM ordinary depth/distribution attachments are
   * different GPU products. Three's previous filter is renderer-global while
   * targets belong to individual lights, so a light hidden during a switch can
   * retain the wrong product. Include hidden lights, clear public target slots,
   * and mark their next shadow draw dirty. Disposal attempts every unique
   * target and depth texture even if an independent resource listener fails.
   * Retained targets belong exclusively to this renderer context and the
   * scene's complete light population. External depth borrowers must be
   * detached before retirement; an observable caller destination borrowing
   * these resources is rejected before mutation. Native cube depth is queried
   * before disposal and its still-live handle is released once without changing
   * SDK bookkeeping. A cube depth with version zero is known uninitialized in
   * Three r186 and is disposed without binding or allocating it. Positive
   * version is not evidence of GPU residency; all other queried cubes must be
   * actual retained draws in this context, not manually assigned CPU-only maps
   * dirtied with needsUpdate.
   */
  export function resetTargets(
    scene: THREE.Scene,
    renderer: IAutoMovieRenderFramebufferRenderer &
      IAutoMovieRenderShadowRetirementHost,
  ): void {
    AutoMovieRenderSceneShadow.guardRetirement(scene, renderer);
    const resources: Set<THREE.RenderTarget | THREE.Texture> = new Set<
      THREE.RenderTarget | THREE.Texture
    >();
    const nativeDepth: Set<WebGLTexture> = new Set<WebGLTexture>();
    const failures: unknown[] = [];
    const shadows: Array<THREE.LightShadow> = [];
    const targets: Set<THREE.RenderTarget> = new Set<THREE.RenderTarget>();
    scene.traverse((object: THREE.Object3D): void => {
      // The lights that own a shadow: directional, point and spot.
      if (
        !AutoMovieRenderThreeKind.isDirectionalLight(object) &&
        !AutoMovieRenderThreeKind.isPointLight(object) &&
        !AutoMovieRenderThreeKind.isSpotLight(object)
      )
        return;
      const shadow: THREE.LightShadow = object.shadow;
      shadows.push(shadow);
      for (const target of [shadow.map, shadow.mapPass])
        if (target !== null) {
          targets.add(target);
          resources.add(target);
          if (target.depthTexture !== null) resources.add(target.depthTexture);
        }
    });
    const destination: ReturnType<THREE.WebGLRenderer["getRenderTarget"]> =
      renderer.getRenderTarget();
    if (
      destination !== null &&
      (targets.has(destination) ||
        (destination.depthTexture !== null &&
          resources.has(destination.depthTexture)))
    )
      throw new Error(
        "Cannot retire shadow attachments borrowed by the caller's current render destination.",
      );
    for (const target of targets) {
      if (
        AutoMovieRenderThreeKind.isWebGLCubeRenderTarget(target) &&
        target.depthTexture !== null &&
        target.depthTexture.version !== 0
      ) {
        try {
          const handle: WebGLTexture | null =
            AutoMovieRenderSceneShadow.readCubeDepth(renderer, target);
          if (handle !== null) nativeDepth.add(handle);
        } catch (error) {
          failures.push(error);
        }
      }
      target.depthTexture = null;
    }
    for (const shadow of shadows) {
      shadow.map = null;
      shadow.mapPass = null;
      shadow.needsUpdate = true;
    }
    AutoMovieRenderSceneShadow.guardRetirement(scene, renderer, {
      resources: [...resources],
      nativeDepth: [...nativeDepth],
      run: (): void =>
        restoreRenderModeState([
          ...failures.map((error: unknown): (() => void) => (): void => {
            throw error;
          }),
          ...Array.from(
            resources,
            (resource: THREE.RenderTarget | THREE.Texture): (() => void) =>
              (): void => {
                resource.dispose();
              },
          ),
          ...Array.from(
            nativeDepth,
            (handle: WebGLTexture): (() => void) =>
              (): void => {
                AutoMovieRenderSceneShadow.retireCubeDepth(renderer, handle);
              },
          ),
        ]),
    });
  }

  /**
   * Describe retained light targets and required native shadow factory bounds.
   * Hidden and noncasting lights keep their actual retained map/blur rows. An
   * enabled caster whose next factory differs also supplies a distinct planned
   * row; this conservative phase union is neither an observed GLuint count nor
   * a claim that every retained and planned attachment is simultaneously live.
   * Supply the scene's effective override before configuring its render pass.
   * Otherwise the current host selects the native VSM or legacy PCF allocator
   * family. Compatibility admission remains the Engine's single policy owner.
   * Caller scope and light keys identify distinct retained light-owned slots;
   * include each scope once when assembling a context's renderTargets closure.
   */
  export function readTextureTargets(
    scope: string,
    renderer: IAutoMovieRenderShadowTextureHost,
    lights: ReadonlyMap<string, THREE.Light>,
    effectiveShadows?: IAutoMovieSceneEnvironment["shadows"],
  ): IAutoMovieRenderTextureTarget[] {
    AutoMovieRenderSceneShadow.guardRetirement(undefined, renderer);
    const records: IReadShadowTextureTargetsRecord[] = [...lights].flatMap(
      ([id, light]: [string, THREE.Light]): {
        id: string;
        light: THREE.Light;
        source: NonNullable<ReturnType<typeof readShadowLightSource>>;
      }[] => {
        const source: ReturnType<typeof readShadowLightSource> =
          readShadowLightSource(id, light);
        return source === null ? [] : [{ id, light, source }];
      },
    );
    const profile: ReturnType<
      typeof AutoMovieEngineRenderShadow.resolveAutoMovieShadowProfile
    > = AutoMovieEngineRenderShadow.resolveAutoMovieShadowProfile({
      lights: records.map(
        (record: {
          id: string;
          light: THREE.Light;
          source: NonNullable<ReturnType<typeof readShadowLightSource>>;
        }): NonNullable<ReturnType<typeof readShadowLightSource>> =>
          record.source,
      ),
      shadows: effectiveShadows ?? {
        enabled: renderer.shadowMap.enabled,
        type: renderer.shadowMap.type === THREE.VSMShadowMap ? "vsm" : "pcf",
      },
    });
    if (!profile.success)
      throw new Error(
        "Unsupported shadow profile: " + JSON.stringify(profile.violations),
      );
    const rows: IAutoMovieRenderTextureTarget[] = [];
    for (const { id, light, source } of records) {
      // A recorded source is a point, directional or spot light, the lights
      // that own a shadow.
      if (
        !AutoMovieRenderThreeKind.isDirectionalLight(light) &&
        !AutoMovieRenderThreeKind.isSpotLight(light) &&
        !AutoMovieRenderThreeKind.isPointLight(light)
      )
        continue;
      const shadow:
        | THREE.DirectionalLight["shadow"]
        | THREE.SpotLight["shadow"]
        | THREE.PointLight["shadow"] = light.shadow;
      const retained: Map<"map" | "blur", IAutoMovieRenderTextureTarget> =
        new Map<"map" | "blur", IAutoMovieRenderTextureTarget>();
      for (const [role, target] of [
        ["map", shadow.map],
        ["blur", shadow.mapPass],
      ] as const) {
        if (target === null) continue;
        const actual: IAutoMovieRenderTextureTarget | undefined = {
          ...AutoMovieRenderSceneTexture.readRenderTarget(
            `shadow-target:${JSON.stringify([scope, id, role, "retained"])}`,
            target,
          ),
          shadow: { scope, light: id, role },
        };
        rows.push(actual);
        retained.set(role, actual);
      }
      if (!profile.enabled || !source.castShadow) continue;
      for (const role of profile.type === "vsm"
        ? (["map", "blur"] as const)
        : (["map"] as const)) {
        const planned: IAutoMovieRenderTextureTarget = planShadowTextureTarget(
          scope,
          id,
          shadow,
          source.type === "point",
          profile.type,
          role,
          renderer.capabilities.maxTextureSize,
        );
        const actual: IAutoMovieRenderTextureTarget | undefined =
          retained.get(role);
        if (actual === undefined || !matchesShadowTextureProfile(actual, planned))
          rows.push(planned);
      }
    }
    return rows;
  }

  /**
   * Say which objects cast a shadow and which receive one.
   *
   * `stageScene` validates a light's `castShadow` and refuses shadow settings
   * without it; the render inventory counts casters and its budget constrains
   * that count. {@link buildLight} applies the flag and shadow camera settings,
   * while {@link applyRendererEnvironment} sets the renderer shadow policy
   * reversibly. This adapter supplies the remaining mesh participation flags;
   * enabled maps and casting lights alone do not make a mesh participate.
   *
   * That absence is not visible as an absence. A benchmark authored a fascia
   * and soffit band with a deliberate dark recess above the wall, and the
   * darkening reads as a shadow in every captured frame while being nothing but
   * geometry and material response to light direction. Building the appearance
   * out of geometry is what an author reaches for when the mechanism is missing
   * and no gate says it is missing.
   *
   * The requirement asks for caster and receiver to be **distinguished** rather
   * than blanket-enabled, and the product knows the difference at exactly one
   * place, which is here. A model's parts are solids: they cast and they
   * receive, except that a mesh with a blended (transparent) material receives
   * but does not cast, since a shadow map draws it fully opaque. The standable
   * surfaces under {@link AutoMovieRenderSpaceGroupName} are open patches for
   * structural guides and optional flat color. They neither cast nor receive. A
   * volume-free patch casting onto its own plane produces depth acne, and its
   * basic material has no shadow response. Objects without geometry are
   * untouched.
   *
   * Exported, and separate from {@link buildScene}, for the reason
   * {@link applySceneFog} is: a host that assembles its own scene graph — a
   * production's film page, which is what the offline renderer captures — must
   * make the same call, or it captures a production whose shadows were declared
   * and never drawn.
   *
   * A scene that declares no shadows is unaffected. `three.js` compiles no
   * shadow code and renders no depth pass while `renderer.shadowMap.enabled` is
   * false, so these flags are inert until a production turns shadows on, and
   * only such a production sees its frames change.
   */
  export function applyParticipation(root: THREE.Object3D): void {
    /*
     * Say which objects cast a shadow and which receive one.
     *
     * `stageScene` validates a light's `castShadow` and refuses shadow settings
     * without it; the render inventory counts casters and its budget constrains
     * that count. buildLight applies the flag and shadow camera settings,
     * while applyRendererEnvironment sets the renderer shadow policy
     * reversibly. This adapter supplies the remaining mesh participation flags;
     * enabled maps and casting lights alone do not make a mesh participate.
     *
     * That absence is not visible as an absence. A benchmark authored a fascia and
     * soffit band with a deliberate dark recess above the wall, and the darkening
     * reads as a shadow in every captured frame while being nothing but geometry
     * and material response to light direction. Building the appearance out of
     * geometry is what an author reaches for when the mechanism is missing and no
     * gate says it is missing.
     *
     * The requirement asks for caster and receiver to be **distinguished** rather
     * than blanket-enabled, and the product knows the difference at exactly one
     * place, which is here. A model's parts are solids: they cast and they receive,
     * except that a mesh with a blended (transparent) material receives but does
     * not cast, since a shadow map draws it fully opaque. The standable surfaces
     * under AutoMovieRenderSpaceGroupName are open patches for structural guides and
     * optional flat color. They neither cast nor receive. A volume-free patch
     * casting onto its own plane produces depth acne, and its basic material has no
     * shadow response. Objects without geometry are untouched.
     *
     * Exported, and separate from buildScene, for the reason
     * applySceneFog is: a host that assembles its own scene graph — a
     * production's film page, which is what the offline renderer captures — must
     * make the same call, or it captures a production whose shadows were declared
     * and never drawn.
     *
     * A scene that declares no shadows is unaffected. `three.js` compiles no shadow
     * code and renders no depth pass while `renderer.shadowMap.enabled` is false,
     * so these flags are inert until a production turns shadows on, and only such a
     * production sees its frames change.
     */
    const groups: THREE.Object3D[] = [];
    root.traverse((object: THREE.Object3D<THREE.Object3DEventMap>): void => {
      if (object.name === AutoMovieRenderSpaceGroupName) groups.push(object);
    });
    const ground: Set<THREE.Object3D<THREE.Object3DEventMap>> =
      new Set<THREE.Object3D>();
    for (const group of groups)
      group.traverse(
        (
          descendant: THREE.Object3D<THREE.Object3DEventMap>,
        ): Set<THREE.Object3D<THREE.Object3DEventMap>> => ground.add(descendant),
      );
    root.traverse((object: THREE.Object3D<THREE.Object3DEventMap>): void => {
      // `isMesh` covers `SkinnedMesh` and `InstancedMesh`, which is what makes a
      // compact population of several thousand members participate as one object
      // rather than not at all.
      if (!AutoMovieRenderThreeKind.isMesh(object)) return;
      const patch: boolean = ground.has(object);
      // A blended surface (a lantern's glass globe, a flame, a screen's graphic)
      // would cast a fully opaque shadow, because the shadow map ignores
      // opacity, and would shut its own light in; it casts none.
      const material: THREE.Material | THREE.Material[] = object.material;
      const blended: boolean = [material]
        .flat()
        .some((entry: THREE.Material): boolean => entry.transparent);
      object.castShadow = !patch && !blended;
      object.receiveShadow = !patch;
    });
  }

  /**
   * Admit an actual scene's punctual shadow casters through the Engine profile.
   * Include hidden lights because their retained targets can participate in a
   * later sample. Runtime names, or native UUIDs when unnamed, identify this
   * scene projection; its light-array paths are not authored AST positions.
   * Area and ambient lights have no punctual shadow product. The caller
   * resolves effective renderer policy before any mutable pass state or GPU
   * allocation.
   */
  export function assertProfile(
    scene: THREE.Scene,
    shadows: IAutoMovieSceneEnvironment["shadows"],
  ): void {
    const lights: Pick<IAutoMovieLight, "id" | "type" | "castShadow">[] = [];
    scene.traverse((object: THREE.Object3D): void => {
      const light: Pick<IAutoMovieLight, "type" | "id" | "castShadow"> | null =
        readShadowLightSource(object.name || object.uuid, object);
      if (light !== null) lights.push(light);
    });
    const profile: ReturnType<
      typeof AutoMovieEngineRenderShadow.resolveAutoMovieShadowProfile
    > = AutoMovieEngineRenderShadow.resolveAutoMovieShadowProfile({
      lights,
      shadows,
    });
    if (!profile.success)
      throw new Error(
        "Unsupported shadow profile: " + JSON.stringify(profile.violations),
      );
  }

  /**
   * Invalidate unique scene materials after the effective shadow enablement or
   * filter changes. Three's program keys include shadow state, but changing the
   * renderer flag alone does not always reevaluate an existing material
   * program. The public needsUpdate boundary makes that changed state
   * observable without touching SDK methods or caches. Shared materials are
   * marked only once.
   */
  export function invalidatePrograms(scene: THREE.Scene): void {
    const materials: Set<THREE.Material> = new Set();
    if (scene.overrideMaterial !== null) materials.add(scene.overrideMaterial);
    scene.traverse((object: THREE.Object3D): void => {
      // Every drawable that carries materials: meshes, lines, points, sprites.
      if (
        AutoMovieRenderThreeKind.isMesh(object) ||
        AutoMovieRenderThreeKind.isLine(object) ||
        AutoMovieRenderThreeKind.isPoints(object)
      )
        for (const value of [object.material].flat()) materials.add(value);
      else if (AutoMovieRenderThreeKind.isSprite(object))
        materials.add(object.material);
    });
    for (const material of materials) material.needsUpdate = true;
  }

  /**
   * Read a native cube shadow target's owned depth handle through its
   * framebuffer. The target is a retained shadow draw resource, not an
   * unallocated authored target. The SDK exposes shadow maps as generic
   * RenderTarget values; observe their WebGL identity before binding rather
   * than asserting a cube subtype's unrelated texture-array type. Native
   * queries avoid private properties. Restore the caller's target, face and mip
   * even when binding or the query fails. A depth version of zero proves that
   * this r186 native product has never been initialized, so refuse before
   * binding can allocate it. A positive version is not upload evidence: the
   * retained-draw, exact-context precondition remains the caller's
   * responsibility, including after CPU needsUpdate assignments.
   */
  export function readCubeDepth(
    renderer: IAutoMovieRenderFramebufferRenderer,
    target: THREE.RenderTarget,
  ): WebGLTexture | null {
    if (!AutoMovieRenderThreeKind.isWebGLRenderTarget(target))
      throw new Error(
        "A retained cube shadow target must be a native WebGL render target.",
      );
    if (target.depthTexture !== null && target.depthTexture.version === 0)
      throw new Error(
        "An uninitialized cube depth cannot be queried as a retained native shadow draw product.",
      );
    const restore: () => void = captureFramebufferRestore(renderer);
    const gl: IAutoMovieRenderFramebufferContext = renderer.getContext();
    let handle: WebGLTexture | null = null;
    let failure: IReadCubeShadowDepthFailure | undefined;
    try {
      renderer.setRenderTarget(target, 0, 0);
      if (
        gl.getFramebufferAttachmentParameter(
          gl.FRAMEBUFFER,
          gl.DEPTH_ATTACHMENT,
          gl.FRAMEBUFFER_ATTACHMENT_OBJECT_TYPE,
        ) === gl.TEXTURE
      )
        handle = gl.getFramebufferAttachmentParameter(
          gl.FRAMEBUFFER,
          gl.DEPTH_ATTACHMENT,
          gl.FRAMEBUFFER_ATTACHMENT_OBJECT_NAME,
        );
    } catch (error) {
      failure = { error };
    }
    if (failure === undefined) restoreRenderModeState([restore]);
    else restoreRenderModeState([restore], failure);
    return handle;
  }

  /**
   * Release a still-live owned cube depth handle after native target disposal.
   * Three r186 allocates cube depth outside its source-upload cache, so public
   * Texture.dispose can clear SDK bookkeeping while leaving this allocation.
   * Check the native lifetime first: an SDK that already released it needs no
   * supplemental delete. Public resetState reconciles native bindings, then the
   * caller's separate target, face and mip are restored independently.
   */
  export function retireCubeDepth(
    renderer: IAutoMovieRenderFramebufferRenderer,
    handle: WebGLTexture,
  ): void {
    const restore: () => void = captureFramebufferRestore(renderer);
    const gl: IAutoMovieRenderFramebufferContext = renderer.getContext();
    restoreRenderModeState([
      (): void => {
        if (gl.isTexture(handle)) gl.deleteTexture(handle);
      },
      (): void => {
        renderer.resetState();
      },
      restore,
    ]);
  }

  /**
   * One shadow retirement that `guardRetirement` runs, with the references it
   * retains if the retirement fails.
   */
  export interface IShadowRetirementAttempt {
    /** The shadow targets and depth textures being retired. */
    resources: readonly (THREE.RenderTarget | THREE.Texture)[];
    /** The native depth textures acquired for the retirement. */
    nativeDepth: readonly WebGLTexture[];
    /** Retire the resources; a throw leaves the renderer's record in place. */
    run: () => void;
  }
}

interface IGuardSceneShadowRetirementAttempt {
  resources: readonly (THREE.RenderTarget | THREE.Texture)[];
  nativeDepth: readonly WebGLTexture[];
  run: () => void;
}

interface IReadShadowTextureTargetsRecord {
  id: string;
  light: THREE.Light;
  source: NonNullable<ReturnType<typeof readShadowLightSource>>;
}

interface IReadCubeShadowDepthFailure {
  error: unknown;
}
