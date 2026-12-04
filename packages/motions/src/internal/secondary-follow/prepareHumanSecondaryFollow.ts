import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanSecondary,
} from "@automovie/interface";
import { requireHumanSecondaryChain } from "./requireHumanSecondaryChain";
import {
  AutoMovieMotionHumanDefaults,
} from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareHumanFollow } from "../action-preparation/prepareHumanFollow";
import { humanInfluenceKeys } from "../../authoring/internal/humanInfluenceKeys";

/** Admit the swinging chain and prepare its driven joint tracks. */
export function prepareHumanSecondaryFollow<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanSecondary.IFollow<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  requireHumanSecondaryChain(context.body, props.driver, props.chain);
  const frequency: IAutoMovieMotionHumanDefault.INumbered | undefined =
    props.frequency === undefined
      ? AutoMovieMotionHumanDefaults.number(context, {
          key: "secondary.frequency",
        })
      : undefined;
  const damping: IAutoMovieMotionHumanDefault.INumbered | undefined =
    props.damping === undefined
      ? AutoMovieMotionHumanDefaults.number(context, {
          key: "secondary.damping",
        })
      : undefined;
  const hertz: number = props.frequency ?? frequency!.value;
  const ratio: number = props.damping ?? damping!.value;
  if (!(hertz > 0))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "frequency",
      value: hertz,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: null,
        unit: "Hz",
        open: "minimum",
      },
      reason: `a chain cannot follow at a natural frequency of ${hertz} Hz`,
      fix: "give a positive natural frequency",
    });
  if (!(ratio >= 0))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "damping",
      value: ratio,
      feasible: { kind: "range", minimum: 0, maximum: null, unit: "" },
      reason: `a damping ratio of ${ratio} feeds the swing instead of damping it`,
      fix: "give a damping ratio of 0 or more: 1 settles without overshoot",
    });
  return prepareHumanPart({
    tracks: prepareHumanFollow(context, {
      driver: props.driver,
      chain: props.chain,
      frequency: hertz,
      damping: ratio,
      window: humanInfluenceKeys(
        props.phases.influence({ start: props.start, end: props.end }),
      ),
    }),
    defaults: [
      ...(frequency === undefined ? [] : [frequency.use]),
      ...(damping === undefined ? [] : [damping.use]),
    ],
  });
}
