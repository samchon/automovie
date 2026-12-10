import { AutoMovieEngineMath } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanVariationProfiled,
  IAutoMovieMotionHumanWalkGait,
  IAutoMovieMotionHumanWalkParams,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanEntry } from "../../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanVariation } from "../../../authoring/AutoMovieMotionHumanVariation";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { WALK_FROUDE } from "../../gait-admission/WALK_FROUDE";
import { planHumanGait } from "../../gait-admission/planHumanGait";
import { walkWalking } from "../../locomotion/walkWalking";
import { prepareStepMedium } from "../../medium-gait/prepareStepMedium";
import type { IStepLocomotionStage as IPlaceStepLocomotionStepLocomotionStage } from "../place-step-locomotion/IStepLocomotionStage";
import { prepareStepLocomotionEntry } from "../place-step-locomotion/prepareStepLocomotionEntry";
import { prepare as prepareStepLocomotionTurnPrepare } from "../prepare-step-locomotion-turn/prepare";
import type { Facing as PrepareStepLocomotionFacing } from "./Facing";
import type { IRouteLeg as IPrepareStepLocomotionRouteLeg } from "./IRouteLeg";
import type { IStepLocomotion as IPrepareStepLocomotionStepLocomotion } from "./IStepLocomotion";
import { admitOptions as prepareStepLocomotionAdmitOptions } from "./admitOptions";
import { atPoint as prepareStepLocomotionAtPoint } from "./atPoint";
import { enterGait as prepareStepLocomotionEnterGait } from "./enterGait";
import { heading as prepareStepLocomotionHeading } from "./heading";
import { prepareFacing as prepareStepLocomotionPrepareFacing } from "./prepareFacing";
import { splitRoute as prepareStepLocomotionSplitRoute } from "./splitRoute";
import { travelGait as prepareStepLocomotionTravelGait } from "./travelGait";
import { unsupported as prepareStepLocomotionUnsupported } from "./unsupported";
import { walkOrigin as prepareStepLocomotionWalkOrigin } from "./walkOrigin";

/**
 * Prepare the stepped variants of Step.locomote. An ordinary walk uses the
 * existing walk command.
 *
 * Holden's Motion-Matching (57b7250, controller.cpp, desired_velocity_update
 * and desired_rotation_update) uses separate travel and facing requests.
 * For a reversal from rest at a waypoint, use the shared step-turn gait:
 * Hase and Stein (1999), doi:10.1152/jn.1999.81.6.2914, Fig. 9.
 */
