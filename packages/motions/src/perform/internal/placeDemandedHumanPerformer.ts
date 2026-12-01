import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanSegment,
  IAutoMovieScheduleContext,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * Place a person a waiting part of an open parallel group holds before a read
 * of them at a second their placed actions do not cover.
 *
 * Up to the start of that part (`IAutoMovieScheduleContext.horizon`) the person
 * is known, holding the pose their placed actions end on, so nothing is placed;
 * a read past it has the resolver's demand place that part
 * (`IAutoMovieScheduleContext.demand`), repeatedly until the second is covered
 * or no waiting part holds the person, a topological order over the reads, so a
 * production need not declare the read person's chain before the reader's. A
 * person of the reader's own group whose part still waits (`meeting`) is placed
 * on demand the same way, so a strike reads the partner's guard as the partner
 * holds it, and what follows the strike is planned from the strike as it is
 * finally shown, the partner then read live. Where that part is itself waiting
 * on this read (a defence anchored on the strike that reads the defender, or
 * two roles of a mutual action that start together), the demand places the
 * part's leading actions that do not wait on it (the pick-up before the disarm
 * that answers the take), and past them, the demand's cycle, the partner is
 * read no later than the end of their placed actions, the caller holding their
 * last placed pose: the fixed point of a cycle of reads within one exchange,
 * where each actor commits to what the other had done when its own action was
 * placed. Lazy evaluation of the reads, placed in demand order, needs no pass
 * that places anything again (a topological order over the reads, with the
 * freeze only on a detected cycle). Across groups two parts that read each
 * other are a cycle and are refused; a person no waiting part holds is left to
 * the caller's own refusal.
 * Parameter self: The performance state, its schedule readers set while an action
 * is timed.
 * Parameter person: The person read.
 * Parameter subject: The person's subject.
 * Parameter axis: The reader of the refusal's axis.
 * Parameter meeting: Whether the person belongs to the reader's own parallel group
 * with their part still waiting; such a person's cycle is held, not refused.
 * Returns: Of the film second read, whether the read holds the person's last
 * placed pose there; false for a partner whose cycle the caller holds.
 * When parts of different groups holding the two people
 * read each other.
 */
export function preparePlaceDemandedHumanPerformer(
  self: IAutoMovieMotionHumanPerformanceState,
  person: IAutoMovieMotionHumanSegment.IPerson,
  subject: string,
  axis: DemandAxis,
  meeting: boolean,
): (t: number) => boolean {
  const { intended, segments }: IAutoMovieMotionHumanSegment.IPerson = person;
  return (t: number): boolean => {
    function unplaced(): boolean {
      return (
        self.resolving &&
        intended.length - segments.length > 0 &&
        t > (segments.at(-1)?.end ?? 0) + 1e-9
      );
    }
    while (unplaced() && self.demand !== undefined) {
      const horizon: number | undefined = self.horizon?.(subject);
      if (horizon !== undefined && t <= horizon + 1e-9) return false;
      const found: IAutoMovieScheduleContext.Demand = self.demand(subject);
      if (found === "placed") continue;
      // A partner of the reader's own group whose part is itself waiting on
      // this read (a defence anchored on the strike that reads the defender)
      // is read as placed: the caller holds them at their last placed pose.
      if (found === "cycle" && meeting) return false;
      if (found === "cycle")
        throw new AutoMovieMotionHumanRefusal({
          kind: "participant",
          axis: axis(),
          value: subject,
          feasible: null,
          reason: `reading ${subject} at ${t.toFixed(2)} s needs ${subject}'s next actions placed, and those read this action in turn: the two read each other`,
          fix: "put the two performers' actions in one parallel group, where each reads the other as far as the other's actions are placed, or let one read the other a reaction time earlier",
        });
      return false;
    }
    return false;
  };
}

/*
 * The reader of a refusal's axis, read only when the read is refused.
 */
type DemandAxis = () => string;
