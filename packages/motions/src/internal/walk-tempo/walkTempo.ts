import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IWalkStationPlan } from "../../compose/locomotion/IWalkStationPlan";
import type { IWalkTempoClock } from "./IWalkTempoClock";
import { WALK_TEMPO_HOLD } from "./WALK_TEMPO_HOLD";
import { makeWalkTempoClock as makeClock } from "./makeWalkTempoClock";
import { retimeWalk } from "./retimeWalk";
import { walkTempoStrikes } from "./walkTempoStrikes";

/*
 * A stepping plan with its steps taken a little unevenly in time, as a person's
 * are: each step, from one heel strike to the next, lasts its planned time
 * stretched or shrunk by its own small share.
 *
 * A healthy adult's stride time varies by 1 to 3 % from stride to stride
 * (Hausdorff, as the travel family's acceptance cites it), so a gait whose
 * every step lasts exactly as long as the last reads as a machine's. The
 * footprints, the path and the poses are the plan's own: only the film second
 * at which the body passes each of them moves. Within a step the plan's clock
 * runs at `1 + k sin^2(pi u)` of the film's, `u` the share of the step gone,
 * with `k` chosen so the step's planned time is covered in its stretched time.
 * That rate is 1 at every heel strike, so the body's velocity is continuous
 * across them. Before the first strike and after the last the two clocks run
 * alike.
 * Parameter plan: The stepping plan; its heel strikes are the events named
 * `leftHeelStrike<n>` and `rightHeelStrike<n>`.
 * Parameter stretch: The share by which step `index`, from 0, lasts longer than
 * planned; negative for shorter. With the limp's share added, it is held
 * within `walkTempo.HOLD` either way.
 * Parameter limp: A limp, when the gait has one: each step standing on the spared
 * leg (the one whose heel strike begins it) is cut short by the share and
 * each step standing on the other drawn out by it.
 * Returns: The plan on the uneven clock, with its duration, events, contact
 * windows and decisive instant moved to their film seconds; the plan itself
 * when it names fewer than two heel strikes.
 */
export function walkTempo(
  plan: IWalkStationPlan,
  stretch: (index: number) => number,
  limp?: IWalkTempoLimp,
): IWalkStationPlan {
  return warped(
    plan,
    (index: number, planned: number, side: AutoMovieHumanSide): number =>
      planned *
      (1 +
        Math.max(
          -WALK_TEMPO_HOLD,
          Math.min(
            WALK_TEMPO_HOLD,
            stretch(index) +
              (limp === undefined
                ? 0
                : side === limp.side
                  ? -limp.share
                  : limp.share),
          ),
        )),
  );
}

/*
 * The warp shared by the drawn and the entrained clocks.
 * Parameter plan: The stepping plan.
 * Parameter length: Each step's film seconds from its index, its planned seconds
 * and the foot whose strike begins it; above zero and under twice the planned
 * seconds.
 * Returns: The plan on the warped clock, or the plan itself when it names fewer
 * than two heel strikes.
 */
function warped(
  plan: IWalkStationPlan,
  length: (index: number, planned: number, side: AutoMovieHumanSide) => number,
): IWalkStationPlan {
  const clock: IWalkTempoClock | undefined = makeClock(
    walkTempoStrikes(plan),
    length,
  );
  return clock === undefined ? plan : retimeWalk(plan, clock);
}

interface IWalkTempoLimp {
  side: AutoMovieHumanSide;
  share: number;
}
