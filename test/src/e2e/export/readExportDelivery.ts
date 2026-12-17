import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import {
  GLTFLoader,
  type GLTF,
} from "three/examples/jsm/loaders/GLTFLoader.js";

/** Exercise the recipient's own writer on standard mesh, skin and morph channels. */
export async function readExportDelivery(
  uri: string,
  rewrite: boolean,
): Promise<GLTF> {
  const loader = new GLTFLoader();
  const received: GLTF = await loader.loadAsync(uri);
  if (!rewrite) return received;
  received.scene.updateMatrixWorld(true);
  const binary = await new GLTFExporter().parseAsync(received.scene, {
    binary: true,
    animations: received.animations,
  });
  if (!(binary instanceof
    ArrayBuffer))
    throw new Error("Expected a binary glTF delivery");
  return loader.parseAsync(binary, "");
}
