import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanCut,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPose,
} from "../authoring";

/** Stand can take over when the throwing arm begins recovery. */
const DARTS_CUTS: IAutoMovieMotionHumanPrepared["interrupts"] =
  AutoMovieMotionHumanCut.table({
    rows: [{ target: "stand", window: "fromRelax", blend: "smooth" }],
  });

/** Target darts action templates. */
export namespace AutoMovieMotionHumanDarts {
  /** One staged delivery of a held sporting dart. */
  export interface IThrow {
    /** The sporting dart already in the selected hand. */
    dart: string;
    /** The hand holding the dart at entry. */
    side: AutoMovieHumanSide;
    /** The scoring site on the placed dartboard. */
    board: IAutoMovieMotionFrameTargetSite & { entity: string };
    /** Seconds from release to the nominal board arrival. */
    flight: number;
    /** Seconds from entry to the ready arm key. */
    prepare: number;
    /** Seconds from ready to release. */
    deliver: number;
    /** Seconds from release to the follow-through key. */
    follow: number;
    /** Seconds from follow-through back to the entry arm. */
    recover: number;
    /** Clinical joint angles for the throwing arm at the ready key. */
    ready: IAutoMovieMotionHumanPosture["joints"];
    /** Clinical joint angles for the throwing arm at release. */
    released: IAutoMovieMotionHumanPosture["joints"];
    /** Clinical joint angles for the throwing arm at the follow-through key. */
    followed: IAutoMovieMotionHumanPosture["joints"];
  }

  /**
   * Deliver a held sporting dart toward a dartboard from planted feet.
   *
   * Key the throwing arm at `ready`, `release` and `relax`. Custody ends
   * at `release`. The hand opens and relaxes within follow-through. The dart's
   * origin flies from its displayed grip toward the board site. Custody applies the
   * shared skill and seeded arrival scatter. The arm keys and clock stay
   * authored. A stand may cut in from `relax`.
   *
   * @param context The thrower, held dart, board site, arm keys and clock.
   * @returns The delivery plan with one launch and `release` decisive.
   * @throws {AutoMovieMotionHumanRefusal} On an unsupported stance, missing
   *   dart custody, or timing, joint or aim inputs refused by the commands.
   * @see https://doi.org/10.1371/journal.pone.0088536 Nasu, Matsuo and Kadota (2014), release timing and throwing-arm trajectory.
   * @mechanics delegated
   */
  export function throwDart(
    context: IAutoMovieMotionHumanActionContext<IThrow>,
  ): IAutoMovieMotionHumanPrepared {
    const { dart, side, board, flight, prepare, deliver, follow, recover } =
      context.params;
    const { ready, released, followed } = context.params;
    AutoMovieMotionHumanEntry.base(context, ["standing"]);
    AutoMovieMotionHumanEntry.planted(context);
    AutoMovieMotionHumanEntry.held(context, { prop: dart, side, axis: "dart" });
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "prepare" | "ready" | "release" | "relax" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "prepare", length: prepare, fixed: true, event: false },
        { name: "ready", length: deliver, fixed: true },
        { name: "release", length: follow, fixed: true },
        { name: "relax", length: recover, fixed: true },
      ],
    });
    const base: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanBase.entered(context, { phases });
    const entry: IAutoMovieMotionHumanPosture = {
      ...context.entry.posture,
      limbs: {},
    };
    const arm: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanPose.keys(
      context,
      {
        phases,
        channels: [`${side}Arm`],
        keys: [
          { time: "start", posture: entry },
          {
            time: "ready",
            posture: { ...entry, joints: { ...entry.joints, ...ready } },
          },
          {
            time: "release",
            posture: { ...entry, joints: { ...entry.joints, ...released } },
          },
          {
            time: "relax",
            posture: { ...entry, joints: { ...entry.joints, ...followed } },
          },
          { time: "end", posture: entry },
        ],
      },
    );
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base,
      parts: [
        arm,
        AutoMovieMotionHumanCustody.launch(
          AutoMovieMotionHumanAuthoring.over(context, [base, arm]),
          {
            phases,
            prop: dart,
            sides: [side],
            time: "release",
            aim: { type: "target", target: board, duration: flight },
          },
        ),
        AutoMovieMotionHumanHand.shape(context, {
          phases,
          side,
          shape: "flat",
          start: "release",
          end: "relax",
        }),
      ],
      decisive: "release",
      interrupts: DARTS_CUTS,
    });
  }
}
