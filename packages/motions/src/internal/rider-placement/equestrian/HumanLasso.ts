import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineGravity,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanLasso,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../../authoring/AutoMovieMotionHumanBend";
import { trajectoryArmGoal } from "../../arm-placement/trajectoryArmGoal";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_BONES_RIGHT_SHOULDER } from "../../body-kinematics/HUMAN_BONES_RIGHT_SHOULDER";
import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { prepareStrikingHeldHand } from "../../striking-held/prepareStrikingHeldHand";
import { readStrikingHeldGrips } from "../../striking-held/readStrikingHeldGrips";
import { readStrikingHeldProps } from "../../striking-held/readStrikingHeldProps";
import { readStrikingHeldTool } from "../../striking-held/readStrikingHeldTool";
import {
  HUMAN_LASSO_DATA_SWING,
  HUMAN_LASSO_DATA_UP,
  HUMAN_LASSO_DATA_HAND,
  HUMAN_LASSO_DATA_REACH,
} from "./HumanLassoData";
import {
  HumanMountedFrame,
  type IHumanMountedFrameReader,
  humanMountedFrameMove,
  HUMAN_MOUNTED_FRAME_LOCAL,
  prepareHumanMountedFrameContact,
  humanMountedFrameTraced,
} from "./HumanMountedFrame";
import { humanLassoAdmit, humanLassoAdmitWristReach } from "./humanLassoAdmit";
import { prepareOffset as humanHandPrepareOffset } from "../../hand-placement/human-hand/prepareOffset";

/**
 * Rope from the saddle (`IAutoMovieMotionHumanLasso`): carried on the saddle,
 * the rider's wrist circles over the right shoulder, one turn per stride of the
 * horse's own stride cue (or per second); the hand takes the turn its arm
 * strains least in, and the held lariat goes where the hand holds it
 * (`StrikingHeld`); at the release the wrist reaches out toward the target and
 * the lariat is launched so its loop's centre flies the projectile that meets
 * the target's contact at the catch; with a dally the hand then circles the
 * horn its turns and holds there. Register `HumanLasso` to use it.
 */
export const HumanLasso: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanLasso> =
  {
    name: "lasso",
    interrupts: {},
    plan: planHumanLasso,
  };

/**
 * Admit the throw, lay the swing and the launch, then sample.
 */
