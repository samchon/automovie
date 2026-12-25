import type { IAutoMovieRenderObservePlacedSceneCheck } from "../../scene/inspection/IAutoMovieRenderObservePlacedSceneCheck";
import type { IAutoMovieRenderSelectPlacedChecksProps } from "../../scene/inspection/IAutoMovieRenderSelectPlacedChecksProps";
import { trackChecks } from "./trackChecks";

/**
 * Select the continuity checks of the declared tracks at the current placement.
 *
 * Use both shot clocks across the previous output boundary. Leave invalid
 * endpoint records to their own check. Selection does not depend on read order.
 */
export function selectPlacedChecks(
  props: IAutoMovieRenderSelectPlacedChecksProps,
): IAutoMovieRenderObservePlacedSceneCheck[] {
  return props.continuity === undefined
    ? []
    : trackChecks(props, props.continuity);
}
