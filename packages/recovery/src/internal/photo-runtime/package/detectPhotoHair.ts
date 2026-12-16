import { getGlobalLiteRtPromise, loadAndCompile, loadLiteRt, Tensor } from "@litertjs/core";

import type { IPhotoHairResult } from "../../../photo/runtime/structures/IPhotoHairResult";
import { HAIR_MODEL } from "../photo-hair/HAIR_MODEL";
import { hairCategories, hairTensor } from "../photo-hair/hairTensor";
import { readPhotoHair } from "../photo-hair/readPhotoHair";
import { verifyPhotoModelFile } from "../photo-model/verifyPhotoModelFile";

/** Read one still with the page's single-thread LiteRT runtime. */
export async function detectPhotoHair(
  data: ImageData,
  directory: URL,
  signal?: AbortSignal,
): Promise<IPhotoHairResult> {
  const response: Response = await fetch(new URL(HAIR_MODEL.name, directory), { redirect: "error", signal });
  if (!response.ok) throw new Error("Hair model unavailable");
  const bytes: ArrayBuffer = await response.arrayBuffer();
  if (!await verifyPhotoModelFile(HAIR_MODEL, bytes)) throw new Error("Unexpected hair model");
  signal?.throwIfAborted();
  await (getGlobalLiteRtPromise() ?? loadLiteRt(directory.href, { threads: false }));
  signal?.throwIfAborted();
  const model = await loadAndCompile(new Uint8Array(bytes));
  let input: Tensor | undefined;
  const outputs: Tensor[] = [];
  try {
    signal?.throwIfAborted();
    input = Tensor.fromTypedArray(hairTensor(data.data), [1, 512, 512, 4]);
    outputs.push(...await model.run(input));
    signal?.throwIfAborted();
    const output: Tensor | undefined = outputs[0];
    if (outputs.length !== 1 || !output || output.shape.join() !== "1,512,512,2")
      throw new Error("Unexpected hair mask");
    const scores = output.toTypedArray();
    if (!(scores instanceof Float32Array)) throw new Error("Unexpected hair scores");
    const mask: Uint8Array = hairCategories(scores);
    return { reading: readPhotoHair(data, mask), mask };
  } finally {
    for (const output of outputs) output.delete();
    input?.delete();
    model.delete();
  }
}
