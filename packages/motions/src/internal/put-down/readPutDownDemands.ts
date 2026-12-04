import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanPutDown,
} from "@automovie/interface";
import { humanCustodyDemands } from "../../compose/internal/humanCustodyDemands";
import { admitPutDown } from "./admitPutDown";

/*
 * A fixed socket placement asks the earlier grasp to align both sockets; a
 * free placement at an authored resting attitude asks it to lay the prop at
 * that attitude (`putDownRestingDemand`).
 * Parameter ahead: The destination, the predicted stance and the candidate grip.
 * Returns: The resting pose when an attitude is authored, the fixed socket
 * pose when a named source socket is supplied, otherwise none.
 */
export function readPutDownDemands(
  input: IAutoMovieMotionHumanActionLaw.IAhead<IAutoMovieMotionHumanPutDown.IParams>,
): readonly IAutoMovieMotionHumanActionLaw.IDemand[] {
  return humanCustodyDemands({
    ...input,
    params: admitPutDown(input.params),
  });
}
