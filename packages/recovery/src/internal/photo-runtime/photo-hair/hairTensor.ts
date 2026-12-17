export { hairCategories } from "./hairCategories";

/**
 * HairSegmenter v1 takes RGB in [0, 1]. The fourth channel is the previous
 * mask, zero for each independent still. See Google's ImageSegmenter graph
 * https://github.com/google-ai-edge/mediapipe/blob/master/mediapipe/tasks/cc/vision/image_segmenter/image_segmenter_graph.cc
 * and https://huggingface.co/litert-community/MediaPipe-ImageSegmenter-Hair .
 */
export function hairTensor(pixels: Uint8ClampedArray): Float32Array {
  const input = new Float32Array(pixels.length);
  for (let i = 0; i < pixels.length; i += 4)
    for (let c = 0; c < 3; ++c) input[i + c] = pixels[i + c]! / 255;
  return input;
}
