import type { Object3D } from "three";

import type { IAutoMovieRenderObservePlacedSceneCheck } from "../../scene/inspection/IAutoMovieRenderObservePlacedSceneCheck";
import type { IAutoMovieRenderSelectPlacedChecksSupportPhase } from "../../scene/inspection/IAutoMovieRenderSelectPlacedChecksSupportPhase";
import { resolveContactMeshes } from "./resolveContactMeshes";

/**
 * Bind shallow contact to every displayed mesh pair owned by a support or grip
 * window on the active film clock range.
 */
export function bindContactAllowances(
  scene: Object3D,
  window: Pick<IAutoMovieRenderSelectPlacedChecksSupportPhase, "from" | "to" | "contactParts">,
  bound: readonly [Object3D, Object3D],
): IAutoMovieRenderObservePlacedSceneCheck.IContactAllowance[] {
  const firstJoints: readonly string[] | undefined = window.contactParts?.firstJoints;
  const secondJoints: readonly string[] | undefined = window.contactParts?.secondJoints;
  const firsts = resolveContactMeshes(
    scene,
    window.contactParts?.first,
    bound[0],
    firstJoints,
  );
  if (firsts.length === 0) return [];
  const seconds = resolveContactMeshes(
    scene,
    window.contactParts?.second,
    bound[1],
    secondJoints,
  );
  if (seconds.length === 0) return [];
  const out: IAutoMovieRenderObservePlacedSceneCheck.IContactAllowance[] = [];
  for (const first of firsts)
    for (const second of seconds) {
      if (first === second) continue;
      out.push({
        first,
        second,
        startSeconds: window.from,
        endSeconds: window.to,
        maxPenetration: 0.015,
        ...(firstJoints === undefined ? {} : { firstJoints }),
        ...(secondJoints === undefined ? {} : { secondJoints }),
      });
    }
  return out;
}
