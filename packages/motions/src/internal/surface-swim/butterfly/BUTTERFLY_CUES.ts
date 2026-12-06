import type { IButterflyCue } from "./IButterflyCue";
import { KEYS } from "./KEYS";

/** The named arm and kick phase starts, in seconds inside one cycle. */
export const BUTTERFLY_CUES: readonly IButterflyCue[] = KEYS.flatMap(
  ({ cue, time }) => (cue === undefined ? [] : [{ name: cue, time }]),
);
