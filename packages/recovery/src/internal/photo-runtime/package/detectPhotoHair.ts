import { setBackend, type Tensor } from "@tensorflow/tfjs-core";

import type { IPhotoHairResult } from "../../../photo/runtime/structures/IPhotoHairResult";
import { HAIR_PLAN } from "../photo-hair/HAIR_PLAN";
import { hairCategories, hairTensor } from "../photo-hair/hairTensor";
import { readPhotoHair } from "../photo-hair/readPhotoHair";
import { verifyPhotoModelFile } from "../photo-model/verifyPhotoModelFile";
import { predictHairScores } from "./predictHairScores";

/** Read one still using the installed float32 model on the worker's CPU. */
export async function detectPhotoHair(
  data: ImageData,
  directory: URL,
): Promise<IPhotoHairResult> {
  const url: URL = new URL(HAIR_PLAN.name, directory);
  url.searchParams.set("sha256", HAIR_PLAN.sha256);
  const response: Response = await fetch(url, {
    mode: "same-origin",
    redirect: "error",
  });
  if (!response.ok) throw new Error("Hair model unavailable");
  const bytes: ArrayBuffer = await response.arrayBuffer();
  if (!await verifyPhotoModelFile(HAIR_PLAN, bytes))
    throw new Error("Unexpected hair model");
  if (!await setBackend("cpu"))
    throw new Error("Hair detector backend unavailable");
  const output: Tensor = predictHairScores(bytes, hairTensor(data.data));
  try {
    if (output.shape.join() !== "1,512,512,2")
      throw new Error("Unexpected hair mask");
    const scores = await output.data();
    if (!(scores instanceof
      Float32Array))
      throw new Error("Unexpected hair scores");
    const mask: Uint8Array = hairCategories(scores);
    return { reading: readPhotoHair(data, mask), mask };
  } finally {
    output.dispose();
  }
}
