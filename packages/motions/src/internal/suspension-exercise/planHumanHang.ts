import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPerformanceAim,
  IAutoMovieMotionHumanSupport,
  IAutoMovieMotionTarget,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanPlan } from "../action-preparation/IHumanPlan";
import type { IStationaryHangOpening } from "../container-opening/IStationaryHangOpening";
import type { IHangBracedStance } from "../locomotion/IHangBracedStance";
import { planHangBraced } from "../locomotion/planHangBraced";
import { UP } from "../reference-frames/UP";
import type { ISupportTrajectoryTrajectory } from "../support-contacts/ISupportTrajectoryTrajectory";
import { planSupport } from "../support-contacts/planSupport";
import { HANG_HELD } from "./HANG_HELD";
import type { IHangParentRead } from "./IHangParentRead";
import type { IHangStaged } from "./IHangStaged";
import type { IHangStanced } from "./IHangStanced";
import { bracedHangStances } from "./bracedHangStances";
import { frictionalHang } from "./frictionalHang";
import { hangStagedAt } from "./hangStagedAt";
import { prepareHangParentRead } from "./prepareHangParentRead";
import { stanceHangHolds } from "./stanceHangHolds";


/**
 * A hang's plan: its stances' holds staged by name and solved by the support
 * law, or in closed form for a rigid frame braced by both hands and both feet.
 * A fixed station requires the planned point to stay on its authored prop.
 */
export function planHumanHang(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IHang<string>,
  stationaryHandWaypoints?: (
    before: IAutoMovieVector3,
    after: IAutoMovieVector3,
  ) => readonly IAutoMovieVector3[],
  fixedStations: boolean | IStationaryHangOpening = false,
): IHumanPlan {
  if (props.stances.length === 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "stances",
      value: 0,
      reason: "a hang needs a stance to hang in",
      fix: "give at least one stance with its holds",
    });
  const opening: IStationaryHangOpening | undefined =
    typeof fixedStations === "object" ? fixedStations : undefined;
  const ordinary: boolean = stationaryHandWaypoints === undefined && !fixedStations;
  const paired: IHangParentRead | undefined =
    ordinary && props.braced !== true
      ? prepareHangParentRead(context, props.stances)
      : undefined;
  const { stances, staged: places, end }: IHangStanced = stanceHangHolds(
    paired?.context ?? context,
    props,
    opening,
  );
  const staged: readonly IHangStaged[] = ordinary
    ? places
    : places.map((place): IHangStaged => {
        const frame: IAutoMovieRigidTransform = place.frame(0);
        return { ...place, frame: (): IAutoMovieRigidTransform => frame };
      });
  // A rigid frame braced by both hands and both feet in every stance is
  // planned in closed form; any other hang by the support law's keys.
  if (props.braced === true && stationaryHandWaypoints === undefined && !fixedStations) {
    const braced: IHangBracedStance[] | null = bracedHangStances(
      context,
      props,
      staged,
    );
    if (braced !== null)
      return frictionalHang(
        context,
        props,
        planHangBraced(context, props.phases.clock, braced),
      );
  }
  // The last stance holds to the phases' end as one more stance on the same
  // holds, so the support law's own clock lasts the phases.
  const rest: number = props.phases.end - end;
  const last: IAutoMovieMotionHumanSupport.IStance = stances.at(-1)!;
  const trajectory: ISupportTrajectoryTrajectory | undefined =
    ordinary
    ? undefined
    : {
        ...(fixedStations
          ? {
              fixedStation: (contact: IAutoMovieMotionHumanSupport.IContact): boolean =>
                contact.target !== "on" && contact.target?.kind === "prop",
              ...(opening === undefined ? {} : { openingStance: true }),
            }
          : {}),
        via(before, after): readonly IAutoMovieVector3[] | undefined {
          if (stationaryHandWaypoints === undefined ||
            !after.part.endsWith("Hand") || before.target === "on" || before.target?.kind !== "prop" ||
            after.target === "on" || after.target?.kind !== "prop") return undefined;
          const start: IHangStaged | undefined = hangStagedAt(staged, before.target.subject, before.target.point);
          const finish: IHangStaged | undefined = hangStagedAt(staged, after.target.subject, after.target.point);
          return start === undefined || finish === undefined
            ? undefined
            : stationaryHandWaypoints(start.frame(0).position, finish.frame(0).position);
        },
      };
  const support: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSupport.IParams> = {
    ...context,
    prepareAim: (
      target: IAutoMovieMotionTarget,
    ): ((t: number) => IAutoMovieMotionHumanPerformanceAim.IResult) => {
      if (target.kind !== "prop") return context.prepareAim(target);
      const place: IHangStaged | undefined = hangStagedAt(staged, target.subject, target.point);
      if (place === undefined) return context.prepareAim(target);
      return (t: number): IAutoMovieMotionHumanPerformanceAim.IResult => {
        const frame: IAutoMovieRigidTransform = place.frame(t - context.offset);
        return {
          point: frame.position,
          normal: AutoMovieEngineQuaternion.rotateVector(frame.rotation, UP),
        };
      };
    },
    params: {
      stances:
        rest > 0
          ? [
              ...stances,
              {
                contacts: last.contacts.map(
                  (
                    contact: IAutoMovieMotionHumanSupport.IContact,
                  ): IAutoMovieMotionHumanSupport.IContact => ({
                    part: contact.part,
                    target: contact.target,
                    kind: contact.kind,
                  }),
                ),
                duration: rest,
                event: HANG_HELD,
                ...(last.prefer === undefined ? {} : { prefer: last.prefer }),
                ...(last.turn === undefined ? {} : { turn: last.turn }),
              },
            ]
          : stances,
    },
  };
  let plan: IAutoMovieMotionHumanActionPlan;
  try {
    plan = planSupport(support, trajectory, props.braced === true);
  } finally {
    paired?.release();
  }
  return frictionalHang(context, props, plan);
}
