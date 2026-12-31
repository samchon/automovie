import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieStagingResult, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsBodyParting } from "../../services/AutoMoviePhysicsBodyParting";
import type { IFindingReport } from "../findings/IFindingReport";
import { answerWith } from "../findings/answerWith";
import { createFindingReport } from "../findings/createFindingReport";
import { isRigidInertia } from "../rigid-inertia/isRigidInertia";

/** Default relative tolerance when the caller omits `tolerance`. */
const SHARE: number = 1 / 1000;

/**
 * Compare the mass, the common centre and the inertia of the pieces with the whole.
 *
 * Pieces for which all three agree keep the linear and the angular momentum of the whole by the
 * parallel-axis theorem, however it moves. So no speed is read here.
 *
 * @reference Goldstein, Poole and Safko, Classical Mechanics, 3rd ed.,
 *   Addison-Wesley, 2002, Ch. 5: the parallel-axis theorem.
 *
 * @param producer The operation that is asked.
 * @param visit What else is made of each piece in the same pass, given its way from the centre of
 *   the whole.
 * @returns Kilograms of the whole that no piece has.
 */
export function comparePieces<Piece extends AutoMoviePhysicsBodyParting.IMass>(
  { whole, pieces, tolerance }: Omit<AutoMoviePhysicsBodyParting.IComparison, "pieces"> & {
    readonly pieces: readonly Piece[];
  },
  producer: string,
  visit: ((piece: Piece, arm: IAutoMovieVector3) => void) | null = null,
): IAutoMovieStagingResult<number, number> {
  const report: IFindingReport = createFindingReport(producer);
  let share: number = SHARE;
  if (tolerance !== undefined) {
    if (tolerance >= 0) share = tolerance;
    else
      report.tell(
        "range",
        tolerance,
        "a tolerance of 0 or more",
        `The parting tolerance is ${tolerance}. ${SHARE} is taken instead.`,
        "Give a tolerance of 0 or more.",
      );
  }
  const wholeMassValid: boolean = whole.mass >= 0;
  const wholeValid: boolean = wholeMassValid && isValidInertia(whole.inertia);
  if (!wholeValid)
    report.tell(
      "range",
      whole.mass,
      "a mass of 0 or more and an inertia that a body can have",
      "The whole body states a mass below 0 or an inertia that no body has.",
      "Give the whole body a mass of 0 or more and its inertia about its centre.",
    );
  let piecesMassValid: boolean = true;
  let piecesInertiaValid: boolean = true;
  let mass: number = whole.mass;
  /** Mass times place of all pieces about the centre of the whole, and their inertia there. */
  let first: IAutoMovieVector3 = AutoMovieGeometryVector3.create();
  let xx: number = 0;
  let yy: number = 0;
  let zz: number = 0;
  let yz: number = 0;
  let zx: number = 0;
  let xy: number = 0;
  for (let index: number = 0; index < pieces.length; ++index) {
    const piece: Piece = pieces[index]!;
    const massOk: boolean = piece.mass >= 0;
    const inertiaOk: boolean = massOk && isValidInertia(piece.inertia);
    if (!massOk) piecesMassValid = false;
    if (!inertiaOk) {
      piecesInertiaValid = false;
      report.tell(
        "range",
        index,
        "a mass of 0 or more and an inertia that a body can have, on every piece",
        `Piece ${index} states a mass below 0 or an inertia that no body has.`,
        "Give every piece a mass of 0 or more and its inertia about its centre.",
      );
    }
    const arm: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(piece.centre, whole.centre);
    if (visit !== null) visit(piece, arm);
    mass -= piece.mass;
    if (!wholeValid || !piecesInertiaValid) continue;
    const { x, y, z }: IAutoMovieVector3 = arm;
    first = AutoMovieGeometryVector3.addScaled(first, arm, piece.mass);
    xx += piece.inertia[0]! + piece.mass * (y * y + z * z);
    yy += piece.inertia[1]! + piece.mass * (z * z + x * x);
    zz += piece.inertia[2]! + piece.mass * (x * x + y * y);
    yz += piece.inertia[3]! + piece.mass * (-y * z);
    zx += piece.inertia[4]! + piece.mass * (-z * x);
    xy += piece.inertia[5]! + piece.mass * (-x * y);
  }

  // An unlimited tolerance has no product with a zero mass or size.
  const compared: boolean = share < Infinity;
  if (compared && wholeMassValid && piecesMassValid) {
    // Check independently valid masses even when inertia fails so a missing piece still produces its own finding.
    // The sums over the pieces can overflow, and what then compares as nothing keeps no limit.
    const isWhole: boolean = Math.abs(mass) <= share * whole.mass;
    if (!isWhole)
      report.tell("missed", mass, "pieces that weigh as much as the whole", `The body weighs ${whole.mass} kilograms and its pieces ${whole.mass - mass}. The rest is lost at this second.`, "Give the pieces the mass of the body, or name the piece that is missing.");
  }
  if (compared && wholeValid && piecesMassValid && piecesInertiaValid) {
    const greatest: number = Math.max(
      whole.inertia[0]!,
      whole.inertia[1]!,
      whole.inertia[2]!,
    );
    // The length at which the mass of the whole would have its inertia.
    const size: number = whole.mass > 0 ? Math.sqrt(greatest / whole.mass) : 0;
    const all: number = whole.mass - mass;
    const aside: number = all > 0 ? AutoMovieGeometryVector3.length(first) / all : 0;
    const isCentred: boolean = aside <= share * size;
    if (!isCentred)
      report.tell("missed", aside, "pieces whose common centre is that of the whole", `The common centre of the pieces lies ${aside} metres beside that of the body, so the centre of all jumps at this second.`, "Give the pieces the places and masses that they have in the body.");
    const apart: number = Math.max(
      Math.abs(xx - whole.inertia[0]!),
      Math.abs(yy - whole.inertia[1]!),
      Math.abs(zz - whole.inertia[2]!),
      Math.abs(yz - whole.inertia[3]!),
      Math.abs(zx - whole.inertia[4]!),
      Math.abs(xy - whole.inertia[5]!),
    );
    const isInert: boolean = apart <= share * greatest;
    if (!isInert)
      report.tell("missed", apart, "pieces that have the inertia of the whole together", `Together the pieces have an inertia that differs by ${apart} kg m² from that of the body, so angular momentum is not kept at this second.`, "Give the pieces the inertia that they have in the body.");
  }
  return answerWith(mass, report.findings);
}

function isValidInertia(inertia: Float64Array): boolean {
  return inertia.length >= 6 &&
    isRigidInertia(inertia[0]!, inertia[1]!, inertia[2]!, inertia[3]!, inertia[4]!, inertia[5]!);
}
