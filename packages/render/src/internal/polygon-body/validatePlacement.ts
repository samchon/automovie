import type { IAutoMovieRenderFigureBonePlacement } from "../../scene/skeletal/IAutoMovieRenderFigureBonePlacement";

/** Check named placement components using the drawing's squared-quaternion tolerance. */
export function validatePlacement(
  placement: IAutoMovieRenderFigureBonePlacement,
): void {
  const p: IAutoMovieRenderFigureBonePlacement["position"] = placement.position;
  const q: IAutoMovieRenderFigureBonePlacement["rotation"] = placement.rotation;
  if (
    typeof p?.x !== "number" || typeof p?.y !== "number" || typeof p?.z !== "number" ||
    typeof q?.x !== "number" || typeof q?.y !== "number" ||
    typeof q?.z !== "number" || typeof q?.w !== "number" ||
    Math.abs(q.x * q.x + q.y * q.y + q.z * q.z + q.w * q.w - 1) > 1e-6
  )
    throw new Error(`Invalid or duplicate polygon placement: ${placement.bone}`);
}
