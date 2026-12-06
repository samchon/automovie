/** The ordinal fallback and an explicit absolute index address the same FFmpeg input. */
export function videoStreamMap(streamIndex: number | undefined): string {
  if (streamIndex === undefined) return "0:v:0";
  if (streamIndex < 0)
    throw new Error(`A capture video stream index ${streamIndex} is negative`);
  return `0:${streamIndex}`;
}
