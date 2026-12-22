import type {
  IAutoMovieMotionFrameTarget,
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanInstrumentStroke,
  IAutoMovieMotionHumanPartDrawAcross,
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanPartSided,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesBeat,
  IAutoMovieMotionHumanPhasesPaced,
  IAutoMovieMotionHumanPhasesTransport,
  IAutoMovieMotionHumanTimedOperation,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Timed instrument contacts and conducting strokes. */
export namespace AutoMovieMotionHumanInstrumentStroke {
  type HumanStickPhase = "raise" | "ready" | "contact1" | "recover";
  type HumanBowPhase = "ready" | "contact" | "lift";

  /** Each hand has its own baton frame. Size and rise describe the rebound path. */
  export interface IBeatFigure extends IAutoMovieMotionHumanInstrumentStroke.IBeatFigure {
    bars: number;
    bpm: number;
    frame: Readonly<Record<AutoMovieHumanSide, IAutoMovieMotionFrameTarget>>;
    size: number;
    rise: number;
    lead: number;
  }

  /**
   * Trace a baton's tip through its ictuses on their beats, rebounding between
   * them.
   *
   * @see https://github.com/cuthbertLab/music21/blob/40e95ae567fe8b8e35317447dc74d5cdbb2fb83d/music21/tempo.py#L791-L810 for quarter-note timing.
   */
  export function beatFigure({
    baton,
    ictuses,
    bars, bpm, frame, size, rise, lead,
    lock,
  }: IBeatFigure): IAutoMovieMotionHumanTimedOperation<
    string,
    IAutoMovieMotionHumanPartSided
  > {
    const beats: readonly IAutoMovieMotionHumanInstrumentStroke.IIctus[] =
      Array.from({ length: bars }, (): typeof ictuses => ictuses).flat();
    const names: readonly string[] = beats.map(
      (_, index: number): string => `beat.${index + 1}`,
    );
    const last: string = `beat.${beats.length}`;
    const beat: Omit<IAutoMovieMotionHumanPhasesBeat, "index"> = {
      type: "beat",
      source:
        lock === undefined
          ? { type: "tempo", bpm, offset: "interval" }
          : {
              type: "cues",
              entity: lock.of,
              mode: lock.mode ?? "regularized",
              ...(lock.event === undefined ? {} : { event: lock.event }),
            },
      count: beats.length,
      closing: bpm,
    };
    return {
      clock: {
        phases: [
          {
            name: "prepare",
            length: { ...beat, index: 0, lead },
            event: false,
          },
          { name: "raised", length: { ...beat, index: 0 }, event: false },
          ...names.map(
            (name: string, index: number): IAutoMovieMotionHumanPhases.IPhase => ({
              name,
              length: { ...beat, index: index + 1 },
            }),
          ),
        ],
      },
      operation: {
        type: "sided",
        by: { type: "holder", prop: baton },
        left: trace("left"),
        right: trace("right"),
      },
    };

    function trace(side: AutoMovieHumanSide): IAutoMovieMotionHumanPartReachArm {
      return {
        type: "reachArm",
        props: {
          side,
          stages: [
            {
              type: "trace",
              effector: { type: "held", prop: baton, site: "tip" },
              frame: frame[side],
              path: {
                type: "rebound",
                size,
                rise,
                from: { x: 0, y: 1, z: 0 },
                points: beats.map(
                  ({
                    inward,
                    up,
                  }: IAutoMovieMotionHumanInstrumentStroke.IIctus): IAutoMovieVector3 => ({
                    x: side === "right" ? inward : -inward,
                    y: up,
                    z: 0,
                  }),
                ),
              },
              times: ["raised", ...names],
              start: "raised",
              end: last,
            },
          ],
          back: "end",
        },
      };
    }
  }

  /**
   * Draw the playing hand's bow hair across one sounding point of a string.
   *
   * @see https://doi.org/10.3813/AAA.918314
   */
  export function bowHair(
    props: IAutoMovieMotionHumanInstrumentStroke.IBowHair & { hand: AutoMovieHumanSide },
  ): IAutoMovieMotionHumanPartDrawAcross<HumanBowPhase | "end"> {
    return {
      type: "drawAcross",
      props: {
        side: props.hand,
        edge: { prop: props.bow, from: "hairFrog", to: "hairTip" },
        bar: props.string,
        at: props.sounding,
        tilt: props.tilt,
        travel: props.travel,
        clearance: props.clearance,
        elbow: { type: "forearmLevel" },
        ready: "ready",
        start: "contact",
        end: "lift",
        lifted: "end",
      },
    };
  }

  /**
   * Raise a held stick, touch the surface, rebound and return the arm.
   *
   * @see https://ae.vicfirth.com/wp-content/uploads/FA-Drumset-Lessons-1-2.pdf
   */
  export function stickStroke({
    hand,
    stick,
    surface,
    height,
    raise,
    fall: fallTiming,
    rebound,
    recover,
  }: IAutoMovieMotionHumanInstrumentStroke.IStickStroke & {
    /** Seconds or steady pace to raise the stick. A free movement has no measured duration, so omission is refused. */
    raise?: number | IAutoMovieMotionHumanPhasesPaced.IPace;
    /** Seconds or steady pace to strike the surface. A free movement has no measured duration, so omission is refused. */
    fall?: number | IAutoMovieMotionHumanPhasesPaced.IPace;
    /** Seconds or steady pace to rebound to the raised height. Omit to match `fall`. */
    rebound?: number | IAutoMovieMotionHumanPhasesPaced.IPace;
    /** Seconds or steady pace to return the arm. Omit to match `raise`. */
    recover?: number | IAutoMovieMotionHumanPhasesPaced.IPace;
  }): IAutoMovieMotionHumanTimedOperation<
    HumanStickPhase,
    IAutoMovieMotionHumanPartReachArm<HumanStickPhase | "end">
  > {
    const face: IAutoMovieMotionHumanEffectorHeld = {
      type: "held",
      prop: stick,
      site: "face",
    };
    const raised: IAutoMovieMotionFrameTargetProportional = {
      type: "proportional",
      of: surface,
      // A varied height is one metre scaled by its settled factor.
      y:
        typeof height === "number"
          ? { metres: height }
          : { metres: 1, factor: height },
    };
    const travel: IAutoMovieMotionHumanPhasesTransport = {
      type: "transport",
      reach: {
        type: "effector",
        limb: hand === "left" ? "leftArm" : "rightArm",
        side: hand,
        target: raised,
        effector: face,
      },
    };
    const fall: IAutoMovieMotionHumanPhasesTransport = {
      type: "transport",
      reach: { type: "frames", from: raised, to: surface },
    };
    const resolve = (
      authored: number | IAutoMovieMotionHumanPhasesPaced.IPace | undefined,
      base: IAutoMovieMotionHumanPhasesTransport,
    ): IAutoMovieMotionHumanPhases.Length =>
      authored === undefined
        ? base
        : typeof authored === "number"
          ? authored
          : { ...base, pace: authored };
    const raiseLength: IAutoMovieMotionHumanPhases.Length = resolve(raise, travel);
    const fallLength: IAutoMovieMotionHumanPhases.Length = resolve(fallTiming, fall);
    return {
      clock: {
        phases: [
          { name: "raise", length: raiseLength, event: false },
          { name: "ready", length: fallLength },
          { name: "contact1", length: rebound === undefined ? fallLength : resolve(rebound, fall) },
          { name: "recover", length: recover === undefined ? raiseLength : resolve(recover, travel) },
        ],
      },
      operation: {
        type: "reachArm",
        props: {
          side: hand,
          stages: [
            {
              type: "goal",
              start: "ready",
              goal: { effector: face, target: raised, align: "contact" },
            },
            {
              type: "goal",
              start: "contact1",
              touch: true,
              goal: { effector: face, target: surface, align: "contact" },
            },
            {
              type: "goal",
              start: "recover",
              goal: { effector: face, target: raised, align: "contact" },
            },
          ],
          back: "end",
        },
      },
    };
  }
}
