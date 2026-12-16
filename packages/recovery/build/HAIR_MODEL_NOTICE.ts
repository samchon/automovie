import { HAIR_MODEL } from "../src/internal/photo-runtime/photo-hair/HAIR_MODEL";

export const HAIR_MODEL_NOTICE: string = [
  "MediaPipe Hair Segmenter by Google under the Apache License 2.0 (LICENSE.txt).",
  "AutoMovie translated the graph to TensorFlow.js operations and reordered its float32 weights.",
  `Original ${HAIR_MODEL.name}: ${HAIR_MODEL.bytes} bytes, SHA-256 ${HAIR_MODEL.sha256}.`,
  "https://huggingface.co/litert-community/MediaPipe-ImageSegmenter-Hair",
].join("\n");
