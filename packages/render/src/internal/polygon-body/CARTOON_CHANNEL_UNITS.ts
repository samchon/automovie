import type { AutoMovieFacialControlChannel } from "@automovie/interface";

import type { ICartoonChannelUnit } from "./ICartoonChannelUnit";

/** State the action one channel moves, and against it when `sign` is -1. */
function moves(
  unit: ICartoonChannelUnit["unit"],
  side: ICartoonChannelUnit["side"],
  sign: ICartoonChannelUnit["sign"] = 1,
): ICartoonChannelUnit {
  return { unit, side, sign };
}

/**
 * The facial channels the cartoon has a mark for, with the FACS action of the
 * same movement.
 *
 * Apple describes each channel by the movement it makes
 * (https://developer.apple.com/documentation/arkit/arfaceanchor/blendshapelocation)
 * and assigns no action unit, so a row pairs that movement with the FACS action
 * that names it. `mouthClose` closes the lips whatever the jaw does, so it
 * takes back what `jawOpen` parts. A channel without a row has no mark.
 */
export const CARTOON_CHANNEL_UNITS: Readonly<
  Partial<Record<AutoMovieFacialControlChannel, ICartoonChannelUnit>>
> = {
  browInnerUp: moves("innerBrowRaiser", "both"),
  browInnerUpLeft: moves("innerBrowRaiser", "left"),
  browInnerUpRight: moves("innerBrowRaiser", "right"),
  browOuterUpLeft: moves("outerBrowRaiser", "left"),
  browOuterUpRight: moves("outerBrowRaiser", "right"),
  browDownLeft: moves("browLowerer", "left"),
  browDownRight: moves("browLowerer", "right"),
  eyeWideLeft: moves("upperLidRaiser", "left"),
  eyeWideRight: moves("upperLidRaiser", "right"),
  cheekSquintLeft: moves("cheekRaiser", "left"),
  cheekSquintRight: moves("cheekRaiser", "right"),
  eyeSquintLeft: moves("lidTightener", "left"),
  eyeSquintRight: moves("lidTightener", "right"),
  eyeDroopLeft: moves("lidDroop", "left"),
  eyeDroopRight: moves("lidDroop", "right"),
  eyeBlinkLeft: moves("eyesClosed", "left"),
  eyeBlinkRight: moves("eyesClosed", "right"),
  mouthSmileLeft: moves("lipCornerPuller", "left"),
  mouthSmileRight: moves("lipCornerPuller", "right"),
  mouthFrownLeft: moves("lipCornerDepressor", "left"),
  mouthFrownRight: moves("lipCornerDepressor", "right"),
  mouthStretchLeft: moves("lipStretcher", "left"),
  mouthStretchRight: moves("lipStretcher", "right"),
  mouthPressLeft: moves("lipPressor", "left"),
  mouthPressRight: moves("lipPressor", "right"),
  jawOpen: moves("jawDrop", "both"),
  mouthClose: moves("jawDrop", "both", -1),
};
