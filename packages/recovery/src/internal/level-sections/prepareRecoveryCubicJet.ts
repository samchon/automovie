import { AutoMovieGeometryBernsteinAlgebra64 } from "@automovie/geometry";
import type {
  AutoMovieBernsteinPolynomial64,
  AutoMovieCubicBezierControls3,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

/** Own the controls of a cubic and derive its first and second derivative. */
export function prepareRecoveryCubicJet(
  controls: AutoMovieCubicBezierControls3,
): readonly [
  place: AutoMovieBernsteinPolynomial64,
  speed: AutoMovieBernsteinPolynomial64,
  acceleration: AutoMovieBernsteinPolynomial64,
] {
  const place: AutoMovieBernsteinPolynomial64 = controls.map(
    (p: Readonly<AutoMovieVector3Tuple>): AutoMovieVector3Tuple => [...p],
  );
  const speed: AutoMovieBernsteinPolynomial64 =
    AutoMovieGeometryBernsteinAlgebra64.tangent(place);
  return [place, speed, AutoMovieGeometryBernsteinAlgebra64.tangent(speed)];
}
