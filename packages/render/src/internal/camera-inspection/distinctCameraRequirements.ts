import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";

/** The last requirement for a subject path takes effect at its first position. */
export function distinctCameraRequirements(
  targets: readonly AutoMovieRenderInspectionCamera.IObservePlacedRequirement[],
): readonly AutoMovieRenderInspectionCamera.IObservePlacedRequirement[] {
  if (targets.length < 2) return targets;
  const byPath: Map<string, AutoMovieRenderInspectionCamera.IObservePlacedRequirement> = new Map();
  for (const target of targets) byPath.set(target.path, target);
  return byPath.size === targets.length ? targets : [...byPath.values()];
}
