import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRoman,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { prepareMixHumanPosture } from "../../../posture/internal/prepareMixHumanPosture";
import { HumanMountedFrame, type IHumanMountedFrameReader } from "./HumanMountedFrame";
import { humanRomanStanceSpan } from "./humanRomanStance";
import { prepareHumanRomanStance } from "./prepareHumanRomanStance";

/*
 * Roman riding (`IAutoMovieMotionHumanRoman`): each foot planted on its own
 * horse's moving seat, the root standing over their middle at the hip's height,
 * facing their mean heading; the stand is reached from the entry over `step` by
 * a minimum-jerk share. A stance the legs cannot span, wider than both legs or
 * narrower than the hips, is refused at any sampled second of the hold.
 * Register `HumanRoman` to use it.
 */
export const HumanRoman: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanRoman> =
  {
    name: "roman",
    interrupts: {},
    plan: planHumanRoman,
  };

/*
 * The law's context.
 */
type Context = IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRoman>;

/*
 * Admit the times and the span, then sample.
 */
function planHumanRoman(context: Context): IAutoMovieMotionHumanActionPlan {
  const params: IAutoMovieMotionHumanRoman = context.params;
  const step: number = params.step ?? 0.6;
  AutoMovieMotionHumanRefusal.Bound.above("hold", params.hold, 0, "s");
  AutoMovieMotionHumanRefusal.Bound.least("step", step, 0, "s");
  const left: IHumanMountedFrameReader = HumanMountedFrame(
    context.prop(params.left),
    params.left,
    params.frame,
  );
  const right: IHumanMountedFrameReader = HumanMountedFrame(
    context.prop(params.right),
    params.right,
    params.frame,
  );
  const m = context.body.measure;
  const [narrowest, widest] = humanRomanStanceSpan(m);
  const duration: number = step + params.hold;
  for (let k: number = 0; k <= 16; ++k) {
    const film: number = context.offset + step + (params.hold * k) / 16;
    const span: number = AutoMovieEngineVector3.distance(
      left(film).position,
      right(film).position,
    );
    if (span > widest || span < narrowest)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "right",
        value: span,
        feasible: {
          kind: "range",
          minimum: narrowest,
          maximum: widest,
          unit: "m",
        },
        reason: `the two seats are ${span.toFixed(3)} m apart at ${film.toFixed(3)} s, outside the stance the legs span`,
        fix: "drive the two horses closer together, side by side",
      });
  }
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  // A stance that takes no time is the stance from the start.
  const immediate: boolean = step === 0;
  const stance: ReturnType<typeof prepareHumanRomanStance> =
    prepareHumanRomanStance(m, entry);
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const stand = (film: number): IAutoMovieMotionHumanPosture =>
    stance(left(film), right(film));
  return {
    end: duration,
    events: [{ name: "standing", time: step }],
    contacts: [
      {
        part: "leftFoot",
        kind: "plant",
        start: step / duration,
        end: 1,
        support: { kind: "prop", subject: params.left },
      },
      {
        part: "rightFoot",
        kind: "plant",
        start: step / duration,
        end: 1,
        support: { kind: "prop", subject: params.right },
      },
    ],
    base: { kind: "standing" },
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      const clamped: number = Math.max(0, Math.min(duration, t));
      const film: number = context.offset + clamped;
      return immediate || clamped >= step
        ? stand(film)
        : prepareMixHumanPosture(entry, stand(film))(share(clamped / step));
    },
  };
}
