import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { STAND_TOE_OUT } from "../../foot-support/STAND_TOE_OUT";
import { WALK_LIFT } from "../../locomotion/WALK_LIFT";
import { FORWARD } from "../../reference-frames/FORWARD";
import { humanFrameTurn } from "../../reference-frames/humanFrameTurn";
import { HUMAN_MOUNT_SWING_REACH } from "./HUMAN_MOUNT_SWING_REACH";
import type { IHumanMountFlightFlown } from "./IHumanMountFlightFlown";
import type { IHumanMountFlightProps } from "./IHumanMountFlightProps";
import type { IHumanMountFoot } from "./IHumanMountFoot";
import type { IHumanMountOnFrameFrame } from "./IHumanMountOnFrameFrame";
import type { IHumanMountPushRoll } from "./IHumanMountPushRoll";
import { prepareHumanMountFlightTravel } from "./prepareHumanMountFlightTravel";
import { prepareHumanMountLeg } from "./prepareHumanMountLeg";
import { prepareHumanMountPushPole } from "./prepareHumanMountPushPole";

/**
 * The flight's reader of each leg.
 * Parameter props: What the flight reads from the climb.
 * Returns: Each leg's goal at a second of the climb; each ankle's distance from
 * its hip as it leaves is read once.
 */
export function prepareHumanMountFlight(
  props: IHumanMountFlightProps,
): Record<AutoMovieHumanSide, (t: number, pelvis?: IHumanMountOnFrameFrame) => IHumanMountFlightFlown> {
  const { body, hips, places, push }: IHumanMountFlightProps = props;
  const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const roll: IHumanMountPushRoll | undefined = props.onFloor[push]
    ? props.left()
    : undefined;
  const lift: number = WALK_LIFT * m.hipHeight;
  const standingReach: number = HUMAN_MOUNT_SWING_REACH * (m.thigh + m.shank);
  const pole: ReturnType<typeof prepareHumanMountPushPole> = prepareHumanMountPushPole(
    body,
  );
  function startOf(
    side: AutoMovieHumanSide,
  ): Pick<IHumanMountFoot, "ankle" | "yaw"> {
    return props.onFloor[side]
      ? {
          ankle: side === push ? roll!.goal.point : props.floor[side],
          yaw: props.yaw + (side === "left" ? STAND_TOE_OUT : -STAND_TOE_OUT),
        }
      : props.starts[side];
  }
  const starts: Record<AutoMovieHumanSide, ReturnType<typeof startOf>> = {
    left: startOf("left"),
    right: startOf("right"),
  };
  function departure(side: AutoMovieHumanSide): number {
    return AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(
        starts[side].ankle,
        hips(props.frameAt(props.flight[side][0]))[side],
      ),
    );
  }
  const departed: Record<AutoMovieHumanSide, number> = {
    left: departure("left"),
    right: departure("right"),
  };
  const { share: shareOf }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  function prepareSide(
    side: AutoMovieHumanSide,
  ): (t: number, pelvis?: IHumanMountOnFrameFrame) => IHumanMountFlightFlown {
    const [leaves, arrives]: readonly [number, number] = props.flight[side];
    const length: number = arrives - leaves;
    const over: IAutoMovieVector3 | undefined =
      props.astride && side === push ? props.over : undefined;
    const leg: ReturnType<typeof prepareHumanMountLeg> =
      prepareHumanMountLeg(body, side);
    const away: number = departed[side];
    const rolling: IHumanMountPushRoll | undefined = side === push
      ? roll
      : undefined;
    const landingPole: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      places[side].foot.bend,
      hips(props.frameAt(arrives))[side],
    );
    const fly: ReturnType<typeof prepareHumanMountFlightTravel> = prepareHumanMountFlightTravel(
      starts[side],
      places[side].foot,
      lift,
      over,
    );
    return (t: number, pelvis: IHumanMountOnFrameFrame = props.frameAt(
      t,
    )): IHumanMountFlightFlown => {
      const share: number = shareOf((t - leaves) / length);
      const facing: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        humanFrameTurn(pelvis.yaw),
        FORWARD,
      );
      const hip: IAutoMovieVector3 = hips(pelvis)[side];
      const trajectory: ReturnType<typeof fly> = fly(
        Math.min(1, Math.max(0, share)),
      );
      // The swinging ankle keeps within the leg's reach of its hip, a
      // little short of straight: a trajectory past it leaves the limb fit to
      // snap between the poses on its reach. A leg that left the floor
      // straighter than that, as an extended push leaves it, bends to it
      // over the swing rather than at once. A foot coming onto its rest
      // keeps the rest's own distance from the hip, which its place admitted
      // within the sitting band (`HumanMountPlace`): the cap never moves the
      // ball off the rest it bears on.
      const fromHip: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        trajectory.ankle,
        hip,
      );
      const span: number = AutoMovieEngineVector3.length(fromHip);
      const short: number = Math.max(
        standingReach,
        places[side].tread
          ? AutoMovieEngineVector3.distance(places[side].foot.ankle, hip)
          : 0,
      );
      const reach: number = short + Math.max(0, away - short) * (1 - share);
      const foot: Pick<IHumanMountFoot, "ankle" | "yaw"> =
        span <= reach
          ? trajectory
          : {
              ...trajectory,
              ankle: AutoMovieEngineVector3.add(
                hip,
                AutoMovieEngineVector3.scale(fromHip, reach / span),
              ),
            };
      // The knee bends toward its pole, turning from where an unturned hip
      // points it to the rest's own pole as the foot swings.
      const laid: IAutoMovieHumanLimbGoal = leg(
        {
          ...foot,
          bend: pole(hip, foot.ankle, facing, landingPole, share),
        },
        places[side].rests && t >= props.bearing[side],
      );
      // The pushing foot leaves as it was rolled and turns back to its
      // rest's own turn over the swing, its toes straightening.
      const goal: IAutoMovieHumanLimbGoal =
        rolling !== undefined && laid.rotation !== undefined
          ? {
              ...laid,
              rotation: AutoMovieEngineQuaternion.prepareSlerp(
                rolling.goal.rotation ?? laid.rotation,
                laid.rotation,
              )(share),
            }
          : laid;
      return { ratio: share, hip, goal };
    };
  }
  return { left: prepareSide("left"), right: prepareSide("right") };
}
