import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { readPreparedHumanPlan } from "../../action-preparation/readPreparedHumanPlan";
import { trajectoryArmGoal } from "../../arm-placement/trajectoryArmGoal";
import type { ArmFitInput } from "../../arm-pose-planning/ArmFitInput";
import { humanArmPlannedTogether } from "../../arm-pose-planning/humanArmPlannedTogether";
import { captureHumanArmFitInput } from "../../arm-targeting/captureHumanArmFitInput";
import { readHumanArmFrameGrid } from "../../arm-trajectory/readHumanArmFrameGrid";
import { prepareHumanArmSwing } from "../../arm-trajectory/swing/prepareHumanArmSwing";
import { prepareSitHandMeet } from "../../body-kinematics/prepareSitHandMeet";
import { prepareArms as seatedHandsPrepareArms } from "../../body-kinematics/seated-hands/prepareArms";
import { prepareFlattened } from "../../body-kinematics/seated-hands/prepareFlattened";
import type { IProps as ISitHandMeetProps } from "../../seated-placement/sit-hand-meet/IProps";
import type { IHumanMountOnTrajectoriesProps } from "./IHumanMountOnTrajectoriesProps";
import type { IHumanMountRiderFree } from "./IHumanMountRiderFree";
import type { IMountPalmStation } from "./IMountPalmStation";
import { humanSwungLegPlan } from "./humanSwungLegPlan";
import { prepareHumanMountRiderFreeHands } from "./prepareHumanMountRiderFreeHands";

/**
 * The limb trajectories laid over a climb onto a high seat (`HumanMountOn`): a
 * swinging leg is keyed in joint space where its world trajectory leaves the leg's
 * range (`HumanSwungLeg`), since a trajectory over a saddle asks the ankle past
 * what the hip reaches and a fit pinned there flips its knee; and the hands go
 * from hanging to the thighs over the climb as planned trajectories
 * (`trajectoryArmGoal`), the way a low sit lays them. The plan's thigh goals are
 * where the hands come to rest, and the planner lays the way there clear of the
 * trunk as it rises, leans, swings and turns onto the seat, and of the swung
 * leg. The trajectory starts with the climb: an arm held at its entry angles while
 * the pelvis rises toward the stirrup has no planned clearance and passes into
 * the hips before any trajectory begins; fitted frame by frame on a goal ramp, the
 * forearm crossed the spine. A palm resting on a thigh rests anywhere on its
 * front: the region the palm may land in spans the thigh's middle half about
 * the front's mid station (`thighFront`, at half the thigh), so a rider's hand
 * slides along the splayed thigh where the forearm would otherwise graze the
 * trunk at the one point. On a fitted material seat, that rest starts at
 * the supported seated phase. An entry arm first obstructing a rising thigh
 * does not establish a palm hold while either thigh is still settling.
 * Parameter props: The climb's plan, its timing and the swinging legs.
 * Returns: The plan with its swung legs and its hands' trajectories.
 */
