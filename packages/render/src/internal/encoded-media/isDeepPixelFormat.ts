/**
 * True when a pixel format stores more than 8 bits per colour sample (such as
 * 10-bit `yuv420p10le`, 12-bit `yuv420p12le`, or 16-bit packed `rgb48le`,
 * `rgba64le`, and `ayuv64le`).
 */
export function isDeepPixelFormat(pixelFormat: string): boolean {
  return /(?:9|1\d|48|64)(?:le|be)$/u.test(pixelFormat);
}
