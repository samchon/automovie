import { loadAndCompile, loadLiteRt, Tensor } from "@litertjs/core";

import { HAIR_MODEL } from "../photo-hair/HAIR_MODEL";
import { hairCategories, hairTensor } from "../photo-hair/hairTensor";
import { readPhotoHair } from "../photo-hair/readPhotoHair";
import { resolvePhotoModelUrl } from "../photo-model/resolvePhotoModelUrl";
import { verifyPhotoModelFile } from "../photo-model/verifyPhotoModelFile";

interface IHairRoot {
  models: string;
}

let root: string = "/models/photo";

/** One still per worker. Its caller terminates the worker on cancellation or delivery. */
self.onmessage = async ({ data }: MessageEvent<ImageData | IHairRoot>): Promise<void> => {
  if ("models" in data) {
    root = data.models;
    return;
  }
  try {
    const url = resolvePhotoModelUrl(root + "/hair", HAIR_MODEL.name, self.location.href);
    if (!url || data.width !== 512 || data.height !== 512) throw new Error("Invalid hair input");
    const response = await fetch(url, { redirect: "error" });
    if (!response.ok) throw new Error("Hair model unavailable");
    const bytes = await response.arrayBuffer();
    if (!await verifyPhotoModelFile(HAIR_MODEL, bytes)) throw new Error("Unexpected hair model");
    const directory = new URL(".", url);
    // The LiteRT loader defaults to the worker chunk's directory after
    // importScripts. Its Module options must point to the static assets.
    // https://emscripten.org/docs/api_reference/module.html#Module.locateFile
    Object.assign(self, { Module: {
      locateFile(name: string): string {
        const asset = new URL(name, directory);
        if (!asset.href.startsWith(directory.href)) throw new Error("Unexpected LiteRT asset");
        return asset.href;
      },
    } });
    await loadLiteRt(directory.href);
    const model = await loadAndCompile(new Uint8Array(bytes));
    const input = Tensor.fromTypedArray(hairTensor(data.data), [1, 512, 512, 4]);
    const outputs: Tensor[] = [];
    try {
      outputs.push(...await model.run(input));
      const output = outputs[0];
      if (outputs.length !== 1 || !output || output.shape.join() !== "1,512,512,2")
        throw new Error("Unexpected hair mask");
      const scores = output.toTypedArray();
      if (!(scores instanceof Float32Array)) throw new Error("Unexpected hair scores");
      const mask = hairCategories(scores);
      self.postMessage({ reading: readPhotoHair(data, mask), mask });
    } finally {
      for (const output of outputs) output.delete();
      input.delete();
      model.delete();
    }
  } catch {
    self.postMessage(null);
  }
};
