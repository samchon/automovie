import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanMounted,
} from "@automovie/interface";

import {
  HumanMountedMembers,
  type IHumanMountedMembersSupport,
  humanMountedMembersSame,
} from "./HumanMountedMembers";
import type { HumanMountedTimeline } from "./HumanMountedTimeline";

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
 * Parameter figures: The admitted figures.
 * Parameter gripped: The hands the entry already holds on the first figure's
 * contacts.
 * Returns: The clock, its fixed seconds and its readers.
 */
export function prepareHumanMountedTimeline(
  figures: readonly IAutoMovieMotionHumanMounted.IFigure[],
  gripped: readonly AutoMovieHumanSide[] = [],
): HumanMountedTimeline {
  const starts: number[] = [];
  const arrivals: number[] = [];
  const spans: number[] = [];
  let end: number = 0;
  for (const figure of figures) {
    const start: number = end;
    starts.push(start);
    end += figure.transfer;
    arrivals.push(end);
    spans.push(end - start);
    end += figure.hold;
  }
  const duration: number = end;
  const find: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      starts.length,
      (index: number): number => starts[index]!,
    );
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const at = (t: number): IAutoMovieMotionHumanMounted.IPhase => {
    const index: number = Math.max(0, find(t) - 1);
    return {
      index,
      ratio: share(
        Math.max(0, Math.min(1, (t - starts[index]!) / spans[index]!)),
      ),
    };
  };
  const leftNamed: boolean[] = figures.map(
    (figure: IAutoMovieMotionHumanMounted.IFigure): boolean =>
      figure.supports?.leftHand !== undefined,
  );
  const rightNamed: boolean[] = figures.map(
    (figure: IAutoMovieMotionHumanMounted.IFigure): boolean =>
      figure.supports?.rightHand !== undefined,
  );
  let leftEntered: boolean = false;
  let rightEntered: boolean = false;
  for (const side of gripped)
    if (side === "left") leftEntered = true;
    else rightEntered = true;
  return {
    starts,
    arrivals,
    duration,
    at,
    prepareHand: (side: AutoMovieHumanSide): ((t: number) => number) => {
      const named: readonly boolean[] =
        side === "left" ? leftNamed : rightNamed;
      const entered: boolean = side === "left" ? leftEntered : rightEntered;
      return (t: number): number => {
        const { index, ratio: share }: IAutoMovieMotionHumanMounted.IPhase = at(t);
        const now: boolean = named[index]!;
        const was: boolean = index > 0 ? named[index - 1]! : entered;
        return now ? (was ? 1 : share) : was ? 1 - share : 0;
      };
    },
    windows: (
      members: readonly (readonly IHumanMountedMembersSupport[])[],
      entry: readonly IHumanMountedMembersSupport[],
    ): IAutoMovieMotionHumanContactWindow[] => {
      const out: IAutoMovieMotionHumanContactWindow[] = [];
      // Each support is told apart once, where the figures' lists enter: the
      // one scan that pairs two supports of one part and point (`same`) gives
      // each distinct support its number, and every later step reads by it.
      const distinct: IHumanMountedMembersSupport[] = [];
      const numberOf = (support: IHumanMountedMembersSupport): number => {
        for (const [k, known] of distinct.entries())
          if (humanMountedMembersSame(known, support)) return k;
        distinct.push(support);
        return distinct.length - 1;
      };
      const numbers: number[][] = members.map(
        (figure: readonly IHumanMountedMembersSupport[]): number[] =>
          figure.map(numberOf),
      );
      const entering: boolean[] = [];
      for (const held of entry) entering[numberOf(held)] = true;
      // The supports held by the figure before, by number, and from what ratio each is.
      let open: IOpen[] = [];
      let opened: boolean[] = [];
      members.forEach(
        (
          figure: readonly IHumanMountedMembersSupport[],
          i: number,
        ): void => {
          const present: boolean[] = [];
          for (const id of numbers[i]!) present[id] = true;
          const kept: IOpen[] = [];
          const stays: boolean[] = [];
          for (const one of open)
            if (present[one.id] === true) {
              kept.push(one);
              stays[one.id] = true;
            } else
              out.push({
                ...one.support.window,
                start: one.start,
                end: starts[i]! / duration,
              });
          open = kept;
          opened = stays;
          figure.forEach(
            (support: IHumanMountedMembersSupport, k: number): void => {
              const id: number = numbers[i]![k]!;
              if (opened[id] === true) return;
              opened[id] = true;
              open.push({
                support,
                id,
                start:
                  i === 0 && entering[id] === true
                    ? 0
                    : arrivals[i]! / duration,
              });
            },
          );
        },
      );
      // What the last figure holds, by number.
      const last: IHumanMountedMembersSupport[] = [];
      const lastNumbers: number[] = numbers[members.length - 1]!;
      members[members.length - 1]!.forEach(
        (support: IHumanMountedMembersSupport, k: number): void => {
          if (last[lastNumbers[k]!] === undefined)
            last[lastNumbers[k]!] = support;
        },
      );
      for (const { id, start } of open)
        out.push({
          ...last[id]!.window,
          start,
          end: 1,
        });
      return out;
    },
  };
}

/*
 * A support a figure holds and the share it is held from.
 */
interface IOpen {
  support: IHumanMountedMembersSupport;
  id: number;
  start: number;
}
