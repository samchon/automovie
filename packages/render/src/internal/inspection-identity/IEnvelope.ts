import type { IAutoMovieRenderObservePlacedSceneCheck } from "../../scene/inspection/IAutoMovieRenderObservePlacedSceneCheck";

/** The fields a placed check's finding carries from its declaration. */
export type IEnvelope = Pick<IAutoMovieRenderObservePlacedSceneCheck, "key" | "required" | "paths" | "observedContact">;
