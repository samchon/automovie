import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhasesSided,
  IAutoMovieResult,
} from "@automovie/interface";

import { readHumanSide } from "../motion-compiler/composition/readHumanSide";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import type { IPhaseTimingMeasured } from "./IPhaseTimingMeasured";
import { measurePhaseMember } from "./measurePhaseMember";

/** The length of the side the rule picks. The other side's length is not read. */
export function measurePhaseSided(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  length: IAutoMovieMotionHumanPhasesSided,
): IAutoMovieResult<IPhaseTimingMeasured, IAutoMovieMotionError, null> {
  const side: ReturnType<typeof readHumanSide> = readHumanSide(
    context,
    length.by,
    `${axis}.by`,
  );
  return side.success
    ? withContactWarnings(
        measurePhaseMember(context, `${axis}.${side.value}`, length[side.value]),
        side,
      )
    : side;
}
