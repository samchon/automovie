import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesTransport,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

import { reachLength } from "../../../../internal/play/reachLength";
import { AutoMovieMotionHumanHand } from "../hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanPose } from "../pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanReach } from "../reach/AutoMovieMotionHumanReach";

/** A gesture's preparation, stroke, hold and retraction on one clock. */
export namespace AutoMovieMotionHumanGesture {
  /** A gesture this builder declares, or a stroke that a production authored whole. */
  export type Props =
    | IAutoMovieMotionHumanGesture.IPalmsTogether
    | IAutoMovieMotionHumanGesture.IFistPump
    | IAutoMovieMotionHumanGesture.INod
    | IAutoMovieMotionHumanGesture.IShakeHead
    | IAutoMovieMotionHumanGesture.IChinLift
    | IAutoMovieMotionHumanGesture.IStroke;

  /** Accept a fully authored stroke or build the stroke of a named gesture. */
  export function prepareStroke(props: Props): IAutoMovieMotionHumanGesture.IStroke {
    if ("operations" in props) return props;
    switch (props.kind) {
      case "palmsTogether":
        return preparePalmsTogether(props);
      case "fistPump":
        return prepareFistPump(props);
      case "nod":
        return prepareHeadSwing(props, headAngles(props.swing, bent), false);
      case "shakeHead":
        return prepareHeadSwing(props, headAngles(props.swing, turned[props.side]), true);
      case "chinLift":
        return prepareChinLift(props);
    }
  }

  /** Swing the head from the entered attitude and back to it, once a repetition. */
  function prepareHeadSwing(
    props: IAutoMovieMotionHumanGesture.IHeadSwing,
    angles: IAutoMovieMotionHumanPose.Angles,
    opposite: boolean,
  ): IAutoMovieMotionHumanGesture.IStroke {
    const { count, cycle, keep, hold, manner } = props;
    return {
      clock: {
        phases: [
          { name: "prepare", length: 0, event: false },
          { name: "strokeStart", length: cycle * count },
          { name: "strokeEnd", length: hold, still: true },
          { name: "retract", length: 0 },
        ],
        ...(manner === undefined ? {} : { manner }),
      },
      operations: [AutoMovieMotionHumanPose.add<IAutoMovieMotionHumanGesture.Instant>({
        angles,
        start: "strokeStart",
        end: "strokeEnd",
        repeat: { count, opposite, ...(keep === undefined ? {} : { keep }) },
      })],
    };
  }

  /** Bend the head back once, hold it there and let it return. */
  function prepareChinLift(props: IAutoMovieMotionHumanGesture.IChinLift): IAutoMovieMotionHumanGesture.IStroke {
    const { lift, approach, retract = approach, hold, manner } = props;
    return {
      clock: {
        phases: [
          { name: "prepare", length: approach, event: false },
          { name: "strokeStart", length: 0, still: true },
          { name: "strokeEnd", length: hold, still: true },
          { name: "retract", length: retract },
        ],
        ...(manner === undefined ? {} : { manner }),
      },
      operations: [AutoMovieMotionHumanPose.add<IAutoMovieMotionHumanGesture.Instant>({
        angles: headAngles(lift, raised),
        start: "start",
        end: "end",
        rise: { start: "start", end: "strokeStart" },
        fall: { start: "retract", end: "end" },
      })],
    };
  }

  type Clinical = readonly [flexion: number, abduction: number, twist: number];

  function bent(degrees: number): Clinical {
    return [degrees, 0, 0];
  }

  function raised(degrees: number): Clinical {
    return [-degrees, 0, 0];
  }

  /** A positive twist of the head, the neck and the trunk turns left. */
  const turned = {
    left: (degrees: number): Clinical => [0, 0, degrees],
    right: (degrees: number): Clinical => [0, 0, -degrees],
  } as const;

