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

/** Hair wins only where the hair score exceeds the background score. */
export function hairCategories(scores: Float32Array): Uint8Array {
  const mask = new Uint8Array(scores.length / 2);
  for (let i = 0; i < mask.length; ++i) {
    const background = scores[2 * i]!;
    const hair = scores[2 * i + 1]!;
    if (!Number.isFinite(hair) || !Number.isFinite(background))
      throw new Error("Non-finite hair scores");
    if (hair > background) mask[i] = 1;
  }
  return mask;
}
