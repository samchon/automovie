import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import type { IHumanLimbKey } from "../IHumanLimbKey";
import { prepareFitHumanLimbKey } from "../prepareFitHumanLimbKey";
import { prepareHumanCurve } from "../prepareHumanCurve";
import { radiansHumanCurve } from "../radiansHumanCurve";
import type { IFittedKey } from "./IFittedKey";
import type { ITimePlacement } from "./ITimePlacement";
import { pedalReach } from "./pedalReach";

/** Fit each distinct rocker placement once, then give its curves action seconds. */
export function preparePedalLeg(
  context: IAutoMovieMotionHumanActionContext,
  side: IAutoMovieMotionHumanFoot.IPedal["side"],
  site: string,
  times: readonly ITimePlacement[],
): IAutoMovieMotionHumanPreparedLimb {
  const { body, entry } = context;
  const limb = `${side}Leg` as const;
  const bendBone = `${side}LowerLeg` as const;
  const bend: IAutoMovieVector3 =
    preparePoseBones(body, [bendBone])(entry.pose)[
      AutoMovieEngineBoneIndex[bendBone]
    ]!.worldPosition;
  const fit: ReturnType<typeof prepareFitHumanLimbKey> = prepareFitHumanLimbKey(
    {
      body,
      limb,
      command: "AutoMovieMotionHumanFoot.pedal",
      ...(context.work === undefined ? {} : { work: context.work }),
    },
    [{}],
  );
  const seeds: Map<IAutoMovieMotionHumanFoot.IPlacement, ReturnType<typeof fit>> = new Map();
  const keys: IFittedKey[] = times.map(({ type, time, placement }, index): IFittedKey => {
    const { ankle, rotation } = placement;
    let seed: ReturnType<typeof fit> | undefined = seeds.get(placement);
    if (seed === undefined) {
      const key: IHumanLimbKey = {
        type, time, pose: entry.pose,
        goal: { point: ankle, rotation, bend, reach: "exact" },
      };
      try {
        seed = fit(key, index);
      } catch (error: unknown) {
        if (!(error instanceof AutoMovieMotionHumanRefusal) || error.kind !== "reach")
          throw error;
        throw pedalReach(site, error.reason);
      }
      seeds.set(placement, seed);
    }
    return { type, time, ankle, rotation, swivel: seed.swivel, twist: seed.twist ?? 0 };
  });
  return {
    type: "limb",
    limb,
    start: times[0]!.time,
    end: times.at(-1)!.time,
    position: prepareHumanCurve({
      type: "vector",
      keys: keys.map(({ type, time, ankle }: IFittedKey) => ({
        type,
        time,
        value: ankle,
      })),
    }),
    rotation: prepareHumanCurve({
      type: "rotation",
      keys: keys.map(({ type, time, rotation }: IFittedKey) => ({
        type,
        time,
        value: rotation,
      })),
    }),
    swivel: radiansHumanCurve(
      prepareHumanCurve({
        type: "scalar",
        angle: true,
        keys: keys.map(({ type, time, swivel }: IFittedKey) => ({
          type,
          time,
          value: swivel,
        })),
      }),
    ),
    twist: radiansHumanCurve(
      prepareHumanCurve({
        type: "scalar",
        keys: keys.map(({ type, time, twist }: IFittedKey) => ({
          type,
          time,
          value: twist,
        })),
      }),
    ),
  };
}
