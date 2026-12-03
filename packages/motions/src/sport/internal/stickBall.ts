import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanActionKey,
  IAutoMovieAffordance,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPlaced,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanStickBall,
  IAutoMovieMotionPropHold,
  IAutoMovieMotionPropLaunch,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanBall } from "../../ballStrike/internal/HumanBall";
import { humanBaseUnder } from "../../compose/internal/humanBaseUnder";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { prepareHumanArmAnglesAngles } from "../../compose/internal/prepareHumanArmAnglesAngles";
import { humanPlacedArm } from "../../compose/internal/humanPlacedArm";
import { prepareHumanPlacedJoint } from "../../compose/internal/prepareHumanPlacedJoint";
import { prepareHumanPlacedShoulders } from "../../compose/internal/prepareHumanPlacedShoulders";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { prepareHumanGripFingers } from "../../compose/internal/prepareHumanGripFingers";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareThrowObjectCurve } from "../../throwing/internal/prepareThrowObjectCurve";
import { prepareAdmitPuckContact } from "./prepareAdmitPuckContact";
import { stickBallClock } from "./stickBallClock";
import { stickBallModel } from "./stickBallModel";
import { stickBallPoint } from "./stickBallPoint";
import { prepareMotionClock } from "../../compose/internal/prepareMotionClock";
import { prepareHumanTimingAimed } from "../../compose/internal/prepareHumanTimingAimed";
import { HumanHandShape } from "../../posture/internal/HumanHandShape";
import { humanFrameTurn } from "../../posture/internal/humanFrameTurn";

/*
 * A hockey blade push or a lacrosse pocket exchange. The carrier owns the foot
 * plants or skating path. The two arm goals follow one rigid stick frame, from
 * its displayed starting pose through the working cue to a follow-through. A
 * hand that does not already hold the stick first reaches its grip from the
 * entry arm, timed as a reach-to-grasp, while the stick waits; its grip opens
 * there. The follow-through turns the stick about the top hand's grip. Both
 * hands leave the stick held, so the actions that follow carry it. The ball
 * remains the same named prop.
 *
 * The field push uses the FIH playing face and the ice push reads the puck's
 * radial dimension as well as the blade. The lacrosse scoop seats the ball in
 * the crosse, and the pass declares release on the same clock. The teaching
 * sources are FIH 2026 §2, IIHF 2026–27 §§10 and 13, and USA Lacrosse's Learn
 * the Basics. Phase shares, shaft inclination and default speed are provisional
 * film-staging values.
 */
export namespace stickBall {
  /*
   * This law's action name.
   */
  export const name: AutoMovieMotionHumanActionKey = "stickBall";

  /*
   * The stroke owns both arms and hands while its carrier retains support.
   */
  export const overlay: boolean = true;

