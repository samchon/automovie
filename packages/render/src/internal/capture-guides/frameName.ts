/** Name one frame in an FFmpeg image sequence. */
export function frameName(
  index: number,
  ext: string = "png",
  pad: number = 5,
): string {
  return `frame_${String(index).padStart(pad, "0")}.${ext}`;
}
