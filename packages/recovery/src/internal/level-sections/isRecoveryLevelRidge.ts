import { keyRecoveryMeshEdge } from "../mesh-topology/keyRecoveryMeshEdge";
import type { IRecoveryLevelContour } from "./IRecoveryLevelContour";

/**
 * Whether a cut curve runs back along itself everywhere, as at the ridge of a
 * roof. It has a length, but no area.
 */
export function isRecoveryLevelRidge(contour: IRecoveryLevelContour): boolean {
  if (!contour.closed || contour.nodes.length < 2) return false;
  const runs: Map<number, number> = new Map();
  contour.nodes.forEach((node: number, i: number): void => {
    const next: number = contour.nodes[(i + 1) % contour.nodes.length]!;
    const key: number = keyRecoveryMeshEdge(node, next);
    runs.set(key, (runs.get(key) ?? 0) + (node < next ? 1 : -1));
  });
  return [...runs.values()].every((run: number): boolean => run === 0);
}
