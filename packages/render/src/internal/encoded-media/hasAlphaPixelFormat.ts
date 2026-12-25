/** True when a pixel format carries an alpha channel (e.g. `yuva444p10le`, `rgba`). */
export function hasAlphaPixelFormat(pixelFormat: string): boolean {
  return /^(?:yuva|rgba|bgra|argb|abgr|gbrap|ya)/u.test(pixelFormat);
}
