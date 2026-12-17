import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartCustodyLaunch,
  IAutoMovieMotionHumanPartCustodyLoose,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanRelease,
} from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanFrame } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanDominance } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { prepareReleaseLaunch } from "./prepareReleaseLaunch";
import { prepareReleaseLaunchLoose } from "./prepareReleaseLaunchLoose";
import { prepareReleaseLoose } from "./prepareReleaseLoose";
import { prepareReleaseOverlay } from "./prepareReleaseOverlay";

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
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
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
    }, context.offset);
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"hold" | "open">> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        { name: "hold", length: PAUSE, event: false },
        { name: "open", length: PAUSE },
      ],
    });
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<"start" | "hold" | "open" | "end"> = clock.value;
  const open: number = phases.time("open");
  const operands: (IAutoMovieMotionHumanPartCustodyLaunch<"start" | "hold" | "open" | "end"> | IAutoMovieMotionHumanPartCustodyLoose<"start" | "hold" | "open" | "end">)[] = [];
  let sample: ReturnType<ReturnType<typeof AutoMovieMotionHumanFrame.prepareSample>> | undefined;
  if (held !== undefined && launch?.prop !== held) {
    sample = AutoMovieMotionHumanFrame.prepareSample(context, {
      target: { type: "held", prop: held },
    })(open);
    if (!sample.success) {
      const prefix: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"hold">> =
        AutoMovieMotionHumanPhases.sequenceResult(context, {
          phases: [{ name: "hold", length: open, fixed: true, event: false }],
        });
      if (!prefix.success) return withContactWarnings({
        ...prefix, errors: [...sample.errors, ...prefix.errors],
      }, clock, sample);
      return withContactWarnings(
        prepareReleaseOverlay(context, {
          clocks: [prefix.value],
          tails: [[sample]],
        }),
        clock,
        prefix,
      );
    }
    operands.push({
      type: "custodyLaunch",
      props: {
        prop: held,
        sides: [side],
        time: "open",
        aim: {
          type: "velocity",
          velocity: sample.value.velocity,
        },
      },
    });
  }
  if (launch !== undefined)
    operands.push({
      type: "custodyLoose",
      props: {
        prop: launch.prop,
        side,
        time: "open",
        from: launch.from,
        to: launch.to,
        speed: launch.speed,
      },
    });
  // A sampled hand launches its held prop, and a launcher looses its own.
  const prepare: typeof prepareReleaseLaunch = sample === undefined
    ? prepareReleaseLoose
    : launch === undefined
      ? prepareReleaseLaunch
      : prepareReleaseLaunchLoose;
  // The velocity sample's findings precede the launch it aims.
  return withContactWarnings(
    prepare(context, {
      clocks: [phases],
      operands,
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
    }),
    clock,
    sample,
  );
}

/**
 * The seconds the grip holds before it opens, and the opening's: a brief
 * pause each (provisional, missing: the latency and duration of a voluntary
 * grip release).
 */
const PAUSE: number = 0.15;
