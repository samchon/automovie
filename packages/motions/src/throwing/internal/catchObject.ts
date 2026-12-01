import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanActionName,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanLimbGoalAxisRange,
  IAutoMovieMotionClock,
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCatchObject,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanEvaluation,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieResolvedBone,
  IAutoMoviePoseResolution,
  IAutoMovieMotionHumanTrunk,
} from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { HumanBall } from "../../ballStrike/internal/HumanBall";
import { humanArmMoveMove } from "../../compose/internal/AutoMovieMotionHumanArmMove";
import { humanArmTargetOrigin } from "../../compose/internal/humanArmTargetOrigin";
import { prepareHumanArmTargetTarget } from "../../compose/internal/prepareHumanArmTargetTarget";
import { humanBaseUnder } from "../../compose/internal/humanBaseUnder";
import { prepareHumanHandTarget } from "../../posture/internal/HumanHandTarget";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { trajectoryArmAtPace } from "../../compose/internal/trajectoryArmAtPace";
import { motionClock } from "../../compose/internal/motionClock";
import { prepareHumanTrunkReading } from "../../compose/internal/prepareHumanTrunkReading";
import { readHumanTrunkRegion } from "../../compose/internal/readHumanTrunkRegion";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanSegmentPose } from "../../perform/internal/HumanSegmentPose";
import { HumanHand } from "../../posture/internal/HumanHand";
import { poseBones } from "../../posture/internal/poseBones";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { HumanGlove } from "./HumanGlove";
import { catchObjectApproach } from "./catchObjectApproach";
import { catchObjectFingers } from "./catchObjectFingers";
import { catchObjectSphereHands } from "./catchObjectSphereHands";
import { planStand } from "../../compose/locomotion/stand";
import type { IHumanPalmOnSpherePlace } from "../../compose/internal/IHumanPalmOnSpherePlace";
import type { IHumanPalmOnSphereAxes } from "../../compose/internal/IHumanPalmOnSphereAxes";
import { humanPalmOnSphereAxes } from "../../compose/internal/humanPalmOnSphereAxes";
import { humanPalmOnSpherePlace } from "../../compose/internal/humanPalmOnSpherePlace";
import { humanPalmOnSphereResolutionOf } from "../../compose/internal/humanPalmOnSphereResolutionOf";
import { humanTimingAimed } from "../../compose/internal/humanTimingAimed";
import { humanFramePoint } from "../../posture/internal/HumanFrame";

/*
 * Catching an object thrown by another action: the hands meet it where its path
 * enters the reach, give with it, and bring it to the chest.
 *
 * The goal is an interception. The throw's plan carries its launch
 * (`readThrowObjectLaunch`), so the path is known in closed form, drag-free.
 * The catch point is where the path first comes within `REACH` arm lengths
 * ahead of the catcher's root along its heading (provisional), and the contact
 * instant the path's time there; a path that never comes so near, or a point
 * the arms cannot reach from the shoulders, is refused. With two hands the
 * palms meet the object side by side on the side it arrives into, thumbs
 * together: the mature two-handed catch, whose palms are adjusted to the
 * flight of the ball (the developmental sequence of two-handed catching;
 * Strohmeyer, Williams and Schaub-George 1991, Res Q Exerc Sport 62:257).
 * Each palm is turned off the object's leading point across its path by the
 * angle at which the palm's half breadth spans the object (sin α = e / r,
 * `HumanHand.halfBreadth`), so each palm's normal opposes the
 * object's velocity as far as the two hands allow and the object moves into
 * both palms at contact, receding from neither. With one hand the palm takes it
 * from behind, facing the way it comes, or with a worn glove (`glove`) the hand
 * turned as that palm would be and moved so the glove's pocket meets it. The
 * fingers start from the turn about the palm's normal (`ROLLS`, upward first)
 * the arm holds at the contact with the least strain
 * (`AutoMovieMotionHumanBend.strain`), and the arm planner turns them on about
 * that normal as the wrist's range needs (`IAutoMovieHumanLimbGoal.freedom`,
 * a sphere's). The
 * ball's size is the ball's own (`ball`, `HumanBall`).
 * The hands travel there on minimum-jerk progress over the aimed movement time
 * to an object of its size (McIntosh et al. 2018,
 * `humanTimingAimed`), arriving at contact; the anticipatory
 * `prepare` instant is 100 ms before impact (Lacquaniti and Maioli 1989, J
 * Neurosci 9:134). The hands move with the object before it arrives (velocity
 * matching): the place they meet it slides along its path at the give's
 * starting speed, so they reach it at contact moving as the give starts, never
 * faster than the object. After contact the hands give `GIVE` along the
 * object's velocity over `GIVE_TIME` (the issue's 0.05 to 0.15 m, provisional)
 * to rest, at a constant deceleration that spreads the impact evenly over the
 * give unless the object arrives slower than its start, which is `secured`, then carry it to before the sternum and hold it. Events: `reach`,
 * `prepare`, `contact`, `secured`, `held`.
 *
 * The catch may start any time up to that `prepare` instant: with the throw, or
 * later, as when the thrower cuts its own throw at the release to catch what it
 * tossed (a juggle, a rhythmic toss).
 *
 * Not yet: hand closure timed by optical expansion (Savelsbergh et al. 1991), a
 * running catch (McLeod and Dienes 1996), a fumble, the catch against the
 * chest, and a held prop handed from the throw.
 */
