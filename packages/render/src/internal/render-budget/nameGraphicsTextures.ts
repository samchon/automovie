import * as THREE from "three";

import { nameDrawnObject } from "./nameDrawnObject";

/**
 * Name the WebGL textures of a scene by the objects, inputs and lights that
 * read them, through whatever uniforms their materials were compiled with.
 *
 * A texture that nothing here reads stays without a name; the sum of the
 * memory does not depend on the names.
 */
export function nameGraphicsTextures(
  properties: Pick<THREE.WebGLRenderer["properties"], "get">,
  scene: THREE.Scene,
): ReadonlyMap<object, string> {
  const names: Map<object, Set<string>> = new Map();
  function name(texture: unknown, text: string): void {
    if (!(texture instanceof THREE.Texture)) return;
    const handle: object | undefined = (
      properties.get(texture) as { __webglTexture?: object }
    ).__webglTexture;
    if (handle === undefined) return;
    const known: Set<string> | undefined = names.get(handle);
    if (known === undefined) names.set(handle, new Set([text]));
    else known.add(text);
  }
  name(scene.background, "background");
  name(scene.environment, "environment");
  scene.traverse((object: THREE.Object3D): void => {
    const path: string = nameDrawnObject(scene, object);
    const { material, shadow } = object as THREE.Object3D & {
      material?: THREE.Material | THREE.Material[];
      shadow?: THREE.LightShadow;
    };
    name(shadow?.map?.texture, `${path} shadow`);
    name(shadow?.map?.depthTexture, `${path} shadow`);
    name(shadow?.mapPass?.texture, `${path} shadow`);
    if (material === undefined) return;
    for (const one of Array.isArray(material) ? material : [material]) {
      for (const [input, value] of Object.entries(one))
        name(value, `${path} ${input}`);
      const { uniforms } = properties.get(one) as {
        uniforms?: Readonly<Record<string, { value: unknown }>>;
      };
      for (const [input, uniform] of Object.entries(uniforms ?? {}))
        name(uniform.value, `${path} ${input}`);
    }
  });
  return new Map(
    [...names].map(([handle, texts]): [object, string] => [
      handle,
      [...texts].join(", "),
    ]),
  );
}
