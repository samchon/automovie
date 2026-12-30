import type { AutoMoviePhysicsCordMechanics } from "../../services/AutoMoviePhysicsCordMechanics";

/** Preserve both free ends when the span between holds must be lengthened. */
export function fitCordLength({
  length,
  before,
  after,
  apart,
  stretchable,
}: AutoMoviePhysicsCordMechanics.IFitLengthProps): AutoMoviePhysicsCordMechanics.IFit {
  if (
    !(length >= 0) || length === Infinity ||
    !(before >= 0) || before === Infinity ||
    !(after >= 0) || after === Infinity ||
    !(apart >= 0) || apart === Infinity
  )
    throw new RangeError("Cord lengths and anchor separation must be finite and nonnegative.");
  const left: number = length - before - after;
  const short: boolean = left <= 0 ||
    (!stretchable &&
    left < apart * (1 -
    ROUNDING));
  const whole: number = short ? before + apart + after : length;
  if (!(whole < Infinity))
    throw new RangeError("Fitted cord length overflows binary64.");
  return {
    short,
    left,
    free: short ? apart : left,
    whole,
  };
}

/** Relative allowance for rounding the separation of transformed anchors, 1 nm per metre. */
const ROUNDING: number = 1e-9;
