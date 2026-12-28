import type * as THREE from "three";

import type { IImageProxy } from "./IImageProxy";

/**
 * Inspect a scene for objects with an attached cost-bounded baked image proxy
 * (`userData.automovieImageProxy`), validate each against `camera` and `pass`,
 * and return scoped visibility overrides substituting the proxy strictly for
 * admitted beauty draws (#8764).
 *
 * Non-beauty passes (`structural`, `shadow`, `probe`, `reflection`, `mask`,
 * `flow`, `collision`, `exchange`) and unsupported views always return zero
 * overrides so exact original geometry is drawn untouched.
 */
export function collectImageProxyOverrides(
  scene: THREE.Object3D,
  camera: THREE.Camera,
  pass: IImageProxy.PassKind,
): readonly {
  readonly object: THREE.Object3D;
  readonly visible: boolean;
}[] {
  const overrides: {
    readonly object: THREE.Object3D;
    readonly visible: boolean;
  }[] = [];
  const visited: Set<IImageProxy> = new Set();

  scene.traverse((object: THREE.Object3D): void => {
    const proxy: IImageProxy | undefined = object.userData.automovieImageProxy as
      | IImageProxy
      | undefined;
    if (proxy === undefined || visited.has(proxy)) return;
    visited.add(proxy);
    if (!object.visible) return;
    const decision: IImageProxy.IRuntimeDecision = proxy.evaluateForView(
      camera,
      pass,
    );
    if (decision.useProxy && proxy.proxyMesh !== null) {
      overrides.push({ object, visible: false });
      overrides.push({ object: proxy.proxyMesh, visible: true });
    }
  });

  return overrides;
}
