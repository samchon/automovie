import {
  AutoMovieEngineQuaternion,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGymMachine,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedDrive,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanEntry } from "../../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanPhases } from "../../../authoring/AutoMovieMotionHumanPhases";
import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { composeHumanPropSite } from "../../object-articulation/composeHumanPropSite";
import { prepareHumanObjectAffordance } from "../../object-articulation/prepareHumanObjectAffordance";
import { prepareReadPreparedScalar } from "../../prepared-track-sampling/prepareReadPreparedScalar";
import { prepareHumanCurve } from "../../prepared-tracks/prepareHumanCurve";
import { UP } from "../../reference-frames/UP";
import { HUMAN_RIDE_TAKE } from "../../rider-placement/riding/HUMAN_RIDE_TAKE";
import { createHumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../../human-refusal-diagnostics/HumanMotionBound";

/** Bind one prepared articulation clock to the machine and the seated contact reader. */
export function prepareMachineRide(
  context: IAutoMovieMotionHumanActionContext,
  sites: IAutoMovieMotionHumanGymMachine.ISites,
  phases: IAutoMovieMotionHumanPhases<string>,
  joints: readonly IMachineTravel[],
  decisive: string,
): IAutoMovieMotionHumanPrepared {
  AutoMovieMotionHumanEntry.base(context, ["seated"]);
  const entered = context.entry.base;
  if (entered.kind !== "seated" || entered.seat?.carrier !== sites.on || entered.seat?.point !== sites.seat)
    throw createHumanMotionAbort({
      kind: "base", axis: "seat", value: sites.seat,
      reason: "the rider must enter on the declared machine seat",
      fix: "sit on the same machine and seat before the cycle begins",
    });
  AutoMovieMotionHumanEntry.free(context, { side: "left", axis: "hands.left" });
  AutoMovieMotionHumanEntry.free(context, { side: "right", axis: "hands.right" });
  HumanMotionBound.least("ready", phases.time("ready"), HUMAN_RIDE_TAKE, "s");
  const machine: IAutoMovieMotionHumanPropReader = context.prop(sites.on);
  if (machine.prop.fixed !== true || machine.prop.articulate === undefined)
    throw createHumanMotionAbort({
      kind: "affordance", axis: "on", value: sites.on,
      reason: "the equipment must expose its own articulations on a fixed base",
      fix: "stage a fixed rowing ergometer or exercise bike with its moving parts",
    });
  const named = new Map(machine.prop.affordances?.map((site: IAutoMovieAffordance) => [site.id, site] as const));
  if (sites.feet.left === sites.feet.right || sites.hands.left === sites.hands.right)
    throw createHumanMotionAbort({
      kind: "affordance", axis: "on", value: sites,
      reason: "each foot and hand needs its own station on the machine",
      fix: "name the separate left and right material sites",
    });
  const started: Readonly<Record<string, number>> = machine.state?.(context.offset) ?? {};
  const drives: readonly IAutoMovieMotionHumanPreparedDrive[] = joints.map(
    ({ id, kind, keys, followers }: IMachineTravel): IAutoMovieMotionHumanPreparedDrive => {
      const joint: IAutoMovieAffordance | undefined = named.get(id);
      if (joint?.kind !== kind)
        throw createHumanMotionAbort({
          kind: "affordance", axis: id, value: joint?.kind,
          reason: `the mechanism requires a declared ${kind}`,
          fix: "name the modeled articulation",
        });
      for (const site of followers)
        if (named.get(site)?.rides !== id)
          throw createHumanMotionAbort({
            kind: "affordance", axis: id, value: site,
            reason: "the material site must ride the driven joint",
            fix: "name the support that the modeled mechanism actually moves",
          });
      const origin: number = started[id] ?? 0;
      const absolute: AutoMovieEngineMotionKeyCurve.IKey[] = keys.map((key) => ({ ...key, value: origin + key.value }));
      if (kind === "slider")
        for (const key of absolute)
          HumanMotionBound.within(id, key.value, 0, joint.travel ?? 0, "m", "both");
      return { prop: sites.on, articulation: id, travel: prepareHumanCurve({ type: "scalar", keys: absolute }) };
    },
  );
  const read = drives.map(({ articulation, travel }) => ({
    articulation, at: prepareReadPreparedScalar(travel),
  }));
  const state = (film: number): Readonly<Record<string, number>> => {
    const values: Record<string, number> = { ...started };
    for (const { articulation, at } of read) values[articulation] = at(film - context.offset);
    return values;
  };
  const bodyReader: IAutoMovieMotionHumanPropReader = {
    ...machine,
    state,
    prop: {
      ...machine.prop,
      point(id: string): (t: number, travel: Readonly<Record<string, number>>) => IAutoMovieMotionHumanProp.IPlacedPoint | undefined {
        const material = prepareHumanObjectAffordance(machine.prop, id);
        if (material.articulated === undefined) return machine.prop.point?.(id) ?? (() => undefined);
        return (film: number, travel: Readonly<Record<string, number>>): IAutoMovieMotionHumanProp.IPlacedPoint | undefined => {
          const site: IAutoMovieAffordance | undefined = material.articulated!(travel);
          if (site === undefined) return undefined;
          const posed = composeHumanPropSite(machine.frame(film), site.frame.translation, site.frame.rotation);
          return {
            point: posed.position, rotation: posed.rotation,
            normal: AutoMovieEngineQuaternion.rotateVector(posed.rotation, UP),
          };
        };
      },
    },
  };
  const fitted = AutoMovieMotionHumanBase.seatedRide({
    ...context,
    prop: (subject: string): IAutoMovieMotionHumanPropReader => subject === sites.on ? bodyReader : context.prop(subject),
  }, {
    on: sites.on, seat: sites.seat, feet: sites.feet, hands: sites.hands,
    duration: phases.end, placeFeet: true,
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: fitted.base,
    parts: [prepareHumanPart({ drives })],
    decisive,
  });
}

interface IMachineTravel {
  id: string;
  kind: "crank" | "slider";
  keys: readonly AutoMovieEngineMotionKeyCurve.IKey[];
  followers: readonly string[];
}
