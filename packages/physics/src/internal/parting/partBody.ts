import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsBodyParting } from "../../services/AutoMoviePhysicsBodyParting";
import type { IFindingReport } from "../findings/IFindingReport";
import { answerWith } from "../findings/answerWith";
import { createFindingReport } from "../findings/createFindingReport";

/** Share of the whole by which its pieces may differ. A guess: nobody states a mass more closely. */
const SHARE: number = 1 / 1000;

/** Give the pieces of a body its movement, and compare them with it. */
export function partBody(
  { whole, pieces }: AutoMoviePhysicsBodyParting.IProps,
): IAutoMovieStagingResult<AutoMoviePhysicsBodyParting.IParted, AutoMoviePhysicsBodyParting.IParted> {
  const report: IFindingReport = createFindingReport(
    "AutoMoviePhysicsBodyParting.part",
  );
  const spin: IAutoMovieVector3 = V.scale(whole.angular, Math3.radians(1));
  function speedAt(place: IAutoMovieVector3): IAutoMovieVector3 {
    return V.add(whole.linear, V.cross(spin, V.subtract(place, whole.centre)));
  }
  const moved: readonly AutoMoviePhysicsBodyParting.IMoved[] = pieces.map(
    ({ mass, centre, inertia, origin }) => ({
      linear: speedAt(origin),
      angular: whole.angular,
      momentum: V.scale(speedAt(centre), mass),
      moment: turnBy(inertia, spin),
    }),
  );

  let [momentum, moment]: [IAutoMovieVector3, IAutoMovieVector3] = [
    V.scale(whole.linear, whole.mass),
    turnBy(whole.inertia, spin),
  ];
  let mass: number = whole.mass;
  /** Mass times place of all pieces about the centre of the whole, and their inertia there. */
  let first: IAutoMovieVector3 = V.create();
  const second: Float64Array = new Float64Array(6);
  for (const [index, piece] of pieces.entries()) {
    const arm: IAutoMovieVector3 = V.subtract(piece.centre, whole.centre);
    const { x, y, z } = arm;
    mass -= piece.mass;
    first = V.addScaled(first, arm, piece.mass);
    momentum = V.subtract(momentum, moved[index].momentum);
    moment =
      V.subtract(moment, V.add(moved[index].moment, V.cross(arm, moved[index].momentum)));
    for (
      const [k, far] of
      [y * y + z * z, z * z + x * x, x * x + y * y, -y * z, -z * x, -x * y].entries()
    )
      second[k] +=
      piece.inertia[k] + piece.mass * far;
  }

  if (Math.abs(mass) > SHARE * whole.mass)
    report.tell("missed", mass, "pieces that weigh as much as the whole", `The body weighs ${whole.mass} kilograms and its pieces ${whole.mass - mass}. The rest is lost at this second.`, "Give the pieces the mass of the body, or name the piece that is missing.");
  const greatest: number = Math.max(
    whole.inertia[0],
    whole.inertia[1],
    whole.inertia[2],
  );
  // The length at which the mass of the whole would have its inertia.
  const size: number = whole.mass > 0 ? Math.sqrt(greatest / whole.mass) : 0;
  const all: number = whole.mass - mass;
  const aside: number = all > 0 ? V.length(first) / all : 0;
  if (aside > SHARE * size)
    report.tell("missed", aside, "pieces whose common centre is that of the whole", `The common centre of the pieces lies ${aside} metres beside that of the body, so the centre of all jumps at this second.`, "Give the pieces the places and masses that they have in the body.");
  const apart: number = Math.max(
    ...second.map((value, k) => Math.abs(value - whole.inertia[k])),
  );
  if (apart > SHARE * greatest)
    report.tell("missed", apart, "pieces that have the inertia of the whole together", `Together the pieces have an inertia that differs by ${apart} kg m² from that of the body, so angular momentum is not kept at this second.`, "Give the pieces the inertia that they have in the body.");
  return answerWith({ pieces: moved, mass, momentum, moment }, report.findings);
}

/** Multiply an inertia by a turning speed in radians per second. */
function turnBy(
  [xx, yy, zz, yz, zx, xy]: Float64Array,
  { x, y, z }: IAutoMovieVector3,
): IAutoMovieVector3 {
  return V.create(
    xx * x + xy * y + zx * z,
    xy * x + yy * y + yz * z,
    zx * x + yz * y + zz * z,
  );
}
