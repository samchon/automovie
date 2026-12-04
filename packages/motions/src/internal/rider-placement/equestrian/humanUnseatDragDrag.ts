import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareMixHumanPosture } from "../../../posture/internal/prepareMixHumanPosture";
import { HumanMountedFrame, prepareHumanMountedFrameContact } from "./HumanMountedFrame";
import {
  HumanUnseatFlight,
  type IHumanUnseatFlightFlight,
  prepareHumanUnseatFlightAt,
} from "./HumanUnseatFlight";
import { HUMAN_UNSEAT_POSE_DRAW } from "./HumanUnseatPose";
import type { IHumanUnseatDragDrag } from "./IHumanUnseatDragDrag";

/*
 * A drag: from the release the body is drawn over `HumanUnseatPose.DRAW` onto
 * its back behind the stirrup, the foot held in it and the head away from the
 * carrier, sliding as the carrier goes; a breakaway stirrup lets the foot go
 * at `free` and the body slides to a stop.
 * Parameter props: The inputs.
 * Returns: The plan.
 */
export function humanUnseatDragDrag(props: IHumanUnseatDragDrag): IAutoMovieMotionHumanActionPlan {
  const {
    context,
    support,
    carrier,
    seatedAt,
    release,
    side,
    lie,
    lying,
    floor,
  } = props;
  const legLength: number =
    context.body.measure.thigh + context.body.measure.shank;
  const stirrup = prepareHumanMountedFrameContact(support, props.stirrup);
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const dragged = (film: number): IAutoMovieMotionHumanPosture => {
    // The seat's posture at the release, a fresh one at each read.
    const released: IAutoMovieMotionHumanPosture = seatedAt(release);
    const foot: IAutoMovieVector3 = stirrup(film);
    const ahead: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      carrier(film).rotation,
      { x: 0, y: 0, z: 1 },
    );
    const level: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
      x: ahead.x,
      y: 0,
      z: ahead.z,
    });
    const root: IAutoMovieVector3 = {
      ...AutoMovieEngineVector3.subtract(
        foot,
        AutoMovieEngineVector3.scale(level, legLength),
      ),
      y: floor,
    };
    const yaw: number = (Math.atan2(level.x, level.z) * 180) / Math.PI;
    const shown: IAutoMovieMotionHumanPosture = {
      ...released,
      root,
      yaw,
      pitch: lying.pitch,
      roll: 0,
      joints: { ...(lying.joints as IAutoMovieMotionHumanPosture["joints"]) },
      limbs: {},
    };
    const leg: IAutoMovieHumanLimbGoal = {
      point: foot,
      bend: AutoMovieEngineVector3.add(foot, {
        x: 0,
        y: legLength,
        z: 0,
      }),
      planted: true,
    };
    return {
      ...shown,
      limbs: side === "left" ? { leftLeg: leg } : { rightLeg: leg },
    };
  };
  const freed: number | undefined =
    props.free === undefined ? undefined : release + props.free;
  const slide: IHumanUnseatFlightFlight | undefined =
    freed === undefined
      ? undefined
      : HumanUnseatFlight(
          dragged(context.offset + freed).root,
          AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.subtract(
              dragged(context.offset + freed + 1 / 240).root,
              dragged(context.offset + freed - 1 / 240).root,
            ),
            120,
          ),
          { x: 0, y: 0, z: 0 },
          floor,
        );
  const sliding: ((t: number) => IAutoMovieVector3) | undefined =
    slide === undefined ? undefined : prepareHumanUnseatFlightAt(slide);
  const end: number =
    freed === undefined
      ? release + HUMAN_UNSEAT_POSE_DRAW + lie
      : freed + slide!.stop + lie;
  const on: string = context.params.on;
  return {
    end,
    events: [
      { name: "release", time: release },
      ...(freed === undefined
        ? []
        : [{ name: "free", time: freed }]),
    ],
    contacts: [
      props.window("seat", "seat", 0, release / end, on),
      props.window(
        `${side}Foot`,
        "plant",
        0,
        freed === undefined ? 1 : freed / end,
        on,
      ),
      props.window(
        "back",
        "lie",
        (release + HUMAN_UNSEAT_POSE_DRAW) / end,
        1,
      ),
    ],
    base: { kind: "lying" },
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      const clamped: number = Math.max(0, Math.min(end, t));
      if (clamped <= release) return seatedAt(clamped);
      if (freed !== undefined && clamped > freed)
        return {
          ...dragged(context.offset + freed),
          root: sliding!(clamped - freed),
          limbs: {},
        };
      const shown: IAutoMovieMotionHumanPosture = dragged(
        context.offset + clamped,
      );
      return clamped >= release + HUMAN_UNSEAT_POSE_DRAW
        ? shown
        : prepareMixHumanPosture(
            seatedAt(release),
            shown,
          )(share((clamped - release) / HUMAN_UNSEAT_POSE_DRAW));
    },
  };
}
