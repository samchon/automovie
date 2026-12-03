import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanMounted,
} from "@automovie/interface";

import { HumanMountedPaths } from "./HumanMountedPaths";
import { HumanMountedSeats } from "./HumanMountedSeats";

/*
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
): HumanMountedMembers.IMembers {
  const { on, figures }: IAutoMovieMotionHumanMounted = context.params;
  // The windows each support holds.
  // The entry's planted feet are held on the stirrups the first figure names, or on whatever they rest on.
  const seat: HumanMountedMembers.ISupport = {
    part: "seat",
    window: {
      part: "seat",
      kind: "seat",
      start: 0,
      end: 1,
      support: { kind: "prop", subject: on },
    },
  };
  const held: HumanMountedMembers.ISupport[] = [
    seat,
    ...gripped.map(
      (side: AutoMovieHumanSide): HumanMountedMembers.ISupport => {
        const point: string | undefined =
          side === "left"
            ? figures[0]!.supports!.leftHand
            : figures[0]!.supports!.rightHand;
        return {
          part: `${side}Hand`,
          point,
          window: HumanMountedPaths.window(`${side}Hand`, on, point),
        };
      },
    ),
  ];
  const kept: HumanMountedMembers.ISupport[] = [];
  for (const side of ["left", "right"] as const)
    if (context.entry.feet[side].planted) {
      const named: string | undefined =
        side === "left"
          ? figures[0]!.supports?.leftFoot
          : figures[0]!.supports?.rightFoot;
      kept.push({
        part: `${side}Foot`,
        point: named ?? "entry",
        window: HumanMountedPaths.window(`${side}Foot`, on, named),
      });
    }
  held.push(...kept);
  const members: HumanMountedMembers.ISupport[][] = figures.map(
    (
      figure: IAutoMovieMotionHumanMounted.IFigure,
    ): HumanMountedMembers.ISupport[] => [
      ...(figure.seat === "entered" && !HumanMountedPaths.names(figure)
        ? kept
        : []),
      ...(HumanMountedSeats.sits(figure.seat) ? [seat] : []),
      ...HumanMountedMembers.PARTS.flatMap(
        (part: HumanMountedSeats.Part): HumanMountedMembers.ISupport[] => {
          const point: string | undefined = figure.supports?.[part];
          return point === undefined
            ? []
            : [
                {
                  part,
                  point,
                  window: HumanMountedPaths.window(part, on, point),
                },
              ];
        },
      ),
    ],
  );
  return { held, members };
}

/*
 * The records of HumanMountedMembers and the parts the admission shares.
 */
export namespace HumanMountedMembers {
  /*
   * The supports a mounted performance holds.
   */
  export interface IMembers {
    /*
     * The supports held at the start.
     */
    held: ISupport[];

    /*
     * Each figure's supports.
     */
    members: ISupport[][];
  }

  /*
   * A supporting part, the point it rests on and the window it holds: two
   * contacts of one part are two by their points.
   */
  export interface ISupport {
    part: HumanMountedSeats.Part | "seat";
    point?: string | undefined;
    window: IAutoMovieMotionHumanContactWindow;
  }

  /*
   * Whether two supports are one.
   */
  export function same(a: ISupport, b: ISupport): boolean {
    return a.part === b.part && a.point === b.point;
  }

  /*
   * Every supporting part, in the order the contact windows list them.
   */
  export const PARTS: readonly HumanMountedSeats.Part[] = [
    "leftHand",
    "rightHand",
    "leftFoot",
    "rightFoot",
    "leftKnee",
    "rightKnee",
    "rightThigh",
  ];
}