  /** What each joint gives to a movement of the head, on that movement's axis. */
  function headAngles(
    { head, neck, chest }: IAutoMovieMotionHumanGesture.IHeadShare,
    on: (degrees: number) => Clinical,
  ): IAutoMovieMotionHumanPose.Angles {
    return {
      head: on(head),
      ...(neck === undefined ? {} : { neck: on(neck) }),
      ...(chest === undefined ? {} : { chest: on(chest) }),
    };
  }

  function preparePalmsTogether(
    props: IAutoMovieMotionHumanGesture.IPalmsTogether,
  ): IAutoMovieMotionHumanGesture.IStroke {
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
    const prepareLength: IAutoMovieMotionHumanPhases.Length = reachLength(props.approach, travel);
    const retractLength: IAutoMovieMotionHumanPhases.Length = props.retract === undefined
      ? prepareLength
      : reachLength(props.retract, travel);
    return {
      clock: {
        phases: [
          { name: "prepare", length: prepareLength },
          { name: "strokeStart", length: 0, still: true },
          { name: "strokeEnd", length: props.hold, still: true, fixed: true },
          { name: "retract", length: retractLength },
        ],
        ...(props.manner === undefined ? {} : { manner: props.manner }),
      },
      operations: [AutoMovieMotionHumanReach.meet({
        contact: "palms", site: props.site,
        times: { contact: "strokeStart", release: "retract", back: "end" },
      })],
    };
  }

  /** Build a bilateral fist-pump stroke with neutral inward-palm facing and side-mirrored lateral placement. */
  function prepareFistPump(props: IAutoMovieMotionHumanGesture.IFistPump): IAutoMovieMotionHumanGesture.IStroke {
    type Instant = IAutoMovieMotionHumanGesture.Instant;
    const { side, count, cycle, hold, pump } = props;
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
    const top: IAutoMovieMotionFrameTarget = {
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
    };
    const bottom: IAutoMovieMotionFrameTarget = {
      type: "proportional",
      of: top,
      axes: "heading",
      y: { shares: { forearm: -pump.drop } },
      facing: bottomFacing,
    };
    const goalTop = { effector: { type: "hand" as const, side, surface: "fist" as const }, target: top, align: "frame" as const };
    const goalBottom = { effector: { type: "hand" as const, side, surface: "fist" as const }, target: bottom, align: "frame" as const };
    const travel: IAutoMovieMotionHumanPhasesTransport = {
      type: "transport",
      reach: {
        type: "effector",
        limb: side === "left" ? "leftArm" : "rightArm",
        side,
        target: top,
        effector: goalTop.effector,
      },
    };
    const prepareLength: IAutoMovieMotionHumanPhases.Length = reachLength(props.approach, travel);
    const retractLength: IAutoMovieMotionHumanPhases.Length = props.retract === undefined
      ? prepareLength
      : reachLength(props.retract, travel);
    const stages: IAutoMovieMotionHumanReach.IStage<Instant>[] = [
      { type: "goal", start: "strokeStart", goal: goalTop },
      { type: "stroke", start: "strokeStart", end: "strokeEnd", count, stroke: { type: "between", from: goalTop, to: goalBottom } },
      { type: "goal", start: "strokeEnd", end: "retract", goal: goalTop },
    ];
    return {
      clock: {
        phases: [
          { name: "prepare", length: prepareLength, ...(typeof prepareLength === "number" ? { fixed: true } : {}), event: false },
          { name: "strokeStart", length: cycle * count, fixed: true },
          { name: "strokeEnd", length: hold, still: true, fixed: true },
          { name: "retract", length: retractLength, ...(typeof retractLength === "number" ? { fixed: true } : {}) },
        ],
        ...(props.manner === undefined ? {} : { manner: props.manner }),
      },
      operations: [
        AutoMovieMotionHumanReach.arm<Instant>({ side, stages, start: "start", back: "end" }),
        AutoMovieMotionHumanHand.shape<Instant>({
          side,
          shape: "fist",
          start: "strokeStart",
          end: "retract",
        }),
      ],
    };
  }
}
