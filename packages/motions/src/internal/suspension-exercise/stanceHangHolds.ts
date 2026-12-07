import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanSupport,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IStationaryHangOpening } from "../container-opening/IStationaryHangOpening";
import type { IHangStaged } from "./IHangStaged";
import type { IHangStanced } from "./IHangStanced";
import { hangHoldPart } from "./hangHoldPart";
import { holdHangContact } from "./holdHangContact";

/**
 * A hang's stances in the order of their instants, each on its holds.
 */
export function stanceHangHolds(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IHang<string>,
  opening: IStationaryHangOpening | undefined,
): IHangStanced {
  const stances: IAutoMovieMotionHumanSupport.IStance[] = [];
  const staged: IHangStaged[] = [];
  let opened: number = 0;
  const course: readonly IAutoMovieMotionHumanBase.IHangStance<string>[] =
    opening === undefined
      ? props.stances
      : [{ ...opening, time: "start" }, ...props.stances];
  for (const [i, stance] of course.entries()) {
    const at: number = props.phases.time(stance.time);
    if (at <= opened && !(i === 0 && opening !== undefined && at === 0))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: `stances[${i}].at`,
        value: stance.time,
        feasible: {
          kind: "range",
          minimum: opened,
          maximum: null,
          unit: "s",
          open: "minimum",
        },
        reason: `"${stance.time}" falls at ${at.toFixed(3)} s, not after ${opened.toFixed(3)} s`,
        fix: "order the stances by their instants",
      });
    if (stance.holds.length === 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: `stances[${i}].holds`,
        value: 0,
        reason: "a stance bears on nothing",
        fix: "give each stance at least one hold",
      });
    const contacts: IAutoMovieMotionHumanSupport.IContact[] = stance.holds.map(
      (hold: IAutoMovieMotionHumanBase.IHold, j: number): IAutoMovieMotionHumanSupport.IContact =>
        holdHangContact(
          context,
          hold,
          `stances[${i}].holds[${j}].target`,
          staged,
        ),
    );
    stances.push({
      contacts,
      duration: at - opened,
      event: stance.time,
      ...(stance.free === undefined
        ? {}
        : { free: stance.free.map(hangHoldPart) }),
      ...(stance.prefer === undefined ? {} : { prefer: stance.prefer }),
      ...(stance.turn === undefined ? {} : { turn: stance.turn }),
    });
    opened = at;
  }
  return { stances, staged, end: opened };
}
