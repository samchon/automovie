import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesPaced,
  IAutoMovieMotionHumanPhasesTransport,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

import { AutoMovieMotionHumanHand } from "../hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanReach } from "../reach/AutoMovieMotionHumanReach";

/** A gesture's preparation, stroke, hold and retraction on one clock. */
export namespace AutoMovieMotionHumanGesture {
  /** Explicit seconds or a steady pace over the compiler-measured reach. */
  export type ReachTiming = number | IAutoMovieMotionHumanPhasesPaced.IPace;

  export interface IPalmsTogether {
    kind: "palmsTogether";
    /** Position and orientation of the joined palms. */
    site: IAutoMovieMotionFrameTarget;
    /** Seconds the palms remain together. */
    hold: number;
    /** Seconds or steady pace to bring the palms together. Omit for compiler transport timing. */
    approach?: ReachTiming;
    /** Seconds or steady pace to retract the hands. Omit to match `approach`. */
    retract?: ReachTiming;
  }

  export interface IFistPump {
    kind: "fistPump";
    /** Arm performing the pump; lateral placement and palm orientation mirror by side. */
    side: AutoMovieHumanSide;
    /** Number of downward-and-upward pump cycles, at least one. */
    count: number;
    /** Seconds held at the top of the final pump. */
    hold: number;
    /** Authored placement and drop relative to the performer, or omit for chest-height defaults. */
    pump?: IAutoMovieMotionHumanGesture.IParamsPump;
    /** Hand shape during the stroke; defaults to `"fist"`. */
    shape?: IAutoMovieMotionHumanHand.Shape;
  }

  /** Accept a fully authored stroke or build a semantic paired-palm or fist-pump stroke. */
  export function prepareStroke(
    props: IPalmsTogether | IFistPump | IAutoMovieMotionHumanGesture.IStroke,
  ): IAutoMovieMotionHumanGesture.IStroke {
    if ("operations" in props) return props;
    if (props.kind === "fistPump") return prepareFistPump(props);
    const travel: IAutoMovieMotionHumanPhasesTransport = {
      type: "transport",
      reach: {
        type: "effector",
        limb: "leftArm",
        side: "left",
        target: props.site,
        effector: { type: "hand", side: "left", surface: "palm" },
      },
    };
    const resolve = (authored: ReachTiming | undefined): IAutoMovieMotionHumanPhases.Length =>
      authored === undefined
        ? travel
        : typeof authored === "number"
          ? authored
          : { ...travel, pace: authored };
    const prepareLength: IAutoMovieMotionHumanPhases.Length = resolve(props.approach);
    const retractLength: IAutoMovieMotionHumanPhases.Length = props.retract === undefined
      ? prepareLength
      : resolve(props.retract);
    return {
      clock: {
        phases: [
          { name: "prepare", length: prepareLength },
          { name: "strokeStart", length: 0, still: true },
          { name: "strokeEnd", length: props.hold, still: true, fixed: true },
          { name: "retract", length: retractLength },
        ],
      },
      operations: [AutoMovieMotionHumanReach.meet({
        contact: "palms", site: props.site,
        times: { contact: "strokeStart", release: "retract", back: "end" },
      })],
    };
  }

  /** Build a bilateral fist-pump stroke with neutral inward-palm facing and side-mirrored lateral placement. */
  function prepareFistPump(props: IFistPump): IAutoMovieMotionHumanGesture.IStroke {
    type Instant = IAutoMovieMotionHumanGesture.Instant;
    const { side, hold, pump } = props;
    const count: number = Math.max(1, Math.round(props.count));
    const sign: number = side === "left" ? 1 : -1;
    // Neutral fist orientation: palm normal (+Z) faces inward toward midline
    // while the knuckle axis (+Y) pitches with the forearm from raised at the
    // top of the pump to level forward at the bottom of the drop.
    const topFacing = {
      y: { x: 0, y: 1, z: 1 },
      z: { x: -sign, y: 0, z: 0 },
    };
    const bottomFacing = {
      y: { x: 0, y: 0, z: 1 },
      z: { x: -sign, y: 0, z: 0 },
    };
    const top: IAutoMovieMotionFrameTarget = pump
      ? {
          type: "proportional",
          of: { type: "root" },
          axes: "heading",
          x: {
            ...pump.place.out,
            ...(pump.place.out.metres === undefined
              ? {}
              : { metres: sign * pump.place.out.metres }),
            ...(pump.place.out.shares === undefined
              ? {}
              : {
                  shares: Object.fromEntries(
                    Object.entries(pump.place.out.shares).map(
                      ([key, value]) => [key, sign * value],
                    ),
                  ),
                }),
          },
          y: pump.place.up,
          z: pump.place.forward,
          facing: topFacing,
        }
      : {
          type: "proportional",
          of: { type: "link", link: "chest" },
          axes: "heading",
          x: { shares: { shoulderHalfWidth: sign * 1.1 } },
          y: { metres: 0.15 },
          z: { shares: { forearm: 0.85 } },
          facing: topFacing,
        };
    const bottom: IAutoMovieMotionFrameTarget = {
      type: "proportional",
      of: top,
      axes: "heading",
      y: { shares: { forearm: -(pump?.drop ?? 0.35) } },
      facing: bottomFacing,
    };
    const goalTop = { effector: { type: "hand" as const, side, surface: "fist" as const }, target: top, align: "frame" as const };
    const goalBottom = { effector: { type: "hand" as const, side, surface: "fist" as const }, target: bottom, align: "frame" as const };
    const stages: IAutoMovieMotionHumanReach.IStage<Instant>[] = [
      { type: "goal", start: "strokeStart", goal: goalTop },
      { type: "stroke", start: "strokeStart", end: "strokeEnd", count, stroke: { type: "between", from: goalTop, to: goalBottom } },
      { type: "goal", start: "strokeEnd", end: "retract", goal: goalTop },
    ];
    return {
      clock: {
        phases: [
          { name: "prepare", length: 0.3, fixed: true, event: false },
          { name: "strokeStart", length: 0.35 * count, fixed: true },
          { name: "strokeEnd", length: hold, still: true, fixed: true },
          { name: "retract", length: 0.3, fixed: true },
        ],
      },
      operations: [
        AutoMovieMotionHumanReach.arm<Instant>({ side, stages, start: "start", back: "end" }),
        AutoMovieMotionHumanHand.shape<Instant>({
          side,
          shape: props.shape ?? "fist",
          start: "strokeStart",
          end: "retract",
        }),
      ],
    };
  }
}
