import * as THREE from "three";

import { isMesh } from "../three-kinds/isMesh";
import type { IShadowRole } from "./IShadowRole";
import { SHADOW_ROLES } from "./SHADOW_ROLES";
import { bindShadowMask } from "./bindShadowMask";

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
 * receive, each material by its own coverage: glass and veils stop the share of
 * light their opacity and transmission leave, and a glow stops none. A builder
 * of anything else fixes its role in {@link SHADOW_ROLES}. The standable
 * surfaces of a space are open patches for structural guides and optional flat
 * color. They neither cast nor receive. A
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
export function applyShadowParticipation(root: THREE.Object3D): void {
  root.traverse((object: THREE.Object3D<THREE.Object3DEventMap>): void => {
    // `isMesh` covers `SkinnedMesh` and `InstancedMesh`, which is what makes a
    // compact population of several thousand members participate as one object
    // rather than not at all.
    if (!isMesh(object)) return;
    const role: IShadowRole | undefined = SHADOW_ROLES.get(object);
    object.castShadow = role?.cast ?? true;
    object.receiveShadow = role?.receive ?? true;
    bindShadowMask(object);
  });
}
