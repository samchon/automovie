import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IHumanHoldMoved } from "./IHumanHoldMoved";
import { moveHumanHold } from "./moveHumanHold";
import { solveHumanHoldArrival } from "./solveHumanHoldArrival";
import { solveHumanHoldSeat } from "./solveHumanHoldSeat";

/*
 * A span's offset at a film second, solved from the actions placed so far: the
 * seat it keeps (`solveHumanHoldSeat`), moved to the socket its hand sets the
 * prop on (`solveHumanHoldArrival`).
 */
export function solveHumanHoldMoved(
  input: IHumanHoldMoved,
): IAutoMovieRigidTransform {
  const kept: IAutoMovieRigidTransform = solveHumanHoldSeat(input);
  return moveHumanHold(
    input.grip,
    kept,
    solveHumanHoldArrival(input),
    input.at,
  );
}
