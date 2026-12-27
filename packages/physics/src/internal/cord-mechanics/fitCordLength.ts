import type { AutoMoviePhysicsCordMechanics } from "../../services/AutoMoviePhysicsCordMechanics";

/** Preserve both free ends when the span between holds must be lengthened. */
export function fitCordLength({
  length,
  before,
  after,
  apart,
  stretchable,
}: AutoMoviePhysicsCordMechanics.IFitLengthProps): AutoMoviePhysicsCordMechanics.IFit {
  const left: number = length - before - after;
  const short: boolean = left <= 0 ||
    (!stretchable &&
    left < apart * (1 -
    ROUNDING));
  return {
    short,
    left,
    free: short ? apart : left,
    whole: short ? before + apart + after : length,
  };
}

/** Relative allowance for rounding the separation of transformed anchors, 1 nm per metre. */
const ROUNDING: number = 1e-9;
