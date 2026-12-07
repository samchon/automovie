import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanAuthoring } from "../../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanDefaults } from "../../../authoring/AutoMovieMotionHumanDefaults";
import { prepareHumanBeneath } from "../../reference-frames/prepareHumanBeneath";
import type { IShareHolder } from "./IShareHolder";
import type { IShareRecourse } from "./IShareRecourse";
import type { IShareReachKey } from "./IShareReachKey";
import { prepareShareLean } from "./prepareShareLean";
import { prepareShareReach } from "./prepareShareReach";
import { handTimes } from "./handTimes";

/** Adjust one common base, then admit every grip against the adjusted body. */
export function prepareShareRecourse({
  context, props, setup, bindings, hands, prepareKeys, error,
}: IShareRecourse): readonly IAutoMovieMotionHumanPreparedPart[] {
  const defaults: IAutoMovieMotionHumanDefault.IValued | undefined =
    props.recourse === undefined
      ? AutoMovieMotionHumanDefaults.value(context, { key: "reach.recourse" })
      : undefined;
  const ladder: readonly IAutoMovieMotionHumanDefault.Recourse[] =
    props.recourse ?? (Array.isArray(defaults?.value)
      ? defaults.value as readonly IAutoMovieMotionHumanDefault.Recourse[] : []);
  if (ladder.length === 0) throw error;
  const keys: readonly IShareReachKey[] = setup.local.flatMap(
    (holder: IShareHolder, index: number): IShareReachKey[] => {
      const times: readonly number[] = handTimes(setup, holder);
      return times.map((time: number, i: number): IShareReachKey => ({
        side: holder.side,
        time,
        before: times[i - 1] ?? 0,
        after: times[i + 1] ?? props.phases.end,
        goal: {
          effector: { type: "hand", side: holder.side, surface: "wrist" },
          target: {
            type: "world",
            transform: AutoMovieEngineRigidTransform.prepareCompose(setup.at(time).frame)(
              bindings[index]!.wrist,
            ),
          },
          align: "frame",
          track: "frozen",
        },
      }));
    },
  );
  const requested: number = Number(error.axis.match(/^holders\[(\d+)\]/)?.[1]);
  const side: AutoMovieHumanSide = setup.local.find(
    (holder: IShareHolder): boolean => holder.index === requested,
  )?.side ?? setup.local[0]!.side;
  const needs: readonly IShareReachKey[] = keys.filter(
    (key: IShareReachKey): boolean => key.side === side,
  );
  for (const rung of ladder) {
    try {
      const body: IAutoMovieMotionHumanPreparedPart = rung === "lean"
        ? prepareShareLean(context, keys)
        : prepareShareReach(context, props.phases.end, needs, side, rung);
      if (body.tracks.length === 0) continue;
      const adjusted: (t: number) => IAutoMovieMotionHumanPosture =
        prepareHumanBeneath(
          AutoMovieMotionHumanAuthoring.over(context, [body]),
          props.phases.end,
        );
      return [
        body,
        ...hands(prepareKeys(adjusted)),
        ...(defaults === undefined ? [] : [prepareHumanPart({ defaults: [defaults.use] })]),
      ];
    } catch (failure: unknown) {
      if (!(failure instanceof AutoMovieMotionHumanRefusal) || failure.kind !== "reach")
        throw failure;
    }
  }
  throw error;
}
