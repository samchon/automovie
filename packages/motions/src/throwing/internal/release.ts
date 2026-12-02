import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanRelease,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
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
export const release: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanRelease.IParams> =
  AutoMovieMotionHumanAuthoring.law({
    name: "release",
    overlay: true,
    // Anything may follow once the hand has opened.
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
    plan: act,
  });

/*
 * The release's act.
 * Parameter context: The release over its carrier.
 * Returns: The act.
 * Refuses a hand that holds nothing when no prop is loosed.
 */
function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRelease.IParams>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const side: AutoMovieHumanSide = context.params.hand ?? "right";
  const held: string | undefined =
    context.params.prop ?? context.entry.holds[side];
  const launch: IAutoMovieMotionHumanRelease.IParams["launch"] =
    context.params.launch;
  if (held === undefined && launch === undefined)
    throw new AutoMovieMotionHumanRefusal({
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
  const parts: IAutoMovieMotionHumanAuthoring.IPart[] = [];
  if (held !== undefined && launch?.prop !== held)
    parts.push(
      AutoMovieMotionHumanCustody.launch(context, {
        phases,
        prop: held,
        sides: [side],
        time: "open",
        aim: {
          type: "velocity",
          velocity: AutoMovieMotionHumanFrame.sample(context, {
            target: { type: "held", prop: held },
            seconds: open,
          }).velocity,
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
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts,
  };
}

/*
 * The seconds the grip holds before it opens, and the opening's: a brief
 * pause each (provisional, missing: the latency and duration of a voluntary
 * grip release).
 */
const PAUSE: number = 0.15;
