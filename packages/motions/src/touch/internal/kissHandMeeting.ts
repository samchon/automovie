import {
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanKiss,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRise,
  IAutoMovieMotionHumanTarget,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieMotionMeeting,
  IAutoMovieMotionMeetingKind,
  IAutoMovieMotionMeetingRole,
  IAutoMovieMotionMeetingTiming,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
  IAutoMovieMotionHumanTrunk,
} from "@automovie/interface";

import { humanArmAnglesAngles } from "../../compose/internal/AutoMovieMotionHumanArmAngles";
import { humanBaseUnder } from "../../compose/internal/humanBaseUnder";
import { HUMAN_REACH_LEAN_LIMIT } from "../../compose/internal/HUMAN_REACH_LEAN_LIMIT";
import { humanTouchEffectorPoint } from "../../compose/internal/humanTouchEffectorPoint";
import { humanTouchLaidBend } from "../../compose/internal/humanTouchLaidBend";
import { humanTouchLaidLaid } from "../../compose/internal/humanTouchLaidLaid";
import { humanTouchLaidRest } from "../../compose/internal/humanTouchLaidRest";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { touchPrimitive } from "../../compose/internal/touchPrimitive";
import { prepareHumanTrunkReading } from "../../compose/internal/prepareHumanTrunkReading";
import { readHumanTrunkRegion } from "../../compose/internal/readHumanTrunkRegion";
import type { IHumanTrunkSurface } from "../../compose/internal/IHumanTrunkSurface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { kissBody } from "./kissBody";
import { kissPitch } from "./kissPitch";
import { touchReach } from "./touchReach";
import { humanTimingTransport } from "../../compose/internal/humanTimingTransport";
import { motionMeetingPlace } from "../../compose/internal/motionMeetingPlace";

/*
 * One meeting for the two roles of a hand kiss. At the required hand attitude
 * the presenting wrist is a fixed offset from its back of hand, so the lips
 * must meet a point in that translated reach sphere. The kisser's forward bow
 * traces an arc about the hips. The nearest point on the arc brackets the first
 * shared point the arm can reach.
 */
export namespace kissHandMeeting {
  /*
   * Build the hand kiss's meeting for one hand and hold.
   * Parameter side: Which of the presenter's hands is kissed.
   * Parameter hold: Seconds of lip contact.
   * Returns: The meeting kind whose roles are the kisser and presenter.
   */
  export function kind(
    side: AutoMovieHumanSide,
    hold: number,
  ): IAutoMovieMotionMeetingKind {
    return {
      name: `kissHand-${side}`,
      roles: ["kisser", "presenter"],
      contacts: { contact: { height: 1, range: 0, facing: "performer" } },
      surfaces: (
        roles: readonly IAutoMovieMotionMeetingRole[],
      ): Record<string, IAutoMovieMotionMeetingKind.ISurface> => ({
        contact: meetingPoint(roles[0]!, roles[1]!, side),
      }),
      timing: (role, contacts): IAutoMovieMotionMeetingTiming => {
        const point: IAutoMovieVector3 = contacts.contact!;
        const ready: number =
          role.name === "presenter"
            ? Math.max(
                humanTimingTransport(
                  AutoMovieEngineVector3.distance(
                    point,
                    humanTouchEffectorPoint(
                      role.body,
                      role.bones,
                      side,
                      hand,
                    ),
                  ),
                ),
                role.entry === undefined
                  ? 0
                  : touchReach.place(
                      role.body,
                      role.entry,
                      side,
                      hand,
                      point,
                      "across",
                      across(point, role.posture.root),
                    ),
              )
            : humanTimingTransport(
                AutoMovieEngineVector3.distance(point, neutralMouth(role)),
              );
        return { ready, stroke: ready, relax: ready + hold };
      },
    };
  }

  /*
   * Write the presenting hand's transport and hold on the shared clock.
   * Parameter context: The presenter's action context.
   * Parameter side: The hand being presented.
   * Parameter meeting: The shared kiss's place and film instants.
   * Parameter clock: The meeting's local phrase clock.
   * Returns: The plan whose wrist lays the back of the hand on the meeting.
   */
  export function present(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKiss.IParams>,
    side: AutoMovieHumanSide,
    meeting: IAutoMovieMotionMeeting,
    clock: IAutoMovieMotionClock,
  ): IAutoMovieMotionHumanActionPlan {
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
    const placed: IAutoMovieMotionHumanTarget.IPlace = motionMeetingPlace(
      meeting,
      "contact",
      entry,
    );
    const bend: IAutoMovieVector3 = humanTouchLaidBend(
      body,
      entry,
      side,
      hand,
      placed,
      "across",
      "tangent",
    );
    return composeMotionHumanAction({
      base: humanBaseUnder(context, clock.duration),
      clock,
      primitives: touchPrimitive({
        body,
        clock,
        side,
        entry,
        rest: humanArmAnglesAngles(context.entry.pose, side),
        effector: hand,
        region: (): IAutoMovieMotionHumanTarget.IPlace => placed,
        kind: "press",
        count: 1,
        tangent: "across",
        lay: "tangent",
        bend,
        reference: humanTouchLaidLaid(
          body,
          entry,
          side,
          hand,
          placed,
          "across",
          bend,
          "tangent",
        ),
      }),
      contact: "contact",
    });
  }

