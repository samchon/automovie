import type { HumanMountedMembers } from "./HumanMountedMembers";
import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanMounted,
} from "@automovie/interface";

/*
 * The clock of a mounted performance (`HumanMounted`): when each figure's
 * transfer begins and arrives and when its hold ends, how far each hand has
 * taken its contact at a second, and the contact windows each support holds
 * over the figures that name it.
 *
 * A support named by consecutive figures is held through the transfers between
 * them. One a figure newly names is acquired when its transfer arrives; one the
 * next figure drops is released when that transfer begins. The seat bears
 * through every seated figure, and the entry's seat and planted feet are held
 * from the start into a first figure that keeps them.
 */
export class HumanMountedTimeline {
  /*
   * Each figure's transfer start, local seconds.
   */
  public readonly starts: readonly number[];

  /*
   * Each figure's arrival, the transfer's end, local seconds.
   */
  public readonly arrivals: readonly number[];

  /*
   * The whole performance, seconds.
   */
  public readonly duration: number;

  /*
   * Lay the clock out.
   * Parameter figures: The admitted figures.
   * Parameter gripped: The hands the entry already holds on the first figure's
   * contacts.
   */
  public constructor(
    private readonly figures: readonly IAutoMovieMotionHumanMounted.IFigure[],
    private readonly gripped: readonly AutoMovieHumanSide[] = [],
  ) {
    const starts: number[] = [];
    const arrivals: number[] = [];
    let at: number = 0;
    for (const figure of figures) {
      starts.push(at);
      at += figure.transfer;
      arrivals.push(at);
      at += figure.hold;
    }
    this.starts = starts;
    this.arrivals = arrivals;
    this.duration = at;
  }

  /*
   * The figure a second falls in and how far its transfer has gone, 0 to 1
   * eased by minimum jerk; 1 through its hold.
   * Parameter at: Local seconds.
   * Returns: The figure's index and the eased share.
   */
  public at(at: number): IAutoMovieMotionHumanMounted.IPhase {
    let index: number = 0;
    for (let i: number = 1; i < this.starts.length; ++i)
      if (at >= this.starts[i]!) index = i;
    const span: number = this.arrivals[index]! - this.starts[index]!;
    return {
      index,
      share: AutoMovieEngineMotionSampling.minimumJerkShare(
        Math.max(0, Math.min(1, (at - this.starts[index]!) / span)),
      ),
    };
  }

  /*
   * How far a hand has taken the contact it holds at a second, 0 free to 1
   * holding: held through a transfer between two figures that both name it, or
   * from the entry when it already holds the first figure's contact, taken over
   * a transfer into a figure that newly names it, and let go over a transfer
   * into one that drops it.
   * Parameter side: The hand.
   * Parameter at: Local seconds.
   * Returns: The share.
   */
  public hand(side: AutoMovieHumanSide, at: number): number {
    const { index, share }: IAutoMovieMotionHumanMounted.IPhase = this.at(at);
    const now: boolean =
      this.figures[index]!.supports?.[`${side}Hand`] !== undefined;
    const was: boolean =
      index > 0
        ? this.figures[index - 1]!.supports?.[`${side}Hand`] !== undefined
        : this.gripped.includes(side);
    return now ? (was ? 1 : share) : was ? 1 - share : 0;
  }

  /*
   * The contact windows of every support, as shares of the duration.
   * Parameter members: Each figure's supports, with the window each holds.
   * Parameter entry: The supports the entry holds.
   * Returns: The windows.
   */
  public windows(
    members: readonly (readonly HumanMountedMembers.ISupport[])[],
    entry: readonly HumanMountedMembers.ISupport[],
  ): IAutoMovieMotionHumanContactWindow[] {
    const out: IAutoMovieMotionHumanContactWindow[] = [];
    // The supports held by the figure before, and from what share each is.
    let open: IOpen[] = [];
    members.forEach(
      (
        figure: readonly HumanMountedMembers.ISupport[],
        i: number,
      ): void => {
        const holds = (one: HumanMountedMembers.ISupport): boolean =>
          figure.some(
            (other: HumanMountedMembers.ISupport): boolean =>
              HumanMountedMembers.same(one, other),
          );
        for (const { support, from } of open)
          if (!holds(support))
            out.push({
              ...support.window,
              from,
              to: this.starts[i]! / this.duration,
            });
        open = open.filter(({ support }: IOpen): boolean => holds(support));
        for (const support of figure)
          if (
            !open.some((one: IOpen): boolean =>
              HumanMountedMembers.same(one.support, support),
            )
          )
            open.push({
              support,
              from:
                i === 0 &&
                entry.some(
                  (held: HumanMountedMembers.ISupport): boolean =>
                    HumanMountedMembers.same(held, support),
                )
                  ? 0
                  : this.arrivals[i]! / this.duration,
            });
      },
    );
    for (const { support, from } of open)
      out.push({
        ...members[members.length - 1]!.find(
          (one: HumanMountedMembers.ISupport): boolean =>
            HumanMountedMembers.same(one, support),
        )!.window,
        from,
        to: 1,
      });
    return out;
  }
}

/*
 * A support a figure holds and the share it is held from.
 */
interface IOpen {
  support: HumanMountedMembers.ISupport;
  from: number;
}
