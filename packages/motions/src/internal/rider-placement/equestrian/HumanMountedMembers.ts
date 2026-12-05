import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanMounted,
} from "@automovie/interface";
import { humanMountedPathsWindow, humanMountedPathsNames } from "./HumanMountedPaths";
import { humanMountedSeatsSits, type IHumanMountedSeatsPart } from "./HumanMountedSeats";
import type { IHumanMountedMembersMembers } from "./IHumanMountedMembersMembers";
import type { IHumanMountedMembersSupport } from "./IHumanMountedMembersSupport";
import { HUMAN_MOUNTED_MEMBERS_PARTS } from "./HUMAN_MOUNTED_MEMBERS_PARTS";

/**
 * The supports each figure holds, as contact windows by support: the seat while
 * a figure sits, each part's named support, and for an entered figure that
 * names none the entry's planted feet on the stirrups the first figure names,
 * or on whatever they rest on; with the supports held at the start (the seat,
 * the entering hands' grips and those feet).
 * Parameter context: The mounted performance's context.
 * Parameter gripped: The hands that enter holding.
 * Returns: The supports held at the start and each figure's windows.
 */
export function HumanMountedMembers(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanMounted>,
  gripped: readonly AutoMovieHumanSide[],
): IHumanMountedMembersMembers {
  const { on, figures }: IAutoMovieMotionHumanMounted = context.params;
  // The windows each support holds.
  // The entry's planted feet are held on the stirrups the first figure names, or on whatever they rest on.
  const seat: IHumanMountedMembersSupport = {
    part: "seat",
    window: {
      part: "seat",
      kind: "seat",
      start: 0,
      end: 1,
      support: { kind: "prop", subject: on },
    },
  };
  const held: IHumanMountedMembersSupport[] = [
    seat,
    ...gripped.map(
      (side: AutoMovieHumanSide): IHumanMountedMembersSupport => {
        const point: string | undefined =
          side === "left"
            ? figures[0]!.supports!.leftHand
            : figures[0]!.supports!.rightHand;
        return {
          part: `${side}Hand`,
          point,
          window: humanMountedPathsWindow(`${side}Hand`, on, point),
        };
      },
    ),
  ];
  const kept: IHumanMountedMembersSupport[] = [];
  for (const side of ["left", "right"] as const)
    if (context.entry.feet[side].planted) {
      const named: string | undefined =
        side === "left"
          ? figures[0]!.supports?.leftFoot
          : figures[0]!.supports?.rightFoot;
      kept.push({
        part: `${side}Foot`,
        point: named ?? "entry",
        window: humanMountedPathsWindow(`${side}Foot`, on, named),
      });
    }
  held.push(...kept);
  const members: IHumanMountedMembersSupport[][] = figures.map(
    (
      figure: IAutoMovieMotionHumanMounted.IFigure,
    ): IHumanMountedMembersSupport[] => [
      ...(figure.seat === "entered" && !humanMountedPathsNames(figure)
        ? kept
        : []),
      ...(humanMountedSeatsSits(figure.seat) ? [seat] : []),
      ...HUMAN_MOUNTED_MEMBERS_PARTS.flatMap(
        (part: IHumanMountedSeatsPart): IHumanMountedMembersSupport[] => {
          const point: string | undefined = figure.supports?.[part];
          return point === undefined
            ? []
            : [
                {
                  part,
                  point,
                  window: humanMountedPathsWindow(part, on, point),
                },
              ];
        },
      ),
    ],
  );
  return { held, members };
}

export type { IHumanMountedMembersMembers } from "./IHumanMountedMembersMembers";

export type { IHumanMountedMembersSupport } from "./IHumanMountedMembersSupport";

export { humanMountedMembersSame } from "./humanMountedMembersSame";

export { HUMAN_MOUNTED_MEMBERS_PARTS } from "./HUMAN_MOUNTED_MEMBERS_PARTS";