function planHumanLasso(context: Context): IAutoMovieMotionHumanActionPlan {
  const params: IAutoMovieMotionHumanLasso = context.params;
  const entered: IAutoMovieMotionHumanBase = context.entry.base;
  if (entered.kind !== "seated")
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "base",
      value: entered.kind,
      feasible: { kind: "alternatives", values: ["ride", "mounted"] },
      reason: `a rope is swung from the saddle, and the performer is ${entered.kind}`,
      fix: "ride the horse first",
    });
  const flight: number = humanLassoAdmit(params);

  const support: IAutoMovieMotionHumanPropReader = context.prop(params.on);
  const carrier: IHumanMountedFrameReader = HumanMountedFrame(
    support,
    params.on,
    params.frame,
  );
  const origin: IAutoMovieRigidTransform = carrier(context.offset);
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const tool: IAutoMovieMotionHumanStrikingHeld.ITool = readStrikingHeldTool(
    context,
    "right",
    params.lariat,
    { tip: "loop" },
  );

  // The circle, in the carrier contact's frame: level over the entry's own right shoulder joint and out to its side, so the arm never crosses the head; its outermost point as far from the shoulder as the arm reaches at the elbow's flexion, every other point nearer.
  const local: IAutoMovieMotionHumanPosture = humanMountedFrameMove(
    entry,
    origin,
    HUMAN_MOUNTED_FRAME_LOCAL,
  );
  const shoulder: IAutoMovieVector3 = preparePoseBones(
    context.body,
    HUMAN_BONES_RIGHT_SHOULDER,
  )(
    prepareResolveHumanPosture(context.body, HUMAN_BONES_RIGHT_SHOULDER)({
      ...local,
      limbs: {},
    }).pose,
  )[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
  const upper: number = context.body.measure.upperArm;
  const fore: number = context.body.measure.forearm;
  const wristReach: number = humanLassoAdmitWristReach(upper, fore);

  const heading: IAutoMovieQuaternion = humanPostureHeading(local);
  const forward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
    ...AutoMovieEngineQuaternion.rotateVector(heading, { x: 0, y: 0, z: 1 }),
    y: 0,
  });
  const left: IAutoMovieVector3 = { x: forward.z, y: 0, z: -forward.x };
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.add(
      shoulder,
      AutoMovieEngineVector3.scale(left, -HUMAN_LASSO_DATA_SWING.radius),
    ),
    {
      x: 0,
      y: Math.sqrt(
        wristReach * wristReach -
          4 * HUMAN_LASSO_DATA_SWING.radius * HUMAN_LASSO_DATA_SWING.radius,
      ),
      z: 0,
    },
  );
  const arrival: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    centre,
    AutoMovieEngineVector3.scale(forward, HUMAN_LASSO_DATA_SWING.radius),
  );
  // The hand turned so the lariat runs out level along a direction, its edge along the circle's way round; the loop's centre from the wrist under that turn.
  function attitude(axis: IAutoMovieVector3): IAutoMovieQuaternion {
    return prepareStrikingHeldHand(
      tool,
      0,
      axis,
      AutoMovieEngineVector3.cross(HUMAN_LASSO_DATA_UP, axis),
    )(centre).rotation;
  }
  const gripToLoop: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    humanHandPrepareOffset(context.body, "right", "grip")().point,
    tool.tip,
  );

  // The swing's clock: the stride's mean period, or a second a turn. The wrist first rises from where the entry holds it to the circle's front, at the swing's own speed under a minimum-jerk profile, slowed by the action's time scale where its trajectory needs more (`HumanPerformanceTempo`), and the swing begins on the first stride instant after it arrives.
  const shown0: IAutoMovieVector3 = preparePoseBones(
    context.body,
    HUMAN_LASSO_DATA_HAND,
  )(context.entry.pose)[AutoMovieEngineBoneIndex.rightHand]!.worldPosition;
  const rest: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(origin.rotation),
    AutoMovieEngineVector3.subtract(shown0, origin.position),
  );
  let period: number = 1;
  let instants: number[] = [0];
  if (params.stride !== undefined) {
    instants = context
      .cue(params.stride)
      .map((c) => c.time - context.offset)
      .filter((t: number): boolean => t >= 0)
      .sort((a: number, b: number): number => a - b);
    if (instants.length < 2)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "stride",
        value: params.stride,
        feasible: null,
        reason:
          "the swing keeps time with a stride track of at least two instants inside the act",
        fix: "cue the horse's stride",
      });
    period =
      (instants[instants.length - 1]! - instants[0]!) / (instants.length - 1);
  }
  const { share, rate }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const raise: number =
    ((context.tempo ?? 1) *
      rate(0.5) *
      AutoMovieEngineVector3.distance(rest, arrival) *
      period) /
    (2 * Math.PI * HUMAN_LASSO_DATA_SWING.radius);
  const phase0: number =
    instants[
      AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
        instants.length,
        (i: number): number => instants[i]!,
      )(raise)
    ] ?? instants[0]! + Math.ceil((raise - instants[0]!) / period) * period;
  const release: number = phase0 + params.swings * period;
  const reach: number = release - HUMAN_LASSO_DATA_SWING.throw;
  const caught: number = release + flight;
  const turns: number = params.dally?.turns ?? 0;
  const duration: number = caught + turns * HUMAN_LASSO_DATA_SWING.turn + 0.5;

  // The throw: from the circle toward where the target's contact will be at the catch, read in the carrier's frame at the release.
  const at: IAutoMovieVector3 = prepareHumanMountedFrameContact(
    context.prop(params.target.subject),
    params.target.contact,
  )(context.offset + caught);
  const released: IAutoMovieRigidTransform = carrier(context.offset + release);
  const toward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(
      AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(released.rotation),
        AutoMovieEngineVector3.subtract(at, released.position),
      ),
      centre,
    ),
  );
  const level: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
    ...toward,
    y: 0,
  });
  const thrown: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    centre,
    AutoMovieEngineVector3.scale(toward, HUMAN_LASSO_DATA_SWING.radius),
  );
  const out: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    released.position,
    AutoMovieEngineQuaternion.rotateVector(
      released.rotation,
      AutoMovieEngineVector3.add(
        thrown,
        AutoMovieEngineQuaternion.rotateVector(attitude(level), gripToLoop),
      ),
    ),
  );
  const distance: number = AutoMovieEngineVector3.distance(out, at);
  if (distance > HUMAN_LASSO_DATA_REACH)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "target",
      value: distance,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: HUMAN_LASSO_DATA_REACH,
        unit: "m",
      },
      reason: `the target lies ${distance.toFixed(3)} m from the release, beyond a loop's ${HUMAN_LASSO_DATA_REACH} m`,
      fix: "ride closer to the animal before the throw",
    });
  const g: number = AutoMovieEngineGravity.STANDARD;
  const velocity: IAutoMovieVector3 = {
    x: (at.x - out.x) / flight,
    y: (at.y - out.y) / flight + 0.5 * g * flight,
    z: (at.z - out.z) / flight,
  };

  // The wrist at the circle's front until the swing begins, round the circle, then reaching out to the throw's point.
  function circled(t: number): IAutoMovieVector3 {
    const angle: number = (2 * Math.PI * (t - phase0)) / period;
    return AutoMovieEngineVector3.add(
      centre,
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(
          forward,
          HUMAN_LASSO_DATA_SWING.radius * Math.cos(angle),
        ),
        AutoMovieEngineVector3.scale(
          left,
          HUMAN_LASSO_DATA_SWING.radius * Math.sin(angle),
        ),
      ),
    );
  }
  const drawn: (ratio: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(circled(reach), thrown);
  function wrist(t: number): IAutoMovieVector3 {
    return t < phase0
      ? arrival
      : t < reach
        ? circled(t)
        : drawn(Math.min(1, (t - reach) / HUMAN_LASSO_DATA_SWING.throw));
  }
  const windows: IAutoMovieMotionHumanContactWindow[] = readStrikingHeldGrips(
    tool,
  ).map(
    (
      w: IAutoMovieMotionHumanContactWindow,
    ): IAutoMovieMotionHumanContactWindow => ({
      ...w,
      end: Math.min(w.end, release / duration),
    }),
  );
  if (params.dally !== undefined)
    windows.push({
      part: "rightHand",
      kind: "grip",
      start: caught / duration,
      end: 1,
      support: { kind: "prop", subject: params.on },
    });
  const hornAt: ((t: number) => IAutoMovieVector3) | undefined =
    params.dally === undefined
      ? undefined
      : prepareHumanMountedFrameContact(support, params.dally.horn);
  const hung: IAutoMovieVector3 = AutoMovieMotionHumanBend.prepareHang(
    context.body,
    "right",
  )(local);
  const goals: IAutoMovieMotionHumanActionPlan = {
    end: duration,
    events: [
      ...Array.from({ length: params.swings }, (_: unknown, k: number) => ({
        name: `swing:${k}`,
        time: (phase0 + k * period),
      })),
      { name: "release", time: release },
      { name: "catch", time: caught },
      ...(params.dally === undefined
        ? []
        : [
            {
              name: "dallied",
              time: (caught + turns * HUMAN_LASSO_DATA_SWING.turn),
            },
          ]),
    ],
    contacts: [
      {
        part: "seat",
        kind: "seat",
        start: 0,
        end: 1,
        support: { kind: "prop", subject: params.on },
      },
      ...windows,
    ],
    base: entered,
    holds: readStrikingHeldProps(context, tool),
    launches: [
      {
        prop: params.lariat,
        time: context.offset + release,
        point: out,
        velocity,
      },
    ],
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      const clamped: number = Math.max(0, Math.min(duration, t));
      const film: number = context.offset + clamped;
      const placed: IAutoMovieRigidTransform = carrier(film);
      // The wrist on its circle, then out to the throw; after the release it
      // comes back to the horn while the loop flies and dallies round it, or
      // without a dally stays where the throw left it, so the arm runs on
      // from the throw with no seam. The hand's turn is left to the arm and
      // the elbow hung from the body; laid in the carrier's frame.
      let point: IAutoMovieVector3 = clamped < release ? wrist(clamped) : thrown;
      if (clamped >= release && params.dally !== undefined) {
        const horn: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.inverse(placed.rotation),
          AutoMovieEngineVector3.subtract(hornAt!(film), placed.position),
        );
        const angle: number =
          2 *
          Math.PI *
          Math.min(
            turns,
            Math.max(0, clamped - caught) / HUMAN_LASSO_DATA_SWING.turn,
          );
        const wrap: IAutoMovieVector3 = AutoMovieEngineVector3.add(horn, {
          x: HUMAN_LASSO_DATA_SWING.wrap * Math.cos(angle),
          y: 0.02,
          z: HUMAN_LASSO_DATA_SWING.wrap * Math.sin(angle),
        });
        point =
          clamped < caught
            ? AutoMovieEngineVector3.prepareLerp(
                thrown,
                wrap,
              )(share((clamped - release) / flight))
            : wrap;
      }
      const swung: IAutoMovieMotionHumanPosture = {
        ...local,
        limbs: {
          ...local.limbs,
          rightArm: {
            point,
            bend: hung,
            elbow: "strain",
          },
        },
      };
      return humanMountedFrameMove(swung, HUMAN_MOUNTED_FRAME_LOCAL, placed);
    },
  };
  // The swinging arm is laid as a planned trajectory on the wrist's circle, paced at the swing's own peak speed: the wrist's, or a hand point's a hand's length out as the hand turns once a turn of the circle; the reach into the swing, the swing held to the release; after it the plan's own goal carries the arm on from the throw to the horn and round it.
  let peak: number =
    (2 * Math.PI * (HUMAN_LASSO_DATA_SWING.radius + context.body.measure.hand)) /
    period;
  for (let k: number = 1; k <= 64; ++k) {
    const a: number = (release * (k - 1)) / 64;
    const b: number = (release * k) / 64;
    peak = Math.max(
      peak,
      AutoMovieEngineVector3.distance(wrist(b), wrist(a)) / (b - a),
    );
  }
  return humanMountedFrameTraced(
    goals,
    carrier,
    context.offset,
    (laid: IAutoMovieMotionHumanActionPlan) =>
      trajectoryArmGoal({
        context,
        plan: laid,
        side: "right",
        span: {
          start: 0,
          ready: phase0,
          relax: release,
          end: release,
        },
        pace: (): number => peak,
      }),
  );
}

/**
 * The law's context.
 */
type Context = IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLasso>;
