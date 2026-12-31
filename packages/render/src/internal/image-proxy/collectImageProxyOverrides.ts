import type { IAutoMovieSceneEnvironment } from "@automovie/interface";
import * as THREE from "three";

import { SCENE_CARTOONS } from "../cartoon-drawing/SCENE_CARTOONS";
import { readMaterialShaderPatches } from "../material-textures/readMaterialShaderPatches";
import type { ICertifiedModelLod } from "../model-lod/ICertifiedModelLod";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import { isDrawn } from "../three-kinds/isDrawn";
import { readSceneMedia } from "../volumetric-lighting/readSceneMedia";
import type { IImageProxy } from "./IImageProxy";
import { prepareProxyNeighbors } from "./prepareProxyNeighbors";

/**
 * Inspect a scene for objects with an attached cost-bounded baked image proxy
 * (`userData.automovieImageProxy`), validate each against `camera`, `pass`,
 * live scene lighting/environment state, and pass shadow/panorama flags, and
 * return scoped visibility overrides substituting the proxy strictly for
 * admitted beauty draws (#8764).
 *
 * Non-beauty passes, panorama cube faces, active shadow-caster passes and any
 * live lighting/environment change retain exact original geometry. So do a scene with
 * haze, fog, a cartoon style or an override material, an object that takes the film's
 * indirect light and an object that another surface may reach.
 *
 * The bake of a proxy and its release at another light depend on the draws before it.
 * A film draws each frame by itself, so its draws take detail tiers and no proxies.
 */
export function collectImageProxyOverrides(
  scene: THREE.Object3D,
  camera: THREE.Camera,
  pass: IImageProxy.PassKind,
  options?: {
    readonly shadowsActive?: boolean;
    readonly panorama?: boolean;
    readonly environment?: IAutoMovieSceneEnvironment | null;
    readonly viewport?: ICertifiedModelLod.IViewport | null;
  },
): readonly {
  readonly object: THREE.Object3D;
  readonly visible: boolean;
}[] {
  const overrides: {
    readonly object: THREE.Object3D;
    readonly visible: boolean;
  }[] = [];
  if (scene instanceof THREE.Scene && refusesPictures(scene)) return overrides;
  const visited: Set<IImageProxy> = new Set();
  const reached: ReturnType<typeof prepareProxyNeighbors> =
    prepareProxyNeighbors(scene, camera);
  let sceneLightingDigest: string | undefined;

  scene.traverseVisible((object: THREE.Object3D): void => {
    const proxy: IImageProxy | undefined = object.userData.automovieImageProxy as
      | IImageProxy
      | undefined;
    if (proxy === undefined || visited.has(proxy)) return;
    visited.add(proxy);
    if (takesIndirectLight(object)) return;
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
        viewport: options?.viewport ?? null,
        reached,
      },
    );
    if (decision.useProxy && proxy.proxyMesh !== null) {
      overrides.push({ object, visible: false });
      overrides.push({ object: proxy.proxyMesh, visible: true });
    }
  });

  return overrides;
}

/**
 * Whether the scene is drawn by something that a baked picture does not answer: haze and
 * fog read the depth behind each pixel, a cartoon its edges and one override material its
 * whole surface.
 */
function refusesPictures(scene: THREE.Scene): boolean {
  return (
    scene.fog !== null ||
    scene.overrideMaterial !== null ||
    SCENE_CARTOONS.has(scene) ||
    readSceneMedia(scene).length !== 0
  );
}

/** Whether the film's probes or occlusion light the object now, which the bake leaves out. */
function takesIndirectLight(object: THREE.Object3D): boolean {
  let takes: boolean = false;
  object.traverseVisible((child: THREE.Object3D): void => {
    if (takes || !isDrawn(child)) return;
    takes = [child.material].flat().some((material: THREE.Material): boolean =>
      readMaterialShaderPatches(material).some(
        ({ uniforms }): boolean =>
          uniforms?.uFilmProbesOn?.value === 1 ||
          uniforms?.uFilmOcclusionOn?.value === 1,
      ),
    );
  });
  return takes;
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
    const cast: string = node.castShadow ? "1" : "0";
    let extra: string = "";
    if (node instanceof THREE.HemisphereLight) {
      extra = `:g=${node.groundColor.getHexString()}`;
    } else if (node instanceof THREE.DirectionalLight) {
      updateWorldPlacement(node.target);
      targetPos.setFromMatrixPosition(node.target.matrixWorld);
      extra = `:t=${targetPos.x},${targetPos.y},${targetPos.z}`;
    } else if (node instanceof THREE.SpotLight) {
      updateWorldPlacement(node.target);
      targetPos.setFromMatrixPosition(node.target.matrixWorld);
      extra = `:t=${targetPos.x},${targetPos.y},${targetPos.z}:a=${node.angle}:p=${node.penumbra}:d=${node.distance}:${node.decay}`;
    } else if (node instanceof THREE.PointLight) {
      extra = `:d=${node.distance}:${node.decay}`;
    }
    tokens.push(
      `l:${node.type}:${node.color.getHexString()}:${node.intensity}:cs=${cast}:p=${pos.x},${pos.y},${pos.z}${extra}`,
    );
  });
  return tokens.join("|");
}
