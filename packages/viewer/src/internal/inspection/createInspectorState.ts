import type { IAutoMovieViewerInspectorState } from "../../inspector/IAutoMovieViewerInspectorState";
import { readInspectorAddress } from "./readInspectorAddress";
import { reduceInspectorState } from "./reduceInspectorState";

/**
 * Read the inspector's first state from an address, keeping the default
 * request with the refusal when the address is invalid.
 *
 * @param text Query text, with or without its leading `?`.
 * @returns The initial inspector state.
 */
export function createInspectorState(
  text: string,
): IAutoMovieViewerInspectorState {
  return reduceInspectorState(
    { request: readInspectorAddress(""), error: null },
    { type: "text", text },
  );
}