  /*
   * After contact the performer may reset or begin another stick action.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] =
    AutoMovieMotionHumanCut.table({
      rows: [
        { target: "stickBall", window: "fromStrokeEnd", blend: "quick" },
        { target: "stand", window: "fromStrokeEnd", blend: "smooth" },
      ],
    });

  /*
   * Plan the named tool's working contact and the ball's next state.
   * Parameter context: The body, authored props and optional support carrier.
   * Returns: A sampled two-hand plan with a prop launch or pocket mount.
   * If a required affordance is absent, a duration or
   * speed is invalid, a grip is out of reach, or the fitted ice blade misses
   * the puck rim.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStickBall.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const { params, body } = context;
    if (params.stick === params.ball)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "ball",
        value: params.ball,
        reason: "the stick and the object it moves must be separate props",
        fix: "name distinct stick and ball subjects",
      });
    const duration: number = AutoMovieMotionHumanRefusal.Bound.above(
      "duration",
      params.duration ?? 0.75,
      0,
      "s",
    );
    const head: AutoMovieHumanSide = params.hand ?? "right";
    const rear: AutoMovieHumanSide = head === "left" ? "right" : "left";
    const stick: IAutoMovieMotionHumanPropReader = context.prop(params.stick);
    const ball: IAutoMovieMotionHumanPropReader = context.prop(params.ball);
    const initial: IAutoMovieRigidTransform = stick.frame(context.offset);
    const shaft: IAutoMovieAffordance = stickBallPoint(stick, "grip");
    const arm: number = body.measure.upperArm + body.measure.forearm;
    const gap: number =
      shaft.length === undefined ? 0 : Math.min(shaft.length / 3, 0.55 * arm);
    AutoMovieMotionHumanRefusal.Bound.above("grip", gap, 0, "m");
    /*
     * Each hand's grip on the shaft, in the stick's frame.
     */
    function gripOf(hand: AutoMovieHumanSide): IAutoMovieVector3 {
      return AutoMovieEngineVector3.add(
        shaft.frame.translation,
        AutoMovieEngineVector3.scale(
          stickBallModel.UP,
          ((hand === head ? -1 : 1) * gap) / 2,
        ),
      );
    }
    const gripsAt: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
      left: gripOf("left"),
      right: gripOf("right"),
    };
    // A hand that does not hold the stick at the entry (`entry.holds`) takes
    // its grip first, timed as a reach-to-grasp onto the shaft (McIntosh,
    // Mon-Williams and Tresilian 2018, `humanTimingAimed`),
    // while the stick waits where it stands; the stroke then runs on its own
    // shares. A hand that holds it keeps it from the entry.
    const reaching: AutoMovieHumanSide[] = [head, rear].filter(
      (hand: AutoMovieHumanSide): boolean =>
        context.entry.holds[hand] !== params.stick,
    );
    const initialPoints:
      | Record<AutoMovieHumanSide, IAutoMovieVector3>
      | undefined =
      reaching.length === 0
        ? undefined
        : {
            left: stickBallModel.world(initial, gripsAt.left),
            right: stickBallModel.world(initial, gripsAt.right),
          };
    let taken: number = 0;
    const aimTime = prepareHumanTimingAimed(shaft.width ?? 0);
    for (const hand of reaching) {
      const bones: IAutoMovieResolvedBones = preparePoseBones(
        body,
        HumanHand.frameBones(body, hand, "grip"),
      )(context.entry.pose);
      const frame = HumanHand.prepareFrame(body, hand, "grip");
      taken = Math.max(
        taken,
        aimTime(
          AutoMovieEngineVector3.length(
            AutoMovieEngineVector3.subtract(
              initialPoints![hand],
              frame(bones).point,
            ),
          ),
        ),
      );
    }
    const clock: IAutoMovieMotionClock = stickBallClock(taken, duration);
    const time: number = clock.time("stroke");
    const filmTime: number = context.offset + time;
    const base: IAutoMovieMotionHumanActionPlan = humanBaseUnder(
      context,
      clock.end,
    );
    const cue: IAutoMovieMotionHumanPosture = base.posture(time);

    const ballFrame: IAutoMovieRigidTransform = ball.frame(filmTime);
    const ballMaterial: HumanBall.IPlaced = HumanBall.preparePlaced(
      ball.prop,
      "ball",
    );
    const ballShape: HumanBall.IBall = ballMaterial.read(ballFrame);
    const scoop: boolean = params.kind === "lacrosseScoop";
    const pocketPass: boolean = params.kind === "lacrossePass";
    const pocket: boolean = scoop || pocketPass;
    const ice: boolean = params.kind === "iceHockey";
    const working: IAutoMovieAffordance = stickBallPoint(
      stick,
      pocket ? "pocket" : "blade",
    );
    if (scoop) stickBallPoint(stick, "scoop");
    if (pocketPass) {
      const mount: ReturnType<
        NonNullable<IAutoMovieMotionHumanPropReader["mountAt"]>
      > = ball.mountAt?.(context.offset);
      if (mount?.prop !== params.stick || mount.point !== "pocket")
        throw new AutoMovieMotionHumanRefusal({
          kind: "affordance",
          axis: "ball",
          value: params.ball,
          reason:
            "the passing crosse must already carry the ball in its pocket",
          fix: "scoop the ball or mount it to this crosse's pocket before passing",
        });
      const separation: number = AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(
          stickBallModel.world(initial, working.frame.translation),
          ball.frame(context.offset).position,
        ),
      );
      if (separation > ballShape.radius / 2)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "ball",
          value: separation,
          reason:
            "the ball is outside the working pocket at the start of the pass",
          fix: "scoop or mount the ball into the crosse before this action",
        });
    }

    const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      humanFrameTurn(cue.yaw),
      stickBallModel.FORWARD,
    );
    const target: IAutoMovieVector3 | undefined =
      params.target === undefined
        ? undefined
        : context.prepareAim(params.target)(filmTime).point;
    const delta: IAutoMovieVector3 =
      target === undefined
        ? forward
        : AutoMovieEngineVector3.subtract(target, ballShape.centre);
    const horizontal: IAutoMovieVector3 = { x: delta.x, y: 0, z: delta.z };
    AutoMovieMotionHumanRefusal.Bound.above(
      "target",
      AutoMovieEngineVector3.length(horizontal),
      0,
      "m",
    );
    const line: IAutoMovieVector3 =
      AutoMovieEngineVector3.normalize(horizontal);
    const yaw: number = (Math.atan2(line.x, line.z) * 180) / Math.PI;

    const side: number = head === "left" ? 1 : -1;
    // The ice blade's long edge stays horizontal. The crosse passes under
    // the loose ball with its open face turned nearly up.
    const pitch: number = scoop ? -80 : ice ? -35 : 0;
    const roll: number = pocketPass ? 148 * side : ice ? 0 : 28 * side;
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      humanFrameTurn(yaw),
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.prepareAxisAngle(stickBallModel.SIDE)(pitch),
        AutoMovieEngineQuaternion.prepareAxisAngle(stickBallModel.FORWARD)(
          roll,
        ),
      ),
    );
    const rim: IAutoMovieAffordance | undefined = ice
      ? stickBallPoint(ball, "rim")
      : undefined;
    const radial: number =
      rim === undefined
        ? ballShape.radius
        : AutoMovieMotionHumanRefusal.Bound.above(
            "rim",
            (rim.width ?? 0) / 2,
            0,
            "m",
          );
    const strokePoint: IAutoMovieVector3 = pocketPass
      ? AutoMovieEngineVector3.add(
          prepareHumanPlacedShoulders(body)(cue),
          AutoMovieEngineVector3.scale(line, 0.4 * arm),
        )
      : scoop
        ? ballFrame.position
        : AutoMovieEngineVector3.subtract(
            ballShape.centre,
            AutoMovieEngineVector3.scale(line, radial),
          );
    const workingPoint: IAutoMovieVector3 = ice
      ? {
          ...working.frame.translation,
          y: Math.min(
            working.frame.translation.y,
            ballShape.radius / Math.cos((pitch * Math.PI) / 180),
          ),
        }
      : working.frame.translation;
    const impact: IAutoMovieRigidTransform = {
      position: AutoMovieEngineVector3.subtract(
        strokePoint,
        AutoMovieEngineQuaternion.rotateVector(rotation, workingPoint),
      ),
      rotation,
    };
    const travel: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(line, arm * (scoop ? 0.16 : 0.32)),
      { x: 0, y: arm * (scoop ? 0.48 : pocketPass ? -0.16 : 0), z: 0 },
    );
    const followSpan: number = clock.time("strokeEnd") - time;
    const through: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      travel,
      1 / followSpan,
    );
    const approachPath: (t: number) => IAutoMovieVector3 =
      prepareThrowObjectCurve(
        initial.position,
        stickBallModel.REST,
        impact.position,
        through,
        time - taken,
      );
    const followPath: (t: number) => IAutoMovieVector3 =
      prepareThrowObjectCurve(
        impact.position,
        through,
        AutoMovieEngineVector3.add(impact.position, travel),
        stickBallModel.REST,
        followSpan,
      );
    const approach: ReturnType<typeof prepareMotionClock> = prepareMotionClock(
      clock,
      "gripped",
      "stroke",
    );
    const follow: ReturnType<typeof prepareMotionClock> = prepareMotionClock(
      clock,
      "stroke",
      "strokeEnd",
    );
    // The follow-through turns the stick about the top hand's grip, the
    // lever a shot is played with (the bottom hand pushes, the top hand
    // holds the pivot: Lomond, Turcotte and Pearsall 2007, Sports Biomech
    // 6:225), so the working point runs on along the travel while the top
    // hand stays where the stroke left it. Translated whole instead, the
    // stick would carry the top hand across the body, through the other arm.
    const pivot: IAutoMovieVector3 = stickBallModel.world(
      impact,
      gripsAt[rear],
    );
    const outward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      stickBallModel.world(impact, workingPoint),
      pivot,
    );
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(travel);
    const hinge: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
      outward,
      along,
    );
    const lever: number = AutoMovieEngineVector3.length(outward);
    const levered: boolean =
      AutoMovieEngineVector3.length(hinge) > 1e-6 * lever && lever > 0;
    const turnAbout: ((angle: number) => IAutoMovieQuaternion) | undefined =
      levered
        ? AutoMovieEngineQuaternion.prepareAxisAngle(
            AutoMovieEngineVector3.normalize(hinge),
          )
        : undefined;
    const approachTurn: (ratio: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareSlerp(initial.rotation, impact.rotation);
    const arm0: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      impact.position,
      pivot,
    );
    /*
     * The shared rigid frame sampled by both hands.
     */
    function tool(
      posture: IAutoMovieMotionHumanPosture,
      t: number,
    ): IAutoMovieRigidTransform {
      if (t < time)
        return {
          position: approachPath(t - taken),
          rotation: approachTurn(approach.progress(t)),
        };
      const carried: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.subtract(posture.root, cue.root),
        follow.progress(t),
      );
      const moved: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        followPath(Math.min(followSpan, t - time)),
        impact.position,
      );
      if (turnAbout === undefined)
        return {
          position: AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.add(impact.position, moved),
            carried,
          ),
          rotation: impact.rotation,
        };
      // The working point's advance along the travel is an arc of the lever.
      const turn: IAutoMovieQuaternion = turnAbout(
        (AutoMovieEngineVector3.dot(moved, along) / lever) * (180 / Math.PI),
      );
      return {
        position: AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.add(
            pivot,
            AutoMovieEngineQuaternion.rotateVector(turn, arm0),
          ),
          carried,
        ),
        rotation: AutoMovieEngineQuaternion.multiply(turn, impact.rotation),
      };
    }

    const primitives: IAutoMovieMotionHumanPrimitive[] = [];
    const grips: IAutoMovieMotionHumanContactWindow[] = [];
    // The stick stays in both hands after the stroke, carried with the
    // trunk by the actions that follow until one takes a hand over.
    const holds: IAutoMovieMotionPropHold[] = [];
    const taking: ReturnType<typeof prepareMotionClock> | undefined =
      taken > 0 ? prepareMotionClock(clock, "start", "gripped") : undefined;
    const initialForward: IAutoMovieVector3 | undefined =
      taking === undefined
        ? undefined
        : AutoMovieEngineQuaternion.rotateVector(
            initial.rotation,
            stickBallModel.FORWARD,
          );
    for (const hand of [head, rear]) {
      const grip: IAutoMovieVector3 = gripsAt[hand];
      const takes: boolean =
        taking !== undefined && context.entry.holds[hand] !== params.stick;
      const weight: (t: number) => number =
        takes && taking !== undefined ? taking.progress : (): number => 1;
      const facing: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        stickBallModel.SIDE,
        hand === "left" ? -1 : 1,
      );
      const initialPlace: IAutoMovieMotionHumanPlaced.IPlace | undefined =
        initialForward === undefined
          ? undefined
          : {
              point: initialPoints![hand],
              facing: AutoMovieEngineQuaternion.rotateVector(
                initial.rotation,
                facing,
              ),
              forward: initialForward,
            };
      const shoulder: IAutoMovieVector3 = prepareHumanPlacedJoint(
        body,
        `${hand}UpperArm`,
      )(cue);
      const reach: number = AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(
          stickBallModel.world(impact, grip),
          shoulder,
        ),
      );
      const handOffset: number = AutoMovieEngineVector3.length(
        HumanHand.prepareOffset(body, hand, "grip", "fist")().point,
      );
      if (reach > arm + handOffset)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "stick",
          value: reach,
          reason: `the ${hand} hand cannot reach the shaft at the ball contact`,
          fix: "bring the ball within reach of the body on the declared support or change the heading",
        });
      primitives.push(
        ...humanPlacedArm({
          body,
          side: hand,
          start: 0,
          end: clock.end,
          rest: prepareHumanArmAnglesAngles(hand)(context.entry.pose),
          weight,
          surface: "grip",
          shape: "fist",
          place: (posture: IAutoMovieMotionHumanPosture, t: number) => {
            if (initialPlace !== undefined && t < taken) return initialPlace;
            const frame: IAutoMovieRigidTransform = tool(posture, t);
            return {
              point: stickBallModel.world(frame, grip),
              facing: AutoMovieEngineQuaternion.rotateVector(
                frame.rotation,
                facing,
              ),
              forward: AutoMovieEngineQuaternion.rotateVector(
                frame.rotation,
                stickBallModel.FORWARD,
              ),
            };
          },
        }),
      );
      grips.push({
        part: `${hand}Hand`,
        kind: "grip",
        start: takes ? taken / clock.end : 0,
        end: 1,
        support: { kind: "prop", subject: params.stick },
      });
      holds.push({
        side: hand,
        prop: params.stick,
        start: takes ? taken / clock.end : 0,
        fingers: takes
          ? HumanHandShape(hand, "fist")
          : prepareHumanGripFingers(hand)(context.entry.pose),
      });
    }

    const action: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
      base,
      clock,
      contact: "stroke",
      primitives,
    });
    if (ice)
      prepareAdmitPuckContact(
        context,
        action,
        initial,
        working,
        strokePoint,
        line,
      )(time, taken);
    const contacts: IAutoMovieMotionHumanContactWindow[] = [
      ...action.contacts,
      ...grips,
    ];
    if (scoop)
      return {
        ...action,
        contacts,
        holds,
        mounts: [
          {
            prop: params.ball,
            onto: params.stick,
            point: "pocket",
            start: time / clock.end,
          },
        ],
      };

    const speed: number = AutoMovieMotionHumanRefusal.Bound.above(
      "speed",
      params.speed ?? (pocketPass ? 6 : 3),
      0,
      "m/s",
    );
    const launch: IAutoMovieMotionPropLaunch = {
      prop: params.ball,
      time: time,
      point: pocketPass ? strokePoint : ballFrame.position,
      velocity: AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(
          pocketPass
            ? AutoMovieEngineVector3.normalize(
                target === undefined
                  ? line
                  : AutoMovieEngineVector3.subtract(target, strokePoint),
              )
            : line,
          speed,
        ),
        AutoMovieEngineVector3.scale(stickBallModel.UP, pocketPass ? 0 : 0.3),
      ),
      ...(rim === undefined
        ? {
            sphere: {
              radius: ballShape.radius,
              centre: ballMaterial.grip,
            },
          }
        : {}),
    };
    return { ...action, contacts, holds, launches: [launch] };
  }
}