export namespace catchObject {
  /*
   * Place the catch phases around the flight's contact, on the action clock.
   * Scale the moving spans by the effective tempo. Keep the anticipatory
   * lead and final hold in seconds.
   */
  export function clock(
    contact: number,
    travel: number,
    tempo: number,
    anchor: string,
  ): IAutoMovieMotionClock {
    const precontact: number = contact - 0.1;
    if (precontact < 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "partner",
        value: anchor,
        reason: `the catch starts ${(-precontact).toFixed(2)} s too late to prepare`,
        fix: "start the catch at least 0.1 s before the object arrives: with the throw, or cut from the thrower's own throw at its release",
      });
    const reach: number = Math.max(0, contact - travel * tempo);
    const secured: number = contact + GIVE_TIME * tempo;
    const held: number = secured + 0.4 * tempo;
    return motionClock(held + 0.6, [
      { name: "reach", seconds: reach },
      { name: "prepare", seconds: Math.max(reach, precontact) },
      { name: "contact", seconds: contact },
      { name: "secured", seconds: secured },
      { name: "held", seconds: held },
    ]);
  }

  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionName = "catchObject";

  /*
   * Cancel table: a secured catch is thrown back, stood with, or walked with.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
    ballSport: [
      {
        window: { start: "secured", end: 1 },
        kind: "inertialize",
        entry: 0,
        blend: 0.2,
      },
    ],
    throwObject: [
      {
        window: { start: "secured", end: 1 },
        kind: "inertialize",
        entry: 0,
        blend: 0.2,
      },
    ],
    stand: [
      {
        window: { start: "secured", end: 1 },
        kind: "inertialize",
        entry: 0,
        blend: AutoMovieMotionHumanCut.blend("deliberate"),
      },
    ],
    walk: [
      {
        window: { start: "secured", end: 1 },
        kind: "inertialize",
        entry: 0,
        blend: AutoMovieMotionHumanCut.blend("deliberate"),
      },
    ],
  };

  /*
   * May be performed over a carrier, such as seated or while another action
   * carries the body: it claims only the parts it moves.
   */
  export const overlay: boolean = true;

  /*
   * How far ahead of the root the object is met, arm lengths
   * (`catchObjectApproach.REACH`).
   */
  export const REACH: number = catchObjectApproach.REACH;

  /*
   * The height a self-tossed object is caught at on its way down
   * (`catchObjectApproach.TOSS`).
   */
  export const TOSS: number = catchObjectApproach.TOSS;

  /*
   * How far the hands give with the object after contact, metres (provisional).
   */
  export const GIVE: number = 0.1;

  /*
   * The turns of the fingers about the palm's normal tried on the ball, degrees
   * from upward: the whole way round in steps of 30.
   */
  export const ROLLS: readonly number[] = [
    0, 30, -30, 60, -60, 90, -90, 120, -120, 150, -150, 180,
  ];

  /*
   * How long the give takes, seconds (provisional).
   */
  export const GIVE_TIME: number = 0.15;

  /*
   * A staged intercept read from the canonical prop at one authored second.
   */
  export interface IInterception {
    /*
     * The contact's action-local second.
     */
    contact: number;

    /*
     * World velocity immediately before contact, in metres per second.
     */
    speed: IAutoMovieVector3;

    /*
     * The ball's world centre on the action clock up to contact.
     */
    before(seconds: number): IAutoMovieVector3;

    /*
     * The explicit ungloved two-hand sphere uses its fitted palm material.
     */
    sphereHands?: true;
  }
  /*
   * Plan a catch.
   * Parameter context: The action's context.
   * Parameter interception: An optional realized interception supplied by
   * `stageCatch`.
   * Returns: The plan.
   * When the anchor is not a throw, the ball declares no
   * size, the glove is not worn on the one catching hand or has no pocket,
   * the path never comes within reach, or the catch would start before the
   * action.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCatchObject.IParams>,
    interception?: IInterception,
  ): IAutoMovieMotionHumanCatchObject.IPlan {
    const body: IAutoMovieMotionHumanBody = context.body;
    const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
    const arm: number = m.upperArm + m.forearm;
    const radius: number = HumanBall(
      context,
      context.params.ball,
      context.start,
      "ball",
    ).radius;
    const neutral: IAutoMovieMotionHumanPosture = planStand({ ...context, params: { hold: 1 } })
      .posture(0);
    const frame: IAutoMovieMotionHumanFrame = {
      origin: { ...neutral.root, y: 0 },
      yaw: neutral.yaw,
    };

    const timing: IInterception =
      interception ?? catchObjectApproach(context, frame, arm);
    const contact: number = timing.contact;
    // A staged overlay may meet the ball from a carrier such as an immersed
    // body. Read its shoulders and elbow geometry at the interception.
    const standing: IAutoMovieMotionHumanPosture =
      interception === undefined
        ? neutral
        : (context.carrier?.posture(contact) ?? neutral);
    const meet: IAutoMovieVector3 = timing.before(contact);
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      timing.speed,
    );
    // The carrier the catch moves with, when it meets a placed flight: a
    // walking or swimming body carries the hands, the give and the ball it
    // holds with it (`carried`).
    const moving: IAutoMovieMotionHumanActionContext["carrier"] =
      interception === undefined ? undefined : context.carrier;
    // The way the ball arrives at the catcher: its velocity less the body's,
    // the carrier's root read over the shown pose's rate step
    // (`HumanSegmentPose.STEP`) either side of the contact, so a catcher
    // walking after a ball pushed ahead takes it on the side it closes on. A
    // standing catcher's is the ball's own.
    const arriving: IAutoMovieVector3 = ((): IAutoMovieVector3 => {
      const carrier: IAutoMovieMotionHumanActionContext["carrier"] = moving;
      if (carrier === undefined) return along;
      const step: number = HumanSegmentPose.STEP;
      const ahead: IAutoMovieVector3 = carrier.posture(contact + step).root;
      const behind: IAutoMovieVector3 = carrier.posture(
        Math.max(0, contact - step),
      ).root;
      const body: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.subtract(ahead, behind),
        1 / (contact + step - Math.max(0, contact - step)),
      );
      return AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(timing.speed, body),
      );
    })();
    const shoulderBones: ReadonlySet<AutoMovieHumanoidBone> = new Set([
      "leftUpperArm",
      "rightUpperArm",
    ]);
    const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = poseBones(
      body,
      resolveHumanPosture(
        body,
        standing,
        undefined,
        {},
        undefined,
        shoulderBones,
      ).pose,
      undefined,
      shoulderBones,
    );
    const shoulders: IAutoMovieVector3 = AutoMovieEngineVector3.lerp(
      bones.get("leftUpperArm")!.worldPosition,
      bones.get("rightUpperArm")!.worldPosition,
      0.5,
    );
    if (
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(meet, shoulders),
      ) >
      arm + m.hand + m.shoulderHalfWidth
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "partner",
        value: context.params.partner,
        reason: `the object passes ${AutoMovieEngineVector3.length(AutoMovieEngineVector3.subtract(meet, shoulders)).toFixed(2)} m from the shoulders, beyond the arms`,
        fix: "stand on the throw's path, or aim the throw at the catcher",
      });

    const travel: number = humanTimingAimed(
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(meet, shoulders),
      ),
      2 * radius,
    );
    const clock: IAutoMovieMotionClock = catchObject.clock(
      contact,
      travel,
      context.tempo ?? 1,
      context.params.partner,
    );
    const reach: number = clock.at("reach");
    const secured: number = clock.at("secured");
    const duration: number = clock.duration;

    // The object: on its path before contact, given with after it, then
    // carried to before the sternum. The give comes to rest on the body, which
    // a carrier moves on meanwhile (`carried`): a give at rest in the world
    // would leave a walking catcher closing on the ball, its arms pressed into
    // its trunk.
    const given: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      meet,
      AutoMovieEngineVector3.scale(along, GIVE),
    );
    // The hands' speed along the ball's path at contact: the give spread
    // evenly, its constant deceleration taking `GIVE` to rest over the give,
    // which starts at twice the give's mean speed; never faster than the ball,
    // which the hands cannot lead into.
    const giving: number = secured - contact;
    const meeting: number = Math.min(
      AutoMovieEngineVector3.length(timing.speed),
      (2 * GIVE) / giving,
    );
    // The body the carrier moves, at a second of the action, before the
    // contact as after it: its root's place and heading
    // (`AutoMovieMotionHumanFrame`), turned about the vertical only, so a
    // turning walker turns the ball it gives with while the pelvis's sway in
    // gait does not rock it. None without a carrier.
    const heading: Map<number, IAutoMovieRigidTransform> = new Map();
    function bodyAt(seconds: number): IAutoMovieRigidTransform {
      let found: IAutoMovieRigidTransform | undefined = heading.get(seconds);
      if (found === undefined) {
        const root: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
          context,
          { target: { type: "root" }, seconds },
        );
        const forward: IAutoMovieVector3 =
          AutoMovieEngineQuaternion.rotateVector(root.rotation, {
            x: 0,
            y: 0,
            z: 1,
          });
        heading.set(
          seconds,
          (found = {
            position: root.position,
            rotation: AutoMovieEngineQuaternion.fromAxisAngle(
              { x: 0, y: 1, z: 0 },
              (Math.atan2(forward.x, forward.z) * 180) / Math.PI,
            ),
          }),
        );
      }
      return found;
    }
    // A point stated on the body at the contact, carried to where the body
    // the carrier moves holds it at a second: the same place on the body,
    // translated and turned with it.
    function carried(
      point: IAutoMovieVector3,
      seconds: number,
    ): IAutoMovieVector3 {
      if (moving === undefined) return point;
      const from: IAutoMovieRigidTransform = bodyAt(contact);
      const to: IAutoMovieRigidTransform = bodyAt(seconds);
      return AutoMovieEngineVector3.add(
        to.position,
        AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.multiply(
            to.rotation,
            AutoMovieEngineQuaternion.inverse(from.rotation),
          ),
          AutoMovieEngineVector3.subtract(point, from.position),
        ),
      );
    }
    // The share of the give at its linear share `u`: the cubic from the
    // meeting speed to rest (Hermite: s(0) = 0, s'(0) = meeting, s(1) = GIVE,
    // s'(1) = 0), the constant deceleration 2u - u² when the meeting speed is
    // the give's own.
    const lead: number = (meeting * giving) / GIVE;
    function gave(u: number): number {
      return lead * u + (3 - 2 * lead) * u * u + (lead - 2) * u * u * u;
    }
    // Through the give the ball follows its flight and then the carrier's
    // heading. The catcher's sternum first affects it during the carry.
    function throughGive(seconds: number): IAutoMovieVector3 {
      if (seconds < contact) return timing.before(seconds);
      if (seconds === contact) return meet;
      return carried(
        AutoMovieEngineVector3.lerp(
          meet,
          given,
          gave(clock.linear("contact", "secured", seconds)),
        ),
        seconds,
      );
    }
    const sternumAt: ((
    posture: IAutoMovieMotionHumanPosture,
    resolution?: IAutoMoviePoseResolution.ISource,
  ) => IAutoMovieMotionHumanTrunk.IRegionResult) =
      (
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieMotionHumanTrunk.IRegionResult =>
  readHumanTrunkRegion(
    prepareHumanTrunkReading({ body, posture, regions: ["sternum"], casts: false }),
    "sternum",
  );
    function object(
      seconds: number,
      posture: IAutoMovieMotionHumanPosture,
      resolution?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[2],
    ): IAutoMovieVector3 {
      if (seconds <= secured) return throughGive(seconds);
      return AutoMovieEngineVector3.lerp(
        carried(given, seconds),
        chestward(posture, resolution),
        clock.progress("secured", "held", seconds),
      );
    }
    // Where the ball is carried to, at the sternum's height: where the
    // holding forearms lie level ahead of upper arms hanging beside the
    // trunk. Its palms are then the forearm and half a hand ahead of the
    // shoulder joints, which sit at the chest's mid-depth. Two palms hold the
    // ball's sides there, before the sternum. One palm holds it from behind,
    // so the ball is a radius farther out, and it lies before that hand's
    // shoulder, so the upper arm hangs rather than crossing the trunk.
    function chestward(
      posture: IAutoMovieMotionHumanPosture,
      resolution?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[2],
    ): IAutoMovieVector3 {
      const sternum: IAutoMovieMotionHumanTrunk.IRegionResult = sternumAt(
        posture,
        resolution,
      );
      const palms: number = m.forearm + m.hand / 2 - m.chestDepth / 2;
      const one: boolean = sides.length === 1;
      return AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.add(
          sternum.point,
          AutoMovieEngineVector3.scale(
            sternum.normal,
            one ? palms + radius : palms,
          ),
        ),
        AutoMovieEngineVector3.scale(
          humanFramePoint(
            { origin: { x: 0, y: 0, z: 0 }, yaw: posture.yaw },
            { x: 1, y: 0, z: 0 },
          ),
          one ? (sides[0] === "left" ? 1 : -1) * m.shoulderHalfWidth : 0,
        ),
      );
    }

    // Each palm on the object's surface: from the sides with two hands, from
    // behind with one.
    const left: IAutoMovieVector3 = humanFramePoint(
      { origin: { x: 0, y: 0, z: 0 }, yaw: frame.yaw },
      { x: 1, y: 0, z: 0 },
    );
    const sides: AutoMovieHumanSide[] =
      (context.params.hands ?? "two") === "two"
        ? ["left", "right"]
        : [context.params.hand ?? "right"];
    const pocket: IAutoMovieVector3 | undefined =
      context.params.glove === undefined
        ? undefined
        : HumanGlove.pocket(context, context.params.glove, sides);
    const entryBones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = poseBones(
      body,
      context.entry.pose,
      undefined,
      new Set(
        sides.map(
          (side: AutoMovieHumanSide): AutoMovieHumanoidBone => `${side}Hand`,
        ),
      ),
    );
    // The hand on the ball: its palm's target, or with a glove the palm's
    // turn moved so the pocket meets the ball.
    function pocketPoint(
      back: IAutoMovieVector3,
      rotation: IAutoMovieQuaternion,
    ): IAutoMovieVector3 {
      return pocket === undefined
        ? back
        : AutoMovieEngineVector3.subtract(
            back,
            AutoMovieEngineQuaternion.rotateVector(rotation, pocket),
          );
    }
    const spherical: boolean = interception?.sphereHands === true;
    // Two palms side by side on the side the ball arrives into, thumbs
    // together, each turned off the ball's leading point across its path by
    // the angle at which a palm's half breadth spans the ball (sin α = e / r):
    // each palm's normal opposes the ball's velocity as far as the two hands
    // allow, so the ball moves into both palms at contact and recedes from
    // neither. Across is the catcher's left less its part along the path, or
    // the vertical's for a ball flying along the catcher's left.
    const across: IAutoMovieVector3 = ((): IAutoMovieVector3 => {
      const lateral: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        left,
        AutoMovieEngineVector3.scale(
          arriving,
          AutoMovieEngineVector3.dot(left, arriving),
        ),
      );
      if (AutoMovieEngineVector3.length(lateral) > 1e-9)
        return AutoMovieEngineVector3.normalize(lateral);
      const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
      return AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(
          up,
          AutoMovieEngineVector3.scale(
            arriving,
            AutoMovieEngineVector3.dot(up, arriving),
          ),
        ),
      );
    })();
    // The least angle off the leading point a palm takes: where its half
    // breadth spans the ball; a hand without a solid takes the ball from the
    // side.
    function spread(side: AutoMovieHumanSide): number {
      const half: number | undefined = HumanHand.halfBreadth(body, side);
      return half === undefined
        ? Math.PI / 2
        : Math.asin(Math.min(1, half / radius));
    }
    function beside(
      side: AutoMovieHumanSide,
      angle: number,
    ): IAutoMovieVector3 {
      return AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(arriving, Math.cos(angle)),
        AutoMovieEngineVector3.scale(
          across,
          Math.sin(angle) * (side === "left" ? 1 : -1),
        ),
      );
    }
    function finger(
      side: AutoMovieHumanSide,
      outward: IAutoMovieVector3,
      at: IAutoMovieVector3 = meet,
    ): IAutoMovieVector3 {
      return catchObjectFingers({
        body,
        standing,
        yaw: frame.yaw,
        side,
        outward,
        meet: at,
        radius,
        rolls: ROLLS,
        pocketPoint,
      });
    }
    // The hand's attitude at the chest-catch finish: its palm on the ball's
    // side across the catcher's left-right axis, where the ball is carried to
    // before the sternum, the fingers turned by the contact's own law there.
    function finished(
      side: AutoMovieHumanSide,
      shape: IAutoMovieMotionHumanHand.Shape,
      carried: IAutoMovieVector3,
    ): IAutoMovieQuaternion {
      const outward: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        left,
        side === "left" ? 1 : -1,
      );
      const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        carried,
        AutoMovieEngineVector3.scale(outward, radius),
      );
      return prepareHumanHandTarget(body, side, outward, {
        surface: "palm",
        shape,
        forward: finger(side, outward, carried),
        bend: "hang",
      })(standing, point).rotation;
    }
    // A fitted palm lies flat on the ball, its surface the palm solid's
    // calibrated support off it (`catchObjectSphereHands.support`). A bare
    // relaxed hand stands off it where its first part meets the ball, the
    // thumb standing proud of the palm toward it
    // (`catchObjectSphereHands.supportIn`); a glove's pocket meets it by its
    // own correction (`HumanGlove.pocket`).
    const supports: Map<AutoMovieHumanSide, number> = new Map(
      sides.map((side: AutoMovieHumanSide): [AutoMovieHumanSide, number] => {
        if (!spherical)
          return [
            side,
            context.params.glove !== undefined
              ? 0
              : (catchObjectSphereHands.supportIn(
                  body,
                  side,
                  radius,
                  "relaxed",
                ) ?? 0),
          ];
        const support: number | undefined = catchObjectSphereHands.support(
          body,
          side,
          radius,
        );
        if (support === undefined)
          throw new AutoMovieMotionHumanRefusal({
            kind: "reach",
            axis: "ball",
            value: context.params.ball,
            reason:
              "the palm material has no measured tangent along its normal",
            fix: "use a catcher with an exterior palm surface for this ball",
          });
        return [side, support];
      }),
    );
    // A spherical reception centers each hand's rolling band halfway between
    // the first position that clears the other palm and the side of the ball.
    // At the first position there is room only toward the side. Centering the
    // band there spends part of it on the other palm and can exclude a wrist
    // attitude that keeps both hands in contact as they give with the ball.
    function preferred(side: AutoMovieHumanSide): IHumanPalmOnSpherePlace {
      const first: number = spread(side);
      const outward: IAutoMovieVector3 =
        sides.length === 2
          ? beside(side, spherical ? (first + Math.PI / 2) / 2 : first)
          : arriving;
      return {
        point: AutoMovieEngineVector3.add(
          meet,
          AutoMovieEngineVector3.scale(outward, radius + supports.get(side)!),
        ),
        facing: AutoMovieEngineVector3.scale(outward, -1),
        forward: finger(side, outward),
      };
    }
    // The turns of two palms' contact: first toward the side-on limit, across
    // the ball's path to the catcher's side, then about the ball's path, each
    // square to the preferred contact's direction.
    function turning(side: AutoMovieHumanSide): IHumanPalmOnSphereAxes {
      const outward: IAutoMovieVector3 = beside(side, spread(side));
      const first: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.cross(
          outward,
          AutoMovieEngineVector3.scale(across, side === "left" ? 1 : -1),
        ),
      );
      return {
        first,
        second: AutoMovieEngineVector3.normalize(
          AutoMovieEngineVector3.cross(first, outward),
        ),
      };
    }
    // A hand's grip on the ball at the family's values (`hand`): the contact
    // moved round the ball (`humanPalmOnSpherePlace`) and the fingers turned
    // about the palm's normal, its outward direction, the target it is placed
    // by, a pocketed catch's correction, and the attitude it meets the ball
    // in, read once for each choice of values.
    const grips: Map<string, IGrip> = new Map();
    function grip(side: AutoMovieHumanSide, values: readonly number[]): IGrip {
      const key: string = `${side}:${values.join(",")}`;
      const known: IGrip | undefined = grips.get(key);
      if (known !== undefined) return known;
      const at: IHumanPalmOnSpherePlace = preferred(side);
      const moved: IHumanPalmOnSpherePlace =
        values.length === 0
          ? at
          : humanPalmOnSpherePlace(
              at,
              radius + supports.get(side)!,
              values[0]!,
              values[1]!,
              turning(side),
            );
      const outward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.scale(moved.facing, -1),
      );
      const fingers: IAutoMovieVector3 = moved.forward;
      const shape: IAutoMovieMotionHumanHand.Shape = spherical
        ? "flat"
        : "relaxed";
      const prepared: ReturnType<
        typeof prepareHumanHandTarget
      > = prepareHumanHandTarget(body, side, outward, {
        surface: "palm",
        shape,
        forward: fingers,
        // The elbow hangs below the catching hand, a named place, so a read
        // of the moving target never sweeps the elbow afresh.
        bend: "hang",
      });
      const made: IGrip = {
        outward,
        support: supports.get(side)!,
        shape,
        prepared,
        // The palm target a pocketed catch is corrected through.
        corrected:
          pocket === undefined
            ? undefined
            : prepareHumanArmTargetTarget(
                body,
                side,
                "palm",
                "relaxed",
              ),
        meeting0: prepared(standing, meet).rotation,
      };
      grips.set(key, made);
      return made;
    }
    // A hand's target at the family's values with the ball's centre at a
    // place and the hand in an attitude: the palm on the ball's surface where
    // the attitude turns the contact's outward direction, or with a glove the
    // pocket on it.
    function aimed(
      side: AutoMovieHumanSide,
      values: readonly number[],
      posture: IAutoMovieMotionHumanPosture,
      centre: IAutoMovieVector3,
      rotation: IAutoMovieQuaternion | undefined,
    ): IAutoMovieMotionHumanArmTarget.ITarget {
      const { outward, support, prepared, corrected, meeting0 }: IGrip = grip(
        side,
        values,
      );
      const facing: IAutoMovieVector3 =
        rotation === undefined
          ? outward
          : AutoMovieEngineQuaternion.rotateVector(
              AutoMovieEngineQuaternion.multiply(
                rotation,
                AutoMovieEngineQuaternion.inverse(meeting0),
              ),
              outward,
            );
      const back: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        centre,
        AutoMovieEngineVector3.scale(facing, radius + support),
      );
      const placed: IAutoMovieMotionHumanArmTarget.ITarget = prepared(
        posture,
        back,
      );
      const target: IAutoMovieMotionHumanArmTarget.ITarget =
        rotation === undefined ? placed : { ...placed, rotation };
      if (corrected === undefined) return target;
      return corrected({
        ...target,
        point: pocketPoint(back, target.rotation),
      });
    }
    // A hand's move at the family's values. The chest-catch finish of two
    // hands: through the give and the carry the palms roll from the attitude
    // they met the ball in to the ball's sides across the catcher's left-right
    // axis (`finished`), so the elbows flare as the ball comes to the chest.
    // The attitude is the slerp between the two on the hold's minimum-jerk
    // progress, and the palm stays on the ball's surface where that attitude
    // turns the contact's outward direction.
    function handAt(
      side: AutoMovieHumanSide,
      values: readonly number[],
    ): IAutoMovieMotionHumanPrimitive {
      const { shape, meeting0 }: IGrip = grip(side, values);
      const finish: IAutoMovieQuaternion | undefined =
        sides.length === 2
          ? finished(side, shape, chestward(standing))
          : undefined;
      // The hand is taken from where the reach begins: before it a carrier's
      // arm and fingers stay its own. Palms fitted to a sphere are flat by
      // `prepare` (Lacquaniti and Maioli 1989), before the arm meets the ball.
      return humanArmMoveMove({
        ...(spherical
          ? {
              shaped: (seconds: number): number =>
                clock.progress("reach", "prepare", seconds),
            }
          : {}),
        body,
        side,
        from: reach,
        to: duration,
        origin: humanArmTargetOrigin(
          body,
          entryBones,
          {
            origin: context.entry.posture.root,
            yaw: context.entry.posture.yaw,
          },
          side,
          "palm",
        ),
        target: (
          posture: IAutoMovieMotionHumanPosture,
          seconds: number,
          resolution?: Parameters<
            IAutoMovieMotionHumanActionPlan["posture"]
          >[2],
        ): IAutoMovieMotionHumanArmTarget.ITarget => {
          // Before contact the hands already move with the ball (velocity
          // matching): the place they meet it slides back along its path at
          // the meeting speed, on the body the carrier moves (`carried`), so
          // they reach it at contact moving as the give starts, and the ball,
          // never slower than they are, runs into them.
          const centre: IAutoMovieVector3 =
            seconds < contact
              ? carried(
                  AutoMovieEngineVector3.add(
                    meet,
                    AutoMovieEngineVector3.scale(
                      along,
                      meeting * (seconds - contact),
                    ),
                  ),
                  seconds,
                )
              : object(seconds, posture, resolution);
          return aimed(
            side,
            values,
            posture,
            centre,
            finish === undefined || seconds <= contact
              ? undefined
              : AutoMovieEngineQuaternion.slerp(
                  meeting0,
                  finish,
                  clock.progress("contact", "held", seconds),
                ),
          );
        },
        weight: (seconds: number): number =>
          AutoMovieEngineMotionSampling.minimumJerkShare(
            clock.linear("reach", "contact", seconds),
          ),
      });
    }
    // Each hand's move: its goal at the values the planner took, and, with
    // two hands, the family it admits (`IAutoMovieHumanLimbGoal.IFamily`): the
    // palm on the ball (`HumanPalmOnSphere`), its contact turned first toward
    // the side-on limit from where the palm's half breadth spans the ball
    // (`spread`, the most opposing), then either way about the ball's path
    // within the palm's covering band, the contact's turns resolved to the
    // model's millimetre on the ball; the fingers' turn about the palm's
    // normal is free (`freedom`). The planner, not the catch, admits or refuses
    // the hold at each. Through contact the ball is in flight, a sphere the
    // arm keeps clear of at every waypoint and between them as both move, so
    // the trajectory's last interval, which ends at the contact, is read too; at
    // the contact the palm meets its surface, and after it the ball is held.
    function hand(side: AutoMovieHumanSide): IAutoMovieMotionHumanPrimitive {
      // Palms fitted flat on a sphere move round it continuously within the
      // palm's covering band (`freedom.round` below), which the arm planner
      // reads directly: a discrete family of contact turns, read with the
      // palm's normal held exactly, exhausts its search. Other two-hand
      // catches keep the family.
      const axes: readonly IAutoMovieHumanLimbGoalAxisRange[] =
        sides.length !== 2 || spherical
          ? []
          : [
              {
                from: 0,
                to: 90 - (spread(side) * 180) / Math.PI,
                resolution: humanPalmOnSphereResolutionOf(radius),
                unit: "deg",
              },
              humanPalmOnSphereAxes(body, side, radius)[1] ?? {
                from: 0,
                to: 0,
                resolution: humanPalmOnSphereResolutionOf(radius),
                unit: "deg",
              },
            ];
      // The fingers' turn about the palm's normal is the goal's freedom
      // (`IAutoMovieHumanLimbGoal.freedom`, a sphere's): a palm on a ball
      // fixes only its normal through the centre, so the arm planner turns
      // the hand about the normal through the contact as the arm needs, one
      // hand or two.
      // Fitted palms may also move round the ball, from the centre to the
      // palm's surface, within the arc the palm's half breadth spans there
      // (`humanPalmOnSphereAxes`'s band).
      const reach: number = radius + supports.get(side)!;
      const half: number | undefined = spherical
        ? HumanHand.halfBreadth(body, side)
        : undefined;
      const freedom: IAutoMovieMotionContactFreedom = {
        type: "sphere",
        normal: AutoMovieEngineVector3.normalize(
          HumanHand.offset(body, side, "palm", spherical ? "flat" : "relaxed")
            .normal,
        ),
        ...(half === undefined
          ? {}
          : {
              round: {
                radius: reach,
                // Both palms stay between mutual clearance and the lateral
                // hemisphere. A wider band would allow a contact behind the
                // ball that recedes from the arriving flight.
                band:
                  (Math.min(
                    Math.asin(Math.min(1, half / reach)),
                    (Math.PI / 2 - spread(side)) / 2,
                  ) *
                    180) /
                  Math.PI,
              },
            }),
      };
      const moves: Map<string, IAutoMovieMotionHumanPrimitive> = new Map();
      function moveAt(
        values: readonly number[],
      ): IAutoMovieMotionHumanPrimitive {
        const key: string = values.join(",");
        let found: IAutoMovieMotionHumanPrimitive | undefined = moves.get(key);
        if (found === undefined) moves.set(key, (found = handAt(side, values)));
        return found;
      }
      let taken: readonly number[] = axes.map(
        (axis: IAutoMovieHumanLimbGoalAxisRange): number => axis.from,
      );
      const limb: "leftArm" | "rightArm" = `${side}Arm`;
      const nominal: IAutoMovieMotionHumanPrimitive = moveAt(taken);
      return {
        ...nominal,
        write: (
          posture: IAutoMovieMotionHumanPosture,
          seconds: number,
          read?: IAutoMovieMotionHumanPrimitive.Reader,
          resolution?: Parameters<
            IAutoMovieMotionHumanActionPlan["posture"]
          >[2],
          projection?: Parameters<
            IAutoMovieMotionHumanActionPlan["posture"]
          >[3],
          evaluation?: IAutoMovieMotionHumanEvaluation,
        ): IAutoMovieMotionHumanPosture => {
          function writeAt(
            values: readonly number[],
          ): IAutoMovieMotionHumanPosture {
            return moveAt(values).write(
              posture,
              seconds,
              read,
              resolution,
              projection,
              evaluation,
            );
          }
          // The ball where it is at every second (`object`): on its flight,
          // then given with and carried in the hands, which keep their skin
          // on it as on every obstacle, so a sweep reads the ball moving with
          // the hands that hold it; fitted palms close on it exactly at
          // contact (`IAutoMovieHumanLimbGoal.touch`).
          function dressed(
            goal: IAutoMovieHumanLimbGoal,
          ): IAutoMovieHumanLimbGoal {
            return {
              ...goal,
              clearExternal: [
                ...(goal.clearExternal ?? []),
                ball(object(seconds, posture, resolution)),
              ],
              ...(spherical && seconds === contact
                ? { touch: true as const }
                : {}),
              ...(goal.rotation === undefined ? {} : { freedom }),
            };
          }
          const written: IAutoMovieMotionHumanPosture = writeAt(taken);
          const goal: IAutoMovieHumanLimbGoal | undefined =
            written.limbs?.[limb];
          if (goal === undefined) return written;
          const family: IAutoMovieHumanLimbGoal.IFamily | undefined =
            axes.length === 0
              ? undefined
              : {
                  key: `catchObject:${side}`,
                  axes,
                  choose: (values: readonly number[]): void => {
                    taken = [...values];
                  },
                  at: (values: readonly number[]): IAutoMovieHumanLimbGoal =>
                    dressed(writeAt(values).limbs[limb]!),
                };
          return {
            ...written,
            limbs: {
              ...written.limbs,
              [limb]: {
                ...dressed(goal),
                ...(family === undefined ? {} : { family }),
              },
            },
          };
        },
      };
    }
    // The ball as a sphere at its centre.
    function ball(
      centre: IAutoMovieVector3,
    ): IAutoMovieMotionHumanColliders.IExternal {
      return {
        subject: context.params.ball,
        part: "ball",
        pose: {
          position: centre,
          rotation: AutoMovieEngineQuaternion.identity(),
        },
        shapes: [
          {
            kind: "sphere",
            id: "ball",
            material: "ball",
            radius,
            transform: {
              position: { x: 0, y: 0, z: 0 },
              rotation: AutoMovieEngineQuaternion.identity(),
            },
          },
        ],
      };
    }

    const base: IAutoMovieMotionHumanActionPlan =
      humanBaseUnder(context, duration);
    // The arm before the catch: the carrier's own as the reach begins,
    // its goal for this arm stripped, or the entry's when nothing carries
    // or the reach begins as the catch is entered. Entered there, the arm is
    // where it is shown (an earlier overlay's, a dribble's push), not where
    // the carrier would hold it: planned from the carrier's arm, the hand
    // would go out to that place and back to the ball.
    function before(
      side: AutoMovieHumanSide,
    ): IAutoMovieMotionHumanEntryState["pose"] {
      const carried: IAutoMovieMotionHumanPosture | undefined =
        reach <= 0 ? undefined : context.carrier?.posture(reach);
      if (carried === undefined) return context.entry.pose;
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...carried.limbs };
      delete limbs[side === "left" ? "leftArm" : "rightArm"];
      return resolveHumanPosture(body, { ...carried, limbs }).pose;
    }
    // Each catching arm is one admitted trajectory over where its goal is
    // written, from the reach through the contact, the give and the carry,
    // at the law's own pace, never refitted per second. The instants the law
    // states the hand at (formed by `prepare`, at rest on the body at
    // `secured`, before the chest at `held`) are its knots, instants of the
    // trajectory's grid (`ISpan.knots`), so the hand is played there as stated,
    // not between two frames.
    const knots: number[] = (["prepare", "secured", "held"] as const)
      .map((name: "prepare" | "secured" | "held"): number => clock.at(name))
      .filter((t: number): boolean => t > reach && t < duration);
    const composed: IAutoMovieMotionHumanActionPlan = sides.reduce(
      (
        plan: IAutoMovieMotionHumanActionPlan,
        side: AutoMovieHumanSide,
      ): IAutoMovieMotionHumanActionPlan =>
        trajectoryArmAtPace({ body, entry: { pose: before(side) } }, plan, side, {
          start: reach,
          ready: contact,
          relax: duration,
          end: duration,
          knots,
        }),
      composeMotionHumanAction({
        base,
        clock,
        contact: "contact",
        // Each arm's move owns its hand's channel and forms the fitted palm's
        // flat shape itself, so no second primitive claims that hand.
        primitives: sides.map(hand),
      }),
    );
    // The ball only needs the composed posture once it follows the sternum.
    function path(seconds: number): IAutoMovieVector3 {
      if (seconds <= secured) return throughGive(seconds);
      const resolution: IAutoMoviePoseResolution.Getter =
        prepareHumanPoseResolution();
      return object(
        seconds,
        composed.posture(seconds, undefined, resolution),
        resolution,
      );
    }
    return {
      ...composed,
      object: path,
      offers: { family: "catchObject", object: path },
    };
  }
}

/*
 * One hand's grip on the ball at a contact angle: the palm's outward direction
 * from the ball's centre, the palm surface's support off the ball, the hand's
 * shape, the target it is placed by, a pocketed catch's correction, and the
 * attitude it meets the ball in.
 */
interface IGrip {
  outward: IAutoMovieVector3;
  support: number;
  shape: IAutoMovieMotionHumanHand.Shape;
  prepared: ReturnType<typeof prepareHumanHandTarget>;
  corrected:
    | ReturnType<typeof prepareHumanArmTargetTarget>
    | undefined;
  meeting0: IAutoMovieQuaternion;
}
