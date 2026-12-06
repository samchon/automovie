import { inspectionCameraSettings } from "./inspectionCameraSettings";

/**
 * Whether two recorded camera texts draw the same picture: equal texts, or two
 * recorded cameras whose picture-deciding settings agree whatever view text
 * named them.
 */
export function sameResolvedCamera(earlier: string, current: string): boolean {
  if (earlier === current) return true;
  const settings: string | null = inspectionCameraSettings(earlier);
  return settings !== null && settings === inspectionCameraSettings(current);
}
