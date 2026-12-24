import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanMartialArt,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPose,
} from "@automovie/interface";

import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSide } from "../../primitives/human/body/AutoMovieMotionHumanSide";
import type { IMartialArm } from "./IMartialArm";
import type { IMartialBeat } from "./IMartialBeat";
import { MARTIAL_FORMS } from "./MARTIAL_FORMS";
import { stretchedArm } from "./stretchedArm";

/**
 * The step, the beats and the hands of one named martial form, on any body.
 *
 * @param props The form, its stepping foot, its length and its pace.
 * @returns What the form's support and its hands play.
 */
export function martialForm(props: martialForm.IProps): martialForm.IPlayed {
  const { kind, lead } = props;
  const form = MARTIAL_FORMS[kind];
  const rear = AutoMovieMotionHumanSide.other(lead);
  const out: 1 | -1 = lead === "left" ? 1 : -1;
  const seconds: Required<martialForm.ISeconds> = {
    ...form.seconds,
    beat: form.beats[1]?.seconds ?? 0,
    back: form.beats[2]?.seconds ?? 0,
    hold: 0.2,
    ...props.seconds,
  };
  const played = beats(props, seconds);
  const shape = (
    { knees, pitch, blade = 0 }: IMartialBeat,
  ): IAutoMovieMotionHumanPose.IBodyShape => ({
    pitch,
    yaw: -out * blade,
    joints: {
      [`${lead}LowerLeg`]: { flexion: knees[0] },
      [`${rear}LowerLeg`]: { flexion: knees[1] },
    },
  });
  // Halfway out and halfway back, the bent leg passes clear of the floor.
  const raised: IAutoMovieMotionHumanPose.IBodyShape = {
    pitch: 0,
    joints: {
      [`${lead}UpperLeg`]: form.raised.hip,
      [`${lead}LowerLeg`]: { flexion: form.raised.knee },
    },
  };
  const arm = (
    side: AutoMovieHumanSide,
    { elbow, places }: IMartialArm,
    role: "lead" | "rear",
  ) =>
    AutoMovieMotionHumanReach.arm(
      stretchedArm(side, {
        elbow,
        shape: props.hands ?? form.hands,
        places: played.map((beat) => ({
          ...places[beat[role]]!,
          start: beat.at,
          ...(beat.to === undefined ? {} : { end: beat.to }),
        })),
      }),
    );
  return {
    phases: [
      { name: "shift", length: seconds.shift, event: false },
      { name: "step", length: seconds.step / 2 },
      { name: "raised", length: seconds.step / 2 },
      ...played.flatMap((beat, i): IAutoMovieMotionHumanPhases.IPhase[] => {
        const next = played[i + 1];
        return [
          ...(beat.to === undefined || beat.held === undefined ? []
            : [{ name: beat.at, length: beat.held, still: true }]),
          ...(next === undefined ? [] : [{ name: beat.to ?? beat.at, length: next.seconds }]),
        ];
      }),
      { name: "relax", length: seconds.step / 2 },
      { name: "lowered", length: seconds.step / 2 },
      { name: "returned", length: seconds.settle },
    ],
    keys: [
      { time: "raised", posture: raised },
      ...played.flatMap(({ at, to, body }) => {
        const posture = shape(body);
        const stop = to === undefined ? {} : { stop: true };
        return [{ time: at, posture, ...stop }, ...(to === undefined ? [] : [{ time: to, posture, ...stop }])];
      }),
      { time: "lowered", posture: raised },
      { time: "end", posture: "entered" },
    ],
    target: {
      type: "proportional", of: { type: "site", site: rear === "left" ? "soleLeft" : "soleRight" }, axes: "heading",
      x: { shares: { shoulderHalfWidth: out * form.step.out } },
      z: { shares: { thigh: form.step.ahead } },
    },
    ...(form.step.toes === undefined ? {} : { heading: out * form.step.toes }),
    hands: [arm(lead, form.lead, "lead"), arm(rear, form.rear, "rear")],
  };
}

/** Companion types of {@link martialForm}. */
export namespace martialForm {
  export interface IProps {
    /** The form. */
    kind: IAutoMovieMotionHumanMartialArt.Kind;

    /** The foot that steps. */
    lead: AutoMovieHumanSide;

    /** Seconds a held stance is kept. */
    hold: number;

    /**
     * Punches of a series.
     *
     * @minimum 1
     * @multipleOf 1
     */
    count: number;

    /** The shape of both hands, in place of the form's own. */
    hands?: IAutoMovieMotionHumanHand.Shape;

    /** The pace, in place of the form's own; each part alone. */
    seconds?: ISeconds;
  }

  /** The seconds of a form's parts. */
  export interface ISeconds {
    /**
     * The weight goes over the standing foot.
     *
     * @exclusiveMinimum 0
     */
    shift?: number;

    /**
     * The foot leaves and lands, out and again back.
     *
     * @exclusiveMinimum 0
     */
    step?: number;

    /**
     * One punch, the push, or the way to the second beat.
     *
     * @exclusiveMinimum 0
     */
    beat?: number;

    /**
     * The way from the second beat to the last one.
     *
     * @exclusiveMinimum 0
     */
    back?: number;

    /**
     * Each punch held out.
     *
     * @exclusiveMinimum 0
     */
    hold?: number;

    /**
     * The body comes to rest on both feet again.
     *
     * @exclusiveMinimum 0
     */
    settle?: number;
  }

  export interface IPlayed {
    phases: IAutoMovieMotionHumanPhases.IPhase[];
    keys: IAutoMovieMotionHumanBase.ISupportKey<string>[];

    /** Where the stepping sole lands. */
    target: IAutoMovieMotionFrameTarget;

    /** Degrees the landed foot turns, positive to the left. */
    heading?: number;

    /** Both arms. */
    hands: IAutoMovieMotionHumanOperand<string>[];
  }
}

/** One beat on the form's clock, with the place each arm takes from its list. */
interface IPlayedBeat {
  at: string;

  /** The end of a held beat. */
  to?: string;

  /** Seconds the beat is held. */
  held?: number;

  /** Seconds from the beat before. */
  seconds: number;
  body: IMartialBeat;
  lead: number;
  rear: number;
}

function beats(
  props: martialForm.IProps,
  seconds: Required<martialForm.ISeconds>,
): IPlayedBeat[] {
  const [set, second, last] = MARTIAL_FORMS[props.kind].beats;
  if (second === undefined)
    return [{ at: "ready", to: "relax", held: props.hold, seconds: 0, body: set!, lead: 0, rear: 0 }];
  if (last === undefined) {
    // The fist of the standing side goes first and the hands take turns.
    const punches = Array.from(
      { length: props.count },
      (_, i): IPlayedBeat => ({
        at: `stroke${i + 1}`,
        to: i + 1 === props.count ? "relax" : `draw${i + 1}`,
        held: seconds.hold,
        seconds: seconds.beat,
        body: second,
        lead: i % 2,
        rear: 1 - i % 2,
      }),
    );
    return [
      { at: "ready", seconds: 0, body: set!, lead: 0, rear: 0 },
      ...punches,
    ];
  }
  return [
    { at: "ready", seconds: 0, body: set!, lead: 0, rear: 0 },
    { at: "stroke", seconds: seconds.beat, body: second, lead: 1, rear: 1 },
    { at: "relax", seconds: seconds.back, body: last, lead: 2, rear: 2 },
  ];
}
