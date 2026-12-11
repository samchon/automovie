import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanRelease,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanDominance } from "../../authoring/AutoMovieMotionHumanDominance";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";

/**
 * Letting go: a hand opens on what it holds, and the held prop leaves it.
 *
 * The hand stays as the posture beneath carries it, the hold keeping the prop
 * in it, and opens at `open`, the decisive instant, a brief pause after the
 * entry (`PAUSE`). At `open` the prop is launched with the hand's own velocity
 * there (`AutoMovieMotionHumanCustody.launch`, aimed at the held prop's
 * velocity read on the posture beneath, `AutoMovieMotionHumanFrame.sample`),
 * so a drop from a still hand falls and one from a moving carrier carries its
 * speed.
 *
 * A prop that rests on something the hand held back (an arrow on a drawn
 * string) is loosed by `launch` instead: along its line from one of its points
 * to another, at the speed the launcher gives, plus the hand's velocity
 * (`AutoMovieMotionHumanCustody.loose`).
 *
 * It is performed over a carrier and claims only that hand. A hand that holds
 * nothing, with no prop to loose, is refused.
 */
export function release(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRelease.IParams>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, null> {
  const side: AutoMovieHumanSide = AutoMovieMotionHumanDominance.hand(
    context,
    context.params.hand,
  );
  const held: string | undefined =
    context.params.prop ?? context.entry.holds[side];
  const launch: IAutoMovieMotionHumanRelease.IParams["launch"] =
    context.params.launch;
  if (held === undefined && launch === undefined)
    return refuseHumanMotion({
      kind: "affordance",
      axis: "hand",
      value: side,
      reason: `${context.subject}'s ${side} hand holds nothing to let go of`,
      fix: "take a prop in that hand first, or release the other hand",
    });
  const phases: IAutoMovieMotionHumanPhases<"start" | "hold" | "open" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "hold", length: PAUSE, event: false },
        { name: "open", length: PAUSE },
      ],
    });
  const open: number = phases.time("open");
  const parts: IAutoMovieMotionHumanPreparedPart[] = [];
  if (held !== undefined && launch?.prop !== held)
    parts.push(
      AutoMovieMotionHumanCustody.launch(context, {
        phases,
        prop: held,
        sides: [side],
        time: "open",
        aim: {
          type: "velocity",
          velocity: AutoMovieMotionHumanFrame.prepareSample(context, {
            target: { type: "held", prop: held },
          })(open).velocity,
        },
      }),
    );
  if (launch !== undefined)
    parts.push(
      AutoMovieMotionHumanCustody.loose(context, {
        phases,
        prop: launch.prop,
        side,
        time: "open",
        from: launch.from,
        to: launch.to,
        speed: launch.speed,
      }),
    );
  return { success: true, value: AutoMovieMotionHumanAuthoring.prepare(context, {
    overlay: true,
    interrupts: {
      any: [
        {
          window: { start: "open", end: 1 },
          kind: "inertialize",
          entry: 0,
          blend: 0.15,
        },
      ],
    },
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts,
  }) };
}

/**
 * The seconds the grip holds before it opens, and the opening's: a brief
 * pause each (provisional, missing: the latency and duration of a voluntary
 * grip release).
 */
const PAUSE: number = 0.15;
