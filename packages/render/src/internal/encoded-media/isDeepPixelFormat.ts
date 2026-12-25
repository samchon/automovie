/**
 * True when an FFmpeg pixel format stores more than 8 bits per colour sample
 * (such as 10-bit `yuv420p10le`, `yuv422p10le`, or 12-bit `yuv420p12le`).
 */
export function isDeepPixelFormat(pixelFormat: string): boolean {
  return /(?:9|1\d)(?:le|be)$/u.test(pixelFormat);
}
