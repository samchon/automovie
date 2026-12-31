import { AutoMoviePhysicsClearanceReading } from "../../services/AutoMoviePhysicsClearanceReading";
import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightTouch } from "./IFlightTouch";
import { placeMove } from "./placeMove";

/**
 * Read how far the body is from one solid at a second.
 *
 * Uses the flight's prepared clearance reader and reusable pose buffer,
 * placing only the moving body and the queried solid instead of preparing the
 * clearance reader or filling all solids on every call.
 */
export function readGap(
  { report, links, solids, gapReader, gapPlaces, work }: IFlightCase,
  move: AutoMoviePhysicsInfluencePreparing.IMove | Float64Array,
  solid: number,
  second: number,
  side: "left" | "right" = "right",
): IFlightTouch {
  work?.debit("operations");
  if (gapReader && gapPlaces && links) {
    if (gapReader.isValidPair("apart", solid + 1, 0, gapPlaces.length)) {
      placeMove(move, second, gapPlaces, 0);
      placeMove(solids[solid]!, second, gapPlaces, 7 * (solid + 1), side);
      const read = gapReader.readPair(
        "apart",
        solid + 1,
        0,
        0,
        gapPlaces,
        undefined,
        (uncertainty: number): void => {
          report.tell(
            "undecided",
            uncertainty,
            "Surface clearance refinement converged within the touch band",
            `Pair 0 exhausted its surface-distance refinement budget with an uncertainty gap of ${uncertainty.toPrecision(4)} m.`,
            "Subdivide the intersecting mesh faces or query with an explicit tolerance.",
          );
        },
      );
      return touch(read);
    }
  }
  const places: Float64Array = new Float64Array(7 * (solids.length + 1));
  for (let link: number = 0; link <= solids.length; ++link)
    places[7 * link + 6] = 1;
  placeMove(move, second, places, 0);
  placeMove(solids[solid]!, second, places, 7 * (solid + 1), side);
  const [read] = report.take(
    AutoMoviePhysicsClearanceReading.read({
      bodies: links!,
      places,
      pairs: [{ type: "apart", a: solid + 1, b: 0, gap: 0 }],
    }),
  );
  if (!read)
    return { second, solid, gap: Infinity, point: [places[0]!, places[1]!, places[2]!], normal: [0, 1, 0] };
  return touch(read);

  function touch({
    distance, near, far, projection, pointB, normal,
  }: AutoMoviePhysicsClearanceReading.IReading): IFlightTouch {
    return {
      second, solid,
      gap: distance,
      lower: near,
      upper: far,
      projected: projection !== undefined,
      point: [pointB.x, pointB.y, pointB.z],
      normal: [normal.x, normal.y, normal.z],
    };
  }
}