export function prepare(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanStep.IMeasureLocomote,
  opening?: number,
): IPrepareStepLocomotionStepLocomotion | undefined {
  const { root, yaw }: typeof context.entry.posture = context.entry.posture;
  const origin: IAutoMovieVector3 = prepareStepLocomotionWalkOrigin(
    context.entry,
  );
  const route: readonly IPrepareStepLocomotionRouteLeg[] = prepareStepLocomotionSplitRoute(
    origin,
    props.path ?? [],
  );
  const first: IAutoMovieVector3 | undefined = route[0]?.via[0] ?? route[0]?.to;
  prepareStepLocomotionAdmitOptions(props);
  const moving: boolean = props.entry === "moving";
  const authoredFacing: IAutoMovieMotionHumanStep.IMeasureLocomote["facing"] = props.facing;
  const alongPath: boolean = authoredFacing === undefined || authoredFacing === "path";
  const ordinary: boolean = alongPath && props.face === undefined &&
    (first === undefined || Math.abs(AutoMovieEngineMath.wrapDegrees(prepareStepLocomotionHeading(origin, first) - yaw)) <= 90);
  // Existing staged walk consumers supply a fixed yaw or arrival heading.
  // Keep their original timing law for a single travelling leg.
  const fixedWalk: boolean = props.ground === undefined && first !== undefined &&
    (authoredFacing === undefined || authoredFacing === "path" ||
      authoredFacing.type === "yaw" || authoredFacing.type === "world") &&
    (!alongPath || props.face !== undefined);
  let fixedGroundWalk: boolean = false;
  if (
    props.ground !== undefined && first !== undefined && route[0]?.via.length === 0 &&
    props.face === undefined && authoredFacing !== undefined && authoredFacing !== "path" &&
    authoredFacing.type === "yaw"
  ) {
    const travel: number = prepareStepLocomotionHeading(origin, first);
    fixedGroundWalk =
      Math.abs(AutoMovieEngineMath.wrapDegrees(travel - yaw)) < 90 &&
      Math.abs(AutoMovieEngineMath.wrapDegrees(travel - authoredFacing.yaw)) < 90;
  }
  if (
    props.mode === "walk" &&
    !moving &&
    props.turn === undefined &&
    props.profile === undefined &&
    (props.medium?.length ?? 0) === 0 &&
    route.length <= 1 &&
    (ordinary || fixedWalk || fixedGroundWalk)
  )
    return undefined;
  // Only the rest-to-rest walk planner keeps a partner's step times.
  if (props.entrain !== undefined)
    throw prepareStepLocomotionUnsupported("entrain", null, "entrain a walk from rest to rest along one leg");
  if (props.ground !== undefined)
    throw prepareStepLocomotionUnsupported("ground", null, "walk from rest to rest facing the path, or give one destination ahead of both the entry and fixed yaw");

  AutoMovieMotionHumanEntry.base(context, ["standing"]);
  const certify: ReturnType<typeof prepareStepLocomotionTurnPrepare> | undefined =
    moving
      ? prepareStepLocomotionTurnPrepare(context, first, opening ?? 0)
      : undefined;
  if (!moving) AutoMovieMotionHumanEntry.planted(context);
  const support: IAutoMovieMotionHumanEntryState.ISupport | undefined =
    context.entry.supports.find(
      (contact): boolean =>
        (contact.part === "leftFoot" || contact.part === "rightFoot") &&
        contact.support.kind !== "ground",
    );
  if (support !== undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "base",
      value: support.support.kind,
      reason: `the ${support.part} bears on a ${support.support.kind}`,
      fix: "enter standing on a level floor",
    });
  const facing: PrepareStepLocomotionFacing = prepareStepLocomotionPrepareFacing(
    props,
    yaw,
  );
  const face: number | undefined =
    props.face ??
    (first === undefined ? prepareStepLocomotionAtPoint(facing, root, yaw) : undefined);
  if (first === undefined && face === undefined)
    throw prepareStepLocomotionUnsupported("path", null, "supply a path for the gait to travel");
  if (
    first === undefined &&
    AutoMovieEngineMath.wrapDegrees(face! - yaw) === 0
  )
    return { end: 0, stages: [] };

  const profile: IAutoMovieMotionHumanVariationProfiled | undefined =
    props.profile === undefined
      ? undefined
      : AutoMovieMotionHumanVariation.profile(context, props.profile);
  const gait: IAutoMovieMotionHumanWalkGait = prepareStepLocomotionTravelGait(
    context,
    props,
    profile,
  );
  const turning: IAutoMovieMotionHumanWalkGait =
    gait.swing <= 1 ? gait : walkWalking(WALK_FROUDE.normal);
  const through: ReturnType<typeof prepareStepMedium> =
    prepareStepMedium(context, props.medium ?? []);
  const stages: IPlaceStepLocomotionStepLocomotionStage[] = [];
  const offset: number = context.offset + (opening ?? 0);
  const successor: ReturnType<typeof prepareStepLocomotionEntry> | undefined =
    route.length > 1 ? prepareStepLocomotionEntry(context.body) : undefined;
  let entry: IAutoMovieMotionHumanActionContext["entry"] = context.entry;
  let at: number = 0;
  function stage(
    params: IAutoMovieMotionHumanWalkParams,
    pattern: IAutoMovieMotionHumanWalkGait,
    lead?: AutoMovieHumanSide,
  ): IPlaceStepLocomotionStepLocomotionStage {
    const from: IAutoMovieVector3 = prepareStepLocomotionWalkOrigin(entry);
    const medium: ReturnType<typeof through> = through(
      pattern,
      from,
      params.to === entry.posture.root ? from : (params.via?.[0] ?? params.to),
    );
    const gaitPlan: IAutoMovieMotionHumanActionPlan = medium.apply(planHumanGait(
      {
        ...context,
        entry,
        offset: offset + at,
        params: {
          ...params,
          ...(props.armSwing === undefined ? {} : { armSwing: props.armSwing }),
          ...(props.elbows === undefined ? {} : { elbows: props.elbows }),
          ...(props.stride === undefined ? {} : { stride: props.stride }),
        },
      },
      { gait: medium.gait },
      lead,
    ));
    const plan: IAutoMovieMotionHumanActionPlan = prepareStepLocomotionEnterGait(
      gaitPlan,
      entry,
    );
    const firstStage: boolean = stages.length === 0;
    if (firstStage) certify?.(plan);
    const result: IPlaceStepLocomotionStepLocomotionStage = {
      start: at,
      plan,
      ...(firstStage && moving ? { moving: true } : {}),
    };
    stages.push(result);
    at += plan.end;
    return result;
  }
  if (first === undefined) stage({ to: root, face: face! }, turning, props.lead);
  for (const [index, leg] of route.entries()) {
    const next: IPrepareStepLocomotionRouteLeg | undefined = route[index + 1];
    const travelled: IPlaceStepLocomotionStepLocomotionStage = stage(
      {
        to: leg.to,
        via: leg.via,
        ...(facing === undefined ? {} : { facing }),
        ...(next !== undefined || face === undefined ? {} : { face }),
      },
      gait,
      index === 0 ? props.lead : undefined,
    );
    if (next === undefined) continue;
    entry = successor!(entry, travelled.plan, offset + at);
    if (facing === undefined) {
      const from: IAutoMovieVector3 = prepareStepLocomotionWalkOrigin(entry);
      const toward: IAutoMovieVector3 = next.via[0] ?? next.to;
      if (from.x !== toward.x || from.z !== toward.z) {
        const turned: IPlaceStepLocomotionStepLocomotionStage = stage(
          {
            to: entry.posture.root,
            face: prepareStepLocomotionHeading(from, toward),
          },
          turning,
        );
        entry = successor!(entry, turned.plan, offset + at);
      }
    }
  }
  return { end: at, stages, ...(profile === undefined ? {} : { profile }) };
}
