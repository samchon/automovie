import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanDominance } from "../../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import { declareHumanTargetFrame } from "../../reference-frames/declareHumanTargetFrame";
import type { IExerciseBout } from "./IExerciseBout";
import type { IExerciseBoutProps } from "./IExerciseBoutProps";
import { repetitionsOf } from "./repetitionsOf";
import { footPlaces } from "./footPlaces";

/** Step onto a raised surface one foot at a time, and off it again. */
export function stepUpBout(props: IExerciseBoutProps): IExerciseBout {
  const { count, on, side, tempo }: IExerciseBoutProps = props;
  const trail: AutoMovieHumanSide = AutoMovieMotionHumanDominance.other(side);
  const up: IAutoMovieMotionHumanPhases.Length = {
    type: "part",
    of: tempo.concentricDuration,
    share: 0.5,
  };
  const down: IAutoMovieMotionHumanPhases.Length = {
    type: "part",
    of: tempo.eccentricDuration,
    share: 0.5,
  };
  // The lead thigh lifts over a bent knee under a pitched trunk (provisional).
  const climbing: IAutoMovieMotionHumanExerciseKey.IShape = {
    trunk: { pitch: 10 },
    [side]: { hip: 60, knee: 80 },
  };
  const steps: readonly number[] = repetitionsOf(count);
  return {
    phases: [
      { name: "enter", length: up, event: false },
      ...steps.flatMap((n) => [
        { name: `stepOn${n}`, length: up },
        { name: `top${n}`, length: down },
        { name: `stepOff${n}`, length: down },
        { name: `down${n}`, length: n === count ? 0 : up },
      ]),
    ],
    keys: steps.flatMap((n) => [
      { time: `stepOn${n}`, posture: climbing, stop: true },
      { time: `top${n}`, posture: {}, stop: true },
      { time: `stepOff${n}`, posture: climbing, stop: true },
      { time: `down${n}`, posture: {}, stop: true },
    ]),
    contacts: [
      ...footPlaces(
        side,
        steps.map((n) => ({ leave: `stepOn${n}`, time: `down${n}` })),
      ),
      ...footPlaces(
        trail,
        steps.map((n) => ({ leave: `top${n}`, time: `stepOff${n}` })),
      ),
      ...steps.flatMap((n) => [
        raised(side, `stepOn${n}`, `down${n}`),
        raised(trail, `top${n}`, `stepOff${n}`),
      ]),
    ],
    balance: "static",
  };

  /**
   * A foot on the surface, half a forearm and hand in from its near edge so that
   * the whole sole bears (provisional).
   */
  function raised(
    foot: AutoMovieHumanSide,
    start: string,
    end: string,
  ): IAutoMovieMotionHumanBase.ISupportContact<string> {
    const edge: IAutoMovieMotionFrameTarget = {
      type: "surfacePatch",
      of: declareHumanTargetFrame(on!),
      placement: { type: "depth", from: { type: "root" }, share: 0 },
    };
    return {
      effector: { type: "foot", side: foot, point: "sole" },
      target: {
        type: "proportional",
        of: { type: "root" },
        axes: "heading",
        x: {
          from: {
            type: "site",
            site: foot === "left" ? "soleLeft" : "soleRight",
          },
        },
        y: { from: edge },
        z: { from: edge, shares: { forearm: 0.5, hand: 0.5 } },
      },
      start,
      end,
    };
  }
}
