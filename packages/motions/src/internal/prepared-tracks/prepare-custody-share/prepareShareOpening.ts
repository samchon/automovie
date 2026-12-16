import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import type { IHumanLimbKey } from "../IHumanLimbKey";
import type { IHumanLimbTrackKeys } from "../IHumanLimbTrackKeys";
import type { prepareFitHumanLimbKey } from "../prepareFitHumanLimbKey";
import type { prepareHumanLimbTrackResult } from "../prepareHumanLimbTrackResult";
import { guardShareOpening } from "./guardShareOpening";

/**
 * The simultaneous approach starts at the entered wrist on every trial.
 * Retain one independent seed per arm for this preparation only. All later
 * keys, including the grasp, still use the new posture and grip. A straight
 * entry may continue toward a different neighbour on each trial.
 */
export function prepareShareOpening(
  body: IAutoMovieMotionHumanBody,
): NonNullable<Parameters<typeof prepareHumanLimbTrackResult>[1]> {
  type Fit = ReturnType<typeof prepareFitHumanLimbKey>;
  interface IEntry {
    readonly key: IHumanLimbKey;
    readonly input: string;
    readonly unchanged: () => boolean;
    readonly result: ReturnType<Fit>;
  }
  const arms: Partial<Record<"leftArm" | "rightArm", IEntry>> = {};
  return (track: IHumanLimbTrackKeys, fit: Fit): ReturnType<Fit> => {
    const { limb, input }: IHumanLimbTrackKeys = track;
    const key: IHumanLimbKey = track.keys[0]!;
    if (track.body !== body || (limb !== "leftArm" && limb !== "rightArm") ||
        input === undefined || track.keys.length < 2 || track.wristAngles === true)
      return fit(key, 0);
    const prior: IEntry | undefined = arms[limb];
    if (prior !== undefined)
      return key === prior.key && input === prior.input && prior.unchanged()
        ? prior.result
        : fit(key, 0);
    const unchanged: (() => boolean) | undefined = guardShareOpening(key);
    const result: ReturnType<Fit> = fit(key, 0);
    if (unchanged !== undefined && result.success &&
        result.value.continueSwivel === undefined && result.value.continueShin === undefined &&
        !result.warnings?.length && unchanged())
      arms[limb] = { key, input, unchanged, result };
    return result;
  };
}
