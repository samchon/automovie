import type { IAutoMovieRenderObservePlacedSceneCheck } from "../../scene/inspection/IAutoMovieRenderObservePlacedSceneCheck";
import type { IAutoMovieRenderSelectPlacedChecksGripWindow } from "../../scene/inspection/IAutoMovieRenderSelectPlacedChecksGripWindow";
import type { IAutoMovieRenderSelectPlacedChecksProps } from "../../scene/inspection/IAutoMovieRenderSelectPlacedChecksProps";
import type { IAutoMovieRenderSelectPlacedChecksSupportPhase } from "../../scene/inspection/IAutoMovieRenderSelectPlacedChecksSupportPhase";
import { bindContactAllowances } from "./bindContactAllowances";
import { windowContains } from "./windowContains";

/** Read contact ownership at a placed collision instant without evaluating obligations. */
export function selectPlacedContactRoles(
  props: Pick<IAutoMovieRenderSelectPlacedChecksProps, "scene" | "supports" | "grips">,
  seconds: number,
): IAutoMovieRenderObservePlacedSceneCheck.IContactAllowance[] {
  const roles: IAutoMovieRenderObservePlacedSceneCheck.IContactAllowance[] = [];
  for (const { phases } of props.supports ?? []) {
    const phase: IAutoMovieRenderSelectPlacedChecksSupportPhase | undefined =
      phases.find((entry) => windowContains(entry, seconds));
    if (phase === undefined) continue;
    roles.push(
      ...bindContactAllowances(props.scene, phase, [phase.socket, phase.support]),
    );
  }
  for (const { windows } of props.grips ?? []) {
    const window: IAutoMovieRenderSelectPlacedChecksGripWindow | undefined =
      windows.find((entry) => windowContains(entry, seconds));
    if (window === undefined) continue;
    roles.push(
      ...bindContactAllowances(props.scene, window, [window.hand, window.prop]),
    );
  }
  return roles;
}
