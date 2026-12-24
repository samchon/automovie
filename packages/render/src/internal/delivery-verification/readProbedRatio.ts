/** Read a positive ratio as FFprobe writes it, `n/d`, or null for any other text. */
export function readProbedRatio(
  text: string | undefined,
): readonly [numerator: bigint, denominator: bigint] | null {
  const match: RegExpExecArray | null = /^(\d+)\/(\d+)$/u.exec(text ?? "");
  if (match === null) return null;
  const numerator: bigint = BigInt(match[1]!);
  const denominator: bigint = BigInt(match[2]!);
  return numerator > 0n && denominator > 0n ? [numerator, denominator] : null;
}
