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
import { HumanMount } from "./HumanMount";
import { HumanMountOnFrame } from "./HumanMountOnFrame";
import { HumanMountPlace } from "./HumanMountPlace";
import { HumanMountPush } from "./HumanMountPush";
import { humanFrameTurn } from "../../posture/internal/humanFrameTurn";
import { STAND_TOE_OUT } from "../../compose/locomotion/STAND_TOE_OUT";
import { WALK_LIFT } from "../../compose/locomotion/WALK_LIFT";

/*
 * The flight's reader of each leg.
 * Parameter props: What the flight reads from the climb.
 * Returns: Each leg's goal at a second of the climb; each ankle's distance from
 * its hip as it leaves is read once.
 */
export function prepareHumanMountFlight(
  props: HumanMountFlight.IProps,
): Record<AutoMovieHumanSide, (t: number) => HumanMountFlight.IFlown> {
  const { body, hips, places, push }: HumanMountFlight.IProps = props;
  const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const roll: HumanMountPush.IRoll | undefined = props.onFloor[push]
    ? props.left()
    : undefined;
  const lift: number = WALK_LIFT * m.hipHeight;
  const standingReach: number = HumanMount.SWING_REACH * (m.thigh + m.shank);
  const pole = HumanMountPush.preparePole(body);
  function startOf(
    side: AutoMovieHumanSide,
  ): Pick<HumanMount.IFoot, "ankle" | "yaw"> {
    return props.onFloor[side]
      ? {
          ankle: side === push ? roll!.goal.point : props.floor[side],
          yaw: props.yaw + (side === "left" ? STAND_TOE_OUT : -STAND_TOE_OUT),
        }
      : props.starts[side];
  }
  const starts = { left: startOf("left"), right: startOf("right") };
  function departure(side: AutoMovieHumanSide): number {
    return AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(
        starts[side].ankle,
        hips(props.frameAt(props.flight[side][0]))[side],
      ),
    );
  }
  const departed = { left: departure("left"), right: departure("right") };
  const { share: shareOf }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  function prepareSide(
    side: AutoMovieHumanSide,
  ): (t: number) => HumanMountFlight.IFlown {
    const [leaves, arrives]: readonly [number, number] = props.flight[side];
    const length: number = arrives - leaves;
    const over: IAutoMovieVector3 | undefined =
      props.astride && side === push ? props.over : undefined;
    const leg: ReturnType<typeof HumanMount.prepareLeg> =
      HumanMount.prepareLeg(body, side);
    const away: number = departed[side];
    const rolling = side === push ? roll : undefined;
    const landingPole: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      places[side].foot.bend,
      hips(props.frameAt(arrives))[side],
    );
    const fly = HumanMount.prepareFlightTravel(
      starts[side],
      places[side].foot,
      lift,
      over,
    );
    return (t: number): HumanMountFlight.IFlown => {
      const share: number = shareOf((t - leaves) / length);
      const pelvis: HumanMountOnFrame.Frame = props.frameAt(t);
      const facing: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        humanFrameTurn(pelvis.yaw),
        { x: 0, y: 0, z: 1 },
      );
      const hip: IAutoMovieVector3 = hips(pelvis)[side];
      const trajectory = fly(Math.min(1, Math.max(0, share)));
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
      const foot: Pick<HumanMount.IFoot, "ankle" | "yaw"> =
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
          bend: pole(
            hip,
            foot.ankle,
            facing,
            landingPole,
            share,
          ),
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

/*
 * A swinging leg's trajectory in getting onto a high seat (`HumanMountOn`): the
 * ankle travels from where it leaves to its place (`HumanMount.between`), kept
 * a little short of the leg's straight reach, the knee bending toward a pole
 * that turns from where an unturned hip points it to the rest's own
 * (`HumanMountPush.pole`), and a pushing foot turning from its roll back to its
 * rest's own turn. Its toes are not yet turned down (`HumanMountPush.tip`).
 */
export namespace HumanMountFlight {
  /*
   * What a leg's flight reads from the climb.
   */
  export interface IProps {
    /*
     * The body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * Each leg's flight, the seconds it leaves and arrives.
     */
    flight: Record<AutoMovieHumanSide, readonly [number, number]>;

    /*
     * The pelvis at an instant.
     */
    frameAt: (t: number) => HumanMountOnFrame.Frame;

    /*
     * The hip joints of the current pelvis frame, world metres.
     */
    hips: (
      frame: HumanMountOnFrame.Frame,
    ) => Record<AutoMovieHumanSide, IAutoMovieVector3>;

    /*
     * Each foot's floor place, world metres.
     */
    floor: Record<AutoMovieHumanSide, IAutoMovieVector3>;

    /*
     * Whether each foot starts on the floor.
     */
    onFloor: Record<AutoMovieHumanSide, boolean>;

    /*
     * Each foot where it starts off the floor.
     */
    starts: Record<AutoMovieHumanSide, HumanMount.IFoot>;

    /*
     * Each foot's place on the seated body.
     */
    places: Record<AutoMovieHumanSide, HumanMountPlace.IPlace>;

    /*
     * The second each foot starts to bear on its rest.
     */
    bearing: Record<AutoMovieHumanSide, number>;

    /*
     * The pushing leg.
     */
    push: AutoMovieHumanSide;

    /*
     * The pushing foot as it leaves the floor.
     */
    left: () => HumanMountPush.IRoll;

    /*
     * The heading the climb starts from, degrees.
     */
    yaw: number;

    /*
     * Whether the seat is sat astride.
     */
    astride: boolean;

    /*
     * The point the far foot crosses the seat over, world metres.
     */
    over: IAutoMovieVector3;
  }

  /*
   * A swinging leg's goal at an instant, before its toes turn down.
   */
  export interface IFlown {
    /*
     * How far through its flight the leg is, 0 to 1.
     */
    ratio: number;

    /*
     * The leg's hip joint, world metres.
     */
    hip: IAutoMovieVector3;

    /*
     * The leg's goal.
     */
    goal: IAutoMovieHumanLimbGoal;
  }
}
