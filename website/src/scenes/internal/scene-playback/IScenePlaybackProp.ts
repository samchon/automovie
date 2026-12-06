import type { IScenePropBinding } from "./IScenePropBinding";

/** A drawn prop's bound targets and timed practical lights. */
export interface IScenePlaybackProp {
  /** Its frame first, then each articulated part the model draws. */
  bindings: IScenePropBinding[];

  /** Each practical light's setter for a film second. */
  lights: ((seconds: number) => void)[];
}
