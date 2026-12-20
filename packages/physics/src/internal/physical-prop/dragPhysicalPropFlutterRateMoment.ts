import {
  AutoMovieGeometryBinary64Operations,
} from "@automovie/geometry";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/** Integrate the local pressure torque over a unit half-chord. */
export function dragPhysicalPropFlutterRateMoment(
  normalSpeed: number,
  tipSpeed: number,
): number {
  const magnitude: number = Math.abs(normalSpeed);
  if (magnitude >= Math.abs(tipSpeed)) return (4 / 3) * magnitude * tipSpeed;
  // The local normal velocity changes sign inside the chord. Split at
  // that zero and integrate s |normalSpeed + tipSpeed*s| (normalSpeed + tipSpeed*s).
  const ratio: number = normalSpeed / tipSpeed;
  return tipSpeed *
    Math.abs(tipSpeed) *
    (0.5 + ratio ** 2 -
    powBinary64(ratio, 4) / 6);
}
