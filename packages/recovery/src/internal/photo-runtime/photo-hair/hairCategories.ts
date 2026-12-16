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