export function HumanMountOnTrajectories(
  props: IHumanMountOnTrajectoriesProps,
): ReturnType<typeof readPreparedHumanPlan> {
  const { body, climb, crossing, duration }: IHumanMountOnTrajectoriesProps =
    props;
  // The climb writes its lower body from local time alone. The swing search,
  // wrist goals and arm bases can ask for the same stance independently.
  let lower: Map<number, IAutoMovieMotionHumanPosture> | undefined = new Map();
  const posture: IAutoMovieMotionHumanActionPlan.Read = (
    t,
    projection,
    evaluation,
  ) => {
    if (lower === undefined)
      return props.plan.posture(t, projection, evaluation);
    const prior: IAutoMovieMotionHumanPosture | undefined = lower.get(t);
    if (prior !== undefined) return prior;
    const placed: IAutoMovieMotionHumanPosture = props.plan.posture(t);
    lower.set(t, placed);
    return placed;
  };
  const swung: IAutoMovieMotionHumanActionPlan = humanSwungLegPlan(
    body,
    { ...props.plan, posture },
    props.swing,
  );
  const approach: Omit<ISitHandMeetProps, "side"> = {
    body,
    entry: props.pose,
    end: climb,
  };
  const meetings: Partial<Record<AutoMovieHumanSide, number>> | undefined =
    props.materialSeat === undefined && crossing === undefined
      ? prepareSitHandMeet({
          ...approach,
          sides: ["left", "right"],
        })(swung.posture)
      : undefined;
  // The far palm waits for its thigh to finish crossing onto its support and
  // rests at the climb's end, on a thigh that is still: met the instant the
  // foot lands, the hand chased the thigh down its swing, and on m1 the
  // descending thigh swept 1.0 mm into the reaching forearm. Other palms
  // meet the rising thigh or rest at the climb's end.
  function span(
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanArmPlanned.ISpan {
    let ready: number = climb;
    if (props.materialSeat === undefined && crossing?.side === side)
      ready = Math.max(climb, crossing.landing);
    else if (props.materialSeat === undefined) {
      const meet: number | undefined =
        meetings === undefined
          ? prepareSitHandMeet({ ...approach, side })(swung.posture)
          : meetings[side];
      if (meet !== undefined && meet > 0 && meet < climb) ready = meet;
    }
    if (props.materialSeat !== undefined && crossing?.side !== side)
      return { start: 0, ready, relax: duration, end: duration };
    // A free climb carries the thigh independently of the hand. The
    // hand's own travel can be short even as the knee swings past it.
    // Resolve that moving obstacle on the arm planner's frame grid.
    const swing: ReturnType<typeof props.swing> = props.swing(side);
    const instants: number[] = [
      ...props.plan.events.map(
        ({ time }: IAutoMovieMotionHumanActionPlan["events"][number]): number => time,
      ),
      ...(swing === null ? [] : swing),
      ...(crossing === undefined ? [] : [crossing.apex, crossing.landing]),
    ].filter((t: number): boolean => t > 0 && t < ready)
      .sort((a: number, b: number): number => a - b);
    return {
      start: 0,
      ready,
      knots: readHumanArmFrameGrid(0, ...instants, ready),
      relax: duration,
      end: duration,
    };
  }
  // Read the same displayed thigh for the first meeting and for the palm
  // goal. A swing may replace the world ankle goal with joint keys.
  const arms: ReturnType<typeof seatedHandsPrepareArms> =
    seatedHandsPrepareArms(body, props.palms);
  // The crossing leg's airborne key coincides with the open arm of
  // prepareHumanMountOnFrame. A direct reach to the final lap would
  // discard that opening while the thigh passes under the hand.
  const via: number | undefined = crossing !== undefined &&
    crossing.apex > 0 && crossing.apex < climb ? crossing.apex : undefined;
  const side: AutoMovieHumanSide = crossing?.side ?? "left";
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const flatten: ReturnType<typeof prepareFlattened> =
    prepareFlattened(body, ["left", "right"]);
  function open(t: number): IAutoMovieHumanLimbGoal {
    const frame: IAutoMovieMotionHumanPosture = swung.posture(t);
    const released: IAutoMovieMotionHumanPosture =
      prepareHumanArmSwing(body, [side])(flatten(frame, 1));
    const hand: "leftHand" | "rightHand" = `${side}Hand`;
    const free: IHumanMountRiderFree =
      prepareHumanMountRiderFreeHands(body, [hand])(
        released,
      )[AutoMovieCoreBoneIndex[hand]]!;
    return { point: free.position, rotation: free.rotation, bend: free.pole! };
  }
  const opened: IAutoMovieHumanLimbGoal | undefined = via === undefined
    ? undefined
    : open(via);
  // The mount defines its lower body solely by local time. At each requested
  // station resolve both thighs once for the arm bases and their goals.
  let stations: Map<number, IAutoMovieMotionHumanPosture> | undefined = new Map();
  function station(t: number): IAutoMovieMotionHumanPosture {
    const prepared: IAutoMovieMotionHumanPosture | undefined = stations?.get(t);
    if (prepared !== undefined) return prepared;
    // Placement cannot predict the final stirrup motions. Read the legs
    // again and keep the palms only where the displayed posture agrees.
    const base: IAutoMovieMotionHumanPosture = swung.posture(t);
    const shared: Map<number, IMountPalmStation> | undefined =
      stations === undefined ? undefined : props.palmStations;
    const prior: IMountPalmStation | undefined = shared?.get(t);
    const input: ArmFitInput | undefined = shared === undefined
      ? undefined
      : captureHumanArmFitInput(base, prior?.input);
    const seated: IAutoMovieMotionHumanPosture = prior !== undefined && input === prior.input
      ? prior.seated
      : arms(base, 1);
    if (input !== undefined && prior === undefined)
      shared!.set(t, { input, seated });
    const result: IAutoMovieMotionHumanPosture = opened === undefined || t !== via
      ? seated
      : { ...seated, limbs: { ...seated.limbs, [`${side}Arm`]: opened } };
    stations?.set(t, result);
    return result;
  }
  const bearing: IAutoMovieMotionHumanActionPlan = {
    ...swung,
    posture: station,
    preparePosture: (channels): IAutoMovieMotionHumanActionPlan.Read => {
      if (channels.includes("leftArm") || channels.includes("rightArm"))
        return station;
      const read: IAutoMovieMotionHumanActionPlan.Read =
        swung.preparePosture?.(channels) ?? swung.posture;
      // An arm solver reading its base replaces the wrist goals itself.
      // Only the finger channels still need the flattened hand shape.
      if (!channels.includes("leftHand") && !channels.includes("rightHand"))
        return read;
      return (...args: Parameters<typeof read>): IAutoMovieMotionHumanPosture =>
        flatten(read(...args), 1);
    },
  };
  const disc: number = 0.25 * body.measure.thigh;
  // Each hand comes to its own thigh on its own side of the trunk, so the
  // two arms are laid beside each other on the shared base, one arm's
  // problem each, rather than as one problem of both arms
  // (`IAutoMovieMotionHumanArmCarry.beside`), several times the work.
  const rest: IAutoMovieMotionHumanArmPlanned.ISpan = span(side);
  const planned: IAutoMovieMotionHumanActionPlan = trajectoryArmGoal({
    context: { body, entry: { pose: props.pose } },
    plan: bearing,
    side,
    disc,
    ...(via === undefined
      ? { span: rest }
      : {
          span: {
            start: 0,
            ready: via,
            relax: via,
            end: via,
            knots: rest.knots?.filter((t: number) => t < via),
          },
          transports: [{
            ...rest,
            start: via,
            knots: rest.knots?.filter((t: number) => t > via),
          }],
        }),
    beside: humanArmPlannedTogether(undefined, false, props.tempo),
    with: [
      {
        side: other,
        span: span(other),
        disc,
      },
    ],
  });
  const result: ReturnType<typeof readPreparedHumanPlan> = readPreparedHumanPlan(
    planned,
  );
  // Playback follows the current seat and stirrups, including after a refusal.
  stations = undefined;
  lower = undefined;
  return result;
}
