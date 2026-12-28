import type { IAutoMovieSceneEnvironment } from "@automovie/interface";
import * as THREE from "three";

import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import type { IImageProxy } from "./IImageProxy";

/**
 * Inspect a scene for objects with an attached cost-bounded baked image proxy
 * (`userData.automovieImageProxy`), validate each against `camera`, `pass`,
 * live scene lighting/environment state, and pass shadow/panorama flags, and
 * return scoped visibility overrides substituting the proxy strictly for
 * admitted beauty draws (#8764).
 *
 * Non-beauty passes, panorama cube faces, active shadow-caster passes and any
 * live lighting/environment change retain exact original geometry.
 */
export function collectImageProxyOverrides(
  scene: THREE.Object3D,
  camera: THREE.Camera,
  pass: IImageProxy.PassKind,
  options?: {
    readonly shadowsActive?: boolean;
    readonly panorama?: boolean;
    readonly environment?: IAutoMovieSceneEnvironment | null;
  },
): readonly {
  readonly object: THREE.Object3D;
  readonly visible: boolean;
}[] {
  const overrides: {
    readonly object: THREE.Object3D;
    readonly visible: boolean;
  }[] = [];
  const visited: Set<IImageProxy> = new Set();
  let sceneLightingDigest: string | undefined;

  scene.traverseVisible((object: THREE.Object3D): void => {
    const proxy: IImageProxy | undefined = object.userData.automovieImageProxy as
      | IImageProxy
      | undefined;
    if (proxy === undefined || visited.has(proxy)) return;
    visited.add(proxy);
    if (sceneLightingDigest === undefined) {
      sceneLightingDigest = computeSceneLightingDigest(
        scene,
        options?.environment,
      );
    }
    const decision: IImageProxy.IRuntimeDecision = proxy.evaluateForView(
      camera,
      pass,
      {
        ...(options?.shadowsActive === undefined
          ? {}
          : { shadowsActive: options.shadowsActive }),
        ...(options?.panorama === undefined
          ? {}
          : { panorama: options.panorama }),
        sceneLightingDigest,
      },
    );
    if (decision.useProxy && proxy.proxyMesh !== null) {
      overrides.push({ object, visible: false });
      overrides.push({ object: proxy.proxyMesh, visible: true });
    }
  });

  return overrides;
}

function computeSceneLightingDigest(
  scene: THREE.Object3D,
  environment?: IAutoMovieSceneEnvironment | null,
): string {
  const tokens: string[] = [];
  if (scene instanceof THREE.Scene) {
    tokens.push(
      `senv:${scene.environment?.uuid ?? "none"}:${scene.environmentIntensity}`,
    );
  }
  if (environment !== undefined && environment !== null) {
    tokens.push(
      `renv:${environment.image ?? "none"}:${environment.intensity}:${environment.rotationDeg}:${environment.exposure}`,
    );
  }
  const pos: THREE.Vector3 = new THREE.Vector3();
  const targetPos: THREE.Vector3 = new THREE.Vector3();
  scene.traverseVisible((node: THREE.Object3D): void => {
    if (!(node instanceof THREE.Light)) return;
    updateWorldPlacement(node);
    pos.setFromMatrixPosition(node.matrixWorld);
    let extra: string = "";
    if (node instanceof THREE.HemisphereLight) {
      extra = `:g=${node.groundColor.getHexString()}`;
    } else if (node instanceof THREE.DirectionalLight) {
      updateWorldPlacement(node.target);
      targetPos.setFromMatrixPosition(node.target.matrixWorld);
      extra = `:t=${targetPos.x.toFixed(3)},${targetPos.y.toFixed(3)},${targetPos.z.toFixed(3)}`;
    } else if (node instanceof THREE.SpotLight) {
      updateWorldPlacement(node.target);
      targetPos.setFromMatrixPosition(node.target.matrixWorld);
      extra = `:t=${targetPos.x.toFixed(3)},${targetPos.y.toFixed(3)},${targetPos.z.toFixed(3)}:a=${node.angle.toFixed(4)}:p=${node.penumbra.toFixed(4)}:d=${node.distance}:${node.decay}`;
    } else if (node instanceof THREE.PointLight) {
      extra = `:d=${node.distance}:${node.decay}`;
    }
    tokens.push(
      `l:${node.type}:${node.color.getHexString()}:${node.intensity}:${pos.x.toFixed(3)},${pos.y.toFixed(3)},${pos.z.toFixed(3)}${extra}`,
    );
  });
  return tokens.join("|");
}
