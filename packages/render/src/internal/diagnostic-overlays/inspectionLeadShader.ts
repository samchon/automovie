import { INSPECTION_DEPTH_LEAD } from "./INSPECTION_DEPTH_LEAD";
import { inspectionPixelShader } from "./inspectionPixelShader";

/**
 * The shader statement that moves a view-space point toward the eye by the
 * depth lead of a mark `width` pixels wide.
 */
export function inspectionLeadShader(
  view: string,
  height: string,
  width: number,
): string {
  const lead: string = (INSPECTION_DEPTH_LEAD * width).toFixed(6);
  return `${view}.xyz -= ( isOrthographic ? vec3( 0.0, 0.0, -1.0 ) : normalize( ${view}.xyz ) ) * ${lead} * ${inspectionPixelShader(view, height)};`;
}
