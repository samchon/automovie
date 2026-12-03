import { AutoMovieEngineMotionPlantedSpring } from "@automovie/engine";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Prepare the vault's planted-pole response or refuse the approach. */
export function poleVaultSwing(props: poleVaultSwing.IProps): poleVaultSwing.ISwing {
  const outcome: AutoMovieEngineMotionPlantedSpring.Outcome = prepare(props);
  if (!outcome.success)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "run",
      value: props.run,
      reason: `at ${props.run.toFixed(2)} m/s ${outcome.reason}`,
      fix: "run faster into the vault, or grip lower",
    });
  return outcome.value;
}

export namespace poleVaultSwing {
  export const STEP: number = AutoMovieEngineMotionPlantedSpring.STEP;

  /** A pole rated at 80 kg buckles at about 800 N (Linthorne 2000, Eq. 2). */
  export const RATING: number = 800 / 80;

  export type IPlane = AutoMovieEngineMotionPlantedSpring.IPlane;
  export type ISample = AutoMovieEngineMotionPlantedSpring.ISample;
  export type ISwing = AutoMovieEngineMotionPlantedSpring.ISwing;

  export interface IProps extends Omit<
    AutoMovieEngineMotionPlantedSpring.IProps,
    "stiffness"
  > {
    /** The approach speed, metres per second, for a refusal. */
    run: number;
  }

  /** Judge a candidate grip against the same response used in the displayed vault. */
  export function integrate(props: IProps): IGripTrial {
    const outcome: AutoMovieEngineMotionPlantedSpring.Outcome = prepare(props);
    return { failure: outcome.success ? null : outcome.reason };
  }
}

/** The grip search needs only a pass or refusal. */
interface IGripTrial {
  failure: string | null;
}

/** The vaulter's body stiffness is 250 N/m in Linthorne's Eq. 3 model. */
function prepare(props: poleVaultSwing.IProps): AutoMovieEngineMotionPlantedSpring.Outcome {
  return AutoMovieEngineMotionPlantedSpring.prepare({
    ...props,
    stiffness: 250,
  });
}
