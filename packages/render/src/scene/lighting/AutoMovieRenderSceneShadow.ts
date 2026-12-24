import type {
  IAutoMovieRenderTextureTarget,
  IAutoMovieSceneShadows,
} from "@automovie/interface";
import type * as THREE from "three";

import { applyShadowParticipation } from "../../internal/environment-lighting/applyShadowParticipation";
import { invalidateShadowPrograms } from "../../internal/environment-lighting/invalidateShadowPrograms";
import { nameUndrawnShadows } from "../../internal/environment-lighting/nameUndrawnShadows";
import { readSceneShadowTextureTargets } from "../../internal/environment-lighting/readSceneShadowTextureTargets";
import { resetSceneShadowTargets } from "../../internal/environment-lighting/resetSceneShadowTargets";
import type { IAutoMovieRenderShadowTextureHost } from "./IAutoMovieRenderShadowTextureHost";

/** Public operations for Auto Movie Scene Shadow. */
export namespace AutoMovieRenderSceneShadow {
  /**
   * Release every shadow map the lights of a scene hold and have the next draw
   * make them again, after the filter of the shadows changed or before the
   * renderer goes.
   *
   * PCF and VSM keep different textures, and three replaces only those of the
   * lights it draws at the change. A hidden light, or one of another scene,
   * would keep the wrong ones, so hidden lights are included. Every resource is
   * released once, and each is tried though another fails.
   *
   * @throws When the renderer draws into one of them, before anything changes.
   */
  export function resetTargets(
    scene: THREE.Scene,
    renderer: Pick<THREE.WebGLRenderer, "getRenderTarget">,
  ): void {
    resetSceneShadowTargets(scene, renderer);
  }

  /**
   * Describe retained light targets and required native shadow factory bounds.
   * Hidden and noncasting lights keep their actual retained map/blur rows. An
   * enabled caster whose next factory differs also supplies a distinct planned
   * row; this conservative phase union is neither an observed GLuint count nor
   * a claim that every retained and planned attachment is simultaneously live.
   * Supply the scene's effective policy before configuring its render pass,
   * null for a pass that draws no shadow map; omitted, the host's current
   * shadow-map state selects the native VSM or PCF allocator family. The
   * Engine's shadow profile remains the single policy owner.
   * Caller scope and light keys identify distinct retained light-owned slots;
   * include each scope once when assembling a context's renderTargets closure.
   */
  export function readTextureTargets(
    scope: string,
    renderer: IAutoMovieRenderShadowTextureHost,
    lights: ReadonlyMap<string, THREE.Light>,
    effectiveShadows?: IAutoMovieSceneShadows | null,
  ): IAutoMovieRenderTextureTarget[] {
    return readSceneShadowTextureTargets(
      scope,
      renderer,
      lights,
      effectiveShadows,
    );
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
   * receive, each material by its own coverage: glass and veils stop the share
   * of light their opacity and transmission leave, a mask cuts, and a glow stops
   * none. The standable
   * surfaces that `AutoMovieRenderSceneSpace.buildObject` builds stay out of
   * shadows wherever they hang and whatever they are called: they are open
   * patches for structural guides and optional flat color. They neither cast nor receive. A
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
    applyShadowParticipation(root);
  }

  /**
   * Compare the shadow casters of a scene with the filter it is drawn with.
   *
   * A light whose kind has no shadow under the filter, such as a point light
   * under VSM, is drawn without one. That stands as a fault on the light, which
   * every inspection of the placed scene lists. Null is a scene without shadows.
   */
  export function assertProfile(
    scene: THREE.Scene,
    shadows: IAutoMovieSceneShadows | null,
  ): void {
    nameUndrawnShadows(scene, shadows);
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
    invalidateShadowPrograms(scene);
  }
}
