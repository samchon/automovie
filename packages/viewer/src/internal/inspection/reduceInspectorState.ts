import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";
import { AutoMovieRenderCapture } from "@automovie/render";

import type { IAutoMovieViewerInspectorAction } from "../../inspector/IAutoMovieViewerInspectorAction";
import type { IAutoMovieViewerInspectorState } from "../../inspector/IAutoMovieViewerInspectorState";
import { applyInspectorEdits } from "./applyInspectorEdits";
import { lowerInspectorAction } from "./lowerInspectorAction";
import { messageOfInspectorError } from "./messageOfInspectorError";
import { readInspectorAddress } from "./readInspectorAddress";

/**
 * Apply one inspector action to the request it edits.
 *
 * Edits change the typed request, and the changed request goes once through the
 * capture grammar, so it holds only what an address can carry. An edit that the
 * grammar refuses keeps the previous request and reports the refusal.
 *
 * @param state Current inspector state.
 * @param action Edit, address text or restored state.
 * @returns The next inspector state.
 */
export function reduceInspectorState(
  state: IAutoMovieViewerInspectorState,
  action: IAutoMovieViewerInspectorAction,
): IAutoMovieViewerInspectorState {
  if (action.type === "restore")
    return { request: action.request, error: action.error };
  if (action.type === "refuse")
    return { request: state.request, error: action.error };
  try {
    return {
      request:
        action.type === "text"
          ? readInspectorAddress(action.text)
          : check(
              applyInspectorEdits(
                state.request,
                lowerInspectorAction(state.request, action),
              ),
            ),
      error: null,
    };
  } catch (error) {
    return { request: state.request, error: messageOfInspectorError(error) };
  }
}

/** The request as an address of it reads. */
function check(
  request: IAutoMovieCapturePlanRequest,
): IAutoMovieCapturePlanRequest {
  return AutoMovieRenderCapture.parsePlanRequest(
    new Map<string, string>(AutoMovieRenderCapture.formatPlanRequest(request)),
  );
}