  /*
   * The back of the hand faces the kisser, with fingers across the mouth's
   * approach.
   */
  const hand: IAutoMovieMotionHumanTouchEffector.IEffector = {
    surface: "handBack",
    shape: "flat",
  };

  /*
   * The displayed mouth on the role's unbowed entry.
   */
  function neutralMouth(role: IAutoMovieMotionMeetingRole): IAutoMovieVector3 {
    const region: IAutoMovieMotionMeetingRole["body"]["surfaces"]["regions"]["mouth"] =
      role.body.surfaces.regions.mouth;
    return AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePoint(
      region,
      role.bones.get(region.bone)!,
    );
  }

  /*
   * The smallest forward bow on the shared arm reach, in world metres.
   */
  function meetingPoint(
    kisser: IAutoMovieMotionMeetingRole,
    presenter: IAutoMovieMotionMeetingRole,
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionMeetingKind.ISurface {
    const start: IAutoMovieVector3 = neutralMouth(kisser);
    const shoulder: IAutoMovieVector3 = presenter.bones.get(
      `${side}UpperArm`,
    )!.worldPosition;
    function wrist(
      surface: IAutoMovieMotionMeetingKind.ISurface,
    ): IAutoMovieVector3 {
      return humanTouchLaidRest(
        presenter.body,
        presenter.posture,
        side,
        hand,
        surface,
        "across",
        shoulder,
      ).point;
    }
    const arm: number =
      presenter.body.measure.upperArm + presenter.body.measure.forearm;
    const region: IAutoMovieMotionMeetingRole["body"]["surfaces"]["regions"]["mouth"] =
      kisser.body.surfaces.regions.mouth;
    const initial: IAutoMovieMotionMeetingKind.ISurface =
      AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePlace(
        region,
        kisser.bones.get(region.bone)!,
      );
    const first: IAutoMovieVector3 = wrist(initial);
    if (AutoMovieEngineVector3.distance(shoulder, first) <= arm) return initial;
    const center: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      shoulder,
      AutoMovieEngineVector3.subtract(start, first),
    );
    const entered: IAutoMovieMotionHumanPosture | undefined =
      kisser.entry?.posture;
    if (entered === undefined)
      throw new Error("A paired hand kiss needs the kisser's entry posture");
    // Bound after narrowing: the hoisted `placed` below reads it.
    const entry: IAutoMovieMotionHumanPosture = entered;
    const hip: IAutoMovieVector3 = kisser.bones.get("hips")!.worldPosition;
    const limit: number = HUMAN_REACH_LEAN_LIMIT;
    const closest: number = Math.min(
      limit,
      Math.max(0, kissPitch(hip, entry.yaw, start, center)),
    );
    const feet: IAutoMovieMotionHumanRise.Stance = {
      left: {
        ankle: kisser.bones.get("leftFoot")!.worldPosition,
        rotation: kisser.bones.get("leftFoot")!.worldRotation,
      },
      right: {
        ankle: kisser.bones.get("rightFoot")!.worldPosition,
        rotation: kisser.bones.get("rightFoot")!.worldRotation,
      },
    };
    const mouth: ((
    posture: IAutoMovieMotionHumanPosture,
    resolution?: IAutoMoviePoseResolution.ISource,
  ) => IAutoMovieMotionHumanTrunk.IRegionResult) =
      (
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieMotionHumanTrunk.IRegionResult =>
  readHumanTrunkRegion(
    prepareHumanTrunkReading({ body: kisser.body, posture, regions: ["mouth"], casts: false }),
    "mouth",
  );
    const read: IAutoMoviePoseResolution.Getter =
      prepareHumanPoseResolution();
    function placed(pitch: number): IHumanTrunkSurface {
      return mouth(
        kissBody(
          kisser.body,
          entry,
          feet,
          { pitch, roll: 0, raise: 0 },
          1,
          kisser.seated === true,
        ),
        read,
      );
    }
    const near: IAutoMovieVector3 = wrist(placed(closest));
    if (AutoMovieEngineVector3.distance(shoulder, near) > arm)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "region",
        value: `handBack${side === "left" ? "Left" : "Right"}`,
        feasible: null,
        reason: "the presented hand cannot reach the kisser's bowed mouth",
        fix: "place the participants within one another's reach",
      });
    const precision: number = (Math.sqrt(Number.EPSILON) * 180) / Math.PI;
    const pitch: number = AutoMovieEngineMath.bracketedBisection(
      (angle: number): boolean =>
        AutoMovieEngineVector3.distance(shoulder, wrist(placed(angle))) > arm,
      0,
      closest,
      precision,
    );
    return placed(pitch);
  }

  /*
   * Horizontal direction between the presentation and the presenter's stance
   * for its transport clock.
   */
  function across(
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return AutoMovieEngineVector3.normalize({
      x: to.x - from.x,
      y: 0,
      z: to.z - from.z,
    });
  }
}
