import { AutoMoviePhysicsClearanceReading } from "../../services/AutoMoviePhysicsClearanceReading";
import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightTouch } from "./IFlightTouch";
import { placeMove } from "./placeMove";

/** Read how far the body is from one solid at a second. One that cannot be read counts as endless, and is told. */
export function readGap(
  { report, links, solids }: IFlightCase,
  move: AutoMoviePhysicsInfluencePreparing.IMove,
  solid: number,
  second: number,
): IFlightTouch {
  const places: Float64Array = new Float64Array(7 * (solids.length + 1));
  for (let link: number = 0; link <= solids.length; ++link)
    places[7 * link +
    6] = 1;
  placeMove(move, second, places, 0);
  placeMove(solids[solid], second, places, 7 * (solid + 1));
  const [read] = report.take(
    AutoMoviePhysicsClearanceReading.read({
      bodies: links!,
      places,
      pairs: [{ type: "apart", a: solid + 1, b: 0, gap: 0 }],
    }),
  );
  if (!read)
    return { second, solid, gap: Infinity, point: [places[0], places[1], places[2]], normal: [0, 1, 0] };
  const { distance, pointB, normal } = read;
  return {
    second,
    solid,
    gap: distance,
    point: [pointB.x, pointB.y, pointB.z],
    normal: [normal.x, normal.y, normal.z],
  };
}
