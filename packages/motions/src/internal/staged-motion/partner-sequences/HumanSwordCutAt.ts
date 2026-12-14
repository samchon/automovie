import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResult,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieMotionHumanSword,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IStagedBladeLaw } from "../../weapon/IStagedBladeLaw";

import { withContactWarnings } from "../../partner-contact/withContactWarnings";

import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { prepareTurnedHandFrame } from "../../rider-placement/riding/prepareTurnedHandFrame";
import { planTracedStrikingBlade } from "../../striking-blade/planTracedStrikingBlade";
import { STRIKING_ROLL_LIMITS } from "../../striking-held/STRIKING_ROLL_LIMITS";
import { prepareReachableStrikingRoll } from "../../striking-held/prepareReachableStrikingRoll";
import { prepareStrikingReachMiss } from "../../striking-held/prepareStrikingReachMiss";
import { prepareStrikingRollHand } from "../../striking-held/prepareStrikingRollHand";
import { readStrikingHeldInterrupts } from "../../striking-held/readStrikingHeldInterrupts";
import { HUMAN_SWORD_CONE } from "./HUMAN_SWORD_CONE";
import { HUMAN_SWORD_FIX } from "./HUMAN_SWORD_FIX";
import { HUMAN_SWORD_LANDS } from "./HUMAN_SWORD_LANDS";
import { HUMAN_SWORD_LINES } from "./HUMAN_SWORD_LINES";
import { HUMAN_SWORD_SWING } from "./HUMAN_SWORD_SWING";
import { HumanSwordFollow } from "./HumanSwordFollow";
import type { IHumanSwordFollowFollower } from "./IHumanSwordFollowFollower";
import { humanSwordAim } from "./humanSwordAim";
import { humanSwordHeld } from "./humanSwordHeld";
import { humanSwordLandingFrame } from "./humanSwordLandingFrame";
import { humanSwordSetup } from "./humanSwordSetup";
import { humanSwordStopped } from "./humanSwordStopped";
import { humanSwordTimingSetting } from "./humanSwordTimingSetting";
import { humanSwordTimingTimed } from "./humanSwordTimingTimed";
import { humanSwordTimingTravel } from "./humanSwordTimingTravel";
import { humanSwordWeak } from "./humanSwordWeak";
import { isTakenSwordAttack } from "./isTakenSwordAttack";

/**
 * Cut along one of the eight lines at a given speed of the striking part: the
 * landing part passes through the target at the decisive instant (`stroke`),
 * edge leading, at that speed. A target beyond the arm with the chosen advance
 * is refused on `target`. The arm is laid from its entry hold through the cut
 * as one admitted trajectory, and the cut admits its blade leaned about the travel
 * through the target as far as `HumanSword.CONE` keeps it: the arm planner
 * chooses the lean (`IAutoMovieMotionHumanStrikingBlade.IFamily`), and where
 * none is admitted, the chosen landing's refusal stands.
 * Parameter speed: The striking part's peak speed at contact, metres a second, at
 * novice and at elite skill, read on the performer's `speed` skill:
 * `SPEED.cut` for a blade, or a row's own measured band for an implement.
 * Returns: The cut's law, named `swordCut` at every speed, so a row of it is of
 * the cut's family.
 */
export function HumanSwordCutAt(
  speed: readonly [number, number],
): IStagedBladeLaw<IAutoMovieMotionHumanSword.ICut> {
  return {
    name: "swordCut",
    interrupts: readStrikingHeldInterrupts("strokeEnd"),
    plan: (
      context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSword.ICut>,
    ): ReturnType<typeof humanSwordSetup> => humanSwordSetup(context, (
      s: IAutoMovieMotionHumanSword.ISetup,
    ): IAutoMovieResult<IAutoMovieMotionHumanActionPlan, IAutoMovieMotionError, null> => {
      // What lands is the held thing's own striking part: `LANDS.cut` along
      // its edge from the hand's end, or its working point when it declares
      // no edge.
      const back: number =
        s.tool.span === null
          ? 0
          : s.tool.span[1] -
            HUMAN_SWORD_LANDS.cut * (s.tool.span[1] - s.tool.span[0]);
      const measured: ReturnType<typeof humanSwordAim> = humanSwordAim(
        context,
        s,
        back,
      );
      if (!measured.success) return measured;
      const a: IAutoMovieMotionHumanSword.IAim = measured.value;
      const [out, up]: readonly [number, number] =
        HUMAN_SWORD_LINES[context.params.from ?? "above"];
      const origin: IAutoMovieVector3 = s.world({ out, up, forward: 0 }, a.yaw);
      const travel: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        origin,
        -1,
      );

      // The contact pose: the landing part on the target, the edge leading
      // along the travel, the blade's lean and turn as the arm holds them.
      const chosen: IAutoMovieMotionHumanStrikingHeld.IHandFrame =
        humanSwordLandingFrame(context, {
          tool: s.tool,
          back,
          target: a.target,
          reach: a.reach,
          travel,
          cone: HUMAN_SWORD_CONE,
          posture: a.posture,
        });
      const checked: ReturnType<ReturnType<typeof prepareReachableStrikingRoll>> | undefined =
        context.params.target === undefined ? undefined : prepareReachableStrikingRoll(
          context,
          s.tool,
          back,
          HUMAN_SWORD_FIX,
        )(chosen, a.posture, context.offset);
      if (checked?.success === false) return withContactWarnings(checked, measured);
      // The cut states its edge, so only the blade's lean about its travel
      // through the target is free, inside the cone (`leanReach`). The arm
      // is laid from its entry hold through the cut as one admitted trajectory
      // (`planTracedStrikingBlade`), and the arm planner chooses the lean, the
      // chosen landing's own preferred (the stroke's `family`); where no lean
      // is admitted, the chosen landing's refusal stands, the cut's own.
      const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(travel);
      const asked: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(a.target, a.reach),
      );
      const turned: ReturnType<typeof prepareTurnedHandFrame> =
        prepareTurnedHandFrame(a.target, along);
      const leans: number = prepareLeanReach(
        along,
        asked,
        HUMAN_SWORD_CONE,
      )(AutoMovieEngineQuaternion.rotateVector(chosen.rotation, s.tool.axis));
      // The chamber: the upper arm along the line of attack and the forearm
      // square to it, raised toward where the cut comes from. The follow-through
      // mirrors it from the lunge shoulder onto the travel side so the hand
      // stays within arm's reach past contact instead of overshooting by the
      // advance displacement.
      const chamber: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        s.shoulder,
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.scale(a.line, context.body.measure.upperArm),
          AutoMovieEngineVector3.scale(origin, context.body.measure.forearm),
        ),
      );
      const followOutward: IAutoMovieVector3 =
        out === 0
          ? s.world(
              { out: 0.45 * context.body.measure.forearm, up: 0, forward: 0 },
              a.yaw,
            )
          : { x: 0, y: 0, z: 0 };
      const followThrough: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        a.reach,
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.scale(a.line, context.body.measure.upperArm),
            AutoMovieEngineVector3.scale(travel, context.body.measure.forearm),
          ),
          followOutward,
        ),
      );
      const advanceShift: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        a.reach,
        s.shoulder,
      );
      const miss: ReturnType<typeof prepareStrikingReachMiss> =
        prepareStrikingReachMiss(context, s.tool, back);
      return withContactWarnings(lay(chosen), measured, checked);

      // The cut's path from the chamber through a landing: the blade turned
      // back `SWING` about the cut's own axis at the chamber, and past the
      // target onto the travel side, keeping each endpoint inside what the
      // wrist physically holds (`STRIKING_ROLL_LIMITS.MISS`).
      function aboutOf(
        landed: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
      ): IAutoMovieVector3 {
        return AutoMovieEngineVector3.normalize(
          AutoMovieEngineVector3.cross(
            AutoMovieEngineQuaternion.rotateVector(
              landed.rotation,
              s.tool.axis,
            ),
            travel,
          ),
        );
      }
      function admitEndpoint(
        landed: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
        swing: (degrees: number) => IAutoMovieQuaternion,
        targetPoint: IAutoMovieVector3,
        fallbackPoint: IAutoMovieVector3,
        posture: typeof a.posture,
        sign: -1 | 1,
      ): IAutoMovieQuaternion {
        const holdsPath = (rotation: IAutoMovieQuaternion): boolean => {
          const chord: (u: number) => IAutoMovieVector3 =
            AutoMovieEngineVector3.prepareLerp(fallbackPoint, targetPoint);
          const turn: (u: number) => IAutoMovieQuaternion =
            AutoMovieEngineQuaternion.prepareSlerp(landed.rotation, rotation);
          for (const u of [1, 0.5, 0.75, 0.25])
            if (
              miss({ point: chord(u), rotation: turn(u) }, posture) >
              STRIKING_ROLL_LIMITS.MISS
            )
              return false;
          return true;
        };
        const atAngle = (angle: number): IAutoMovieQuaternion =>
          angle === 0
            ? landed.rotation
            : AutoMovieEngineQuaternion.multiply(
                swing(sign * angle),
                landed.rotation,
              );
        const direct: IAutoMovieQuaternion = atAngle(HUMAN_SWORD_SWING);
        if (holdsPath(direct)) return direct;
        // Prefer staying in `landed.rotation`'s wrist basin when `targetPoint`
        // admits it, bisecting the maximum feasible swing angle.
        if (holdsPath(landed.rotation)) {
          let lo: number = 0;
          let hi: number = HUMAN_SWORD_SWING;
          for (let i: number = 0; i < 7; i++) {
            const mid: number = (lo + hi) / 2;
            if (holdsPath(atAngle(mid))) lo = mid;
            else hi = mid;
          }
          return atAngle(lo);
        }
        // When `landed.rotation` itself cannot be held at `targetPoint`, choose
        // a wrist-feasible roll around the swung blade axis whose entire SLERP
        // chord from `landed.rotation` stays within `STRIKING_ROLL_LIMITS.MISS`.
        const swungAxis: IAutoMovieVector3 =
          AutoMovieEngineQuaternion.rotateVector(direct, s.tool.axis);
        const rolled: IAutoMovieMotionHumanStrikingHeld.IHandFrame =
          prepareStrikingRollHand(
            context,
            s.tool,
            s.tool.length,
            swungAxis,
            HUMAN_SWORD_CONE,
          )(targetPoint, posture);
        if (holdsPath(rolled.rotation)) return rolled.rotation;
        const landedAxis: IAutoMovieVector3 =
          AutoMovieEngineQuaternion.rotateVector(landed.rotation, s.tool.axis);
        const rollAboutBlade: (degrees: number) => IAutoMovieQuaternion =
          AutoMovieEngineQuaternion.prepareAxisAngle(landedAxis);
        for (const swingDeg of [HUMAN_SWORD_SWING, 75, 45, 20, 0]) {
          const swung: IAutoMovieQuaternion = atAngle(swingDeg);
          for (const rollDeg of [15, -15, 30, -30, 45, -45, 60, -60, 90, -90, 120, -120]) {
            const candidate: IAutoMovieQuaternion =
              AutoMovieEngineQuaternion.multiply(
                rollAboutBlade(rollDeg),
                swung,
              );
            if (holdsPath(candidate)) return candidate;
          }
        }
        if (
          miss({ point: targetPoint, rotation: rolled.rotation }, posture) <=
          STRIKING_ROLL_LIMITS.MISS
        )
          return rolled.rotation;
        return landed.rotation;
      }
      function buildPath(
        landed: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
        about: IAutoMovieVector3 = aboutOf(landed),
        admitted?: {
          backRotation: IAutoMovieQuaternion;
          followRotation: IAutoMovieQuaternion;
        },
      ): {
        path: (ratio: number) => IAutoMovieMotionHumanStrikingHeld.IHandFrame;
        backRotation: IAutoMovieQuaternion;
        followRotation: IAutoMovieQuaternion;
      } {
        const swing: (degrees: number) => IAutoMovieQuaternion =
          AutoMovieEngineQuaternion.prepareAxisAngle(about);
        const backRotation: IAutoMovieQuaternion =
          admitted !== undefined
            ? admitted.backRotation
            : admitEndpoint(
                landed,
                swing,
                chamber,
                AutoMovieEngineVector3.subtract(landed.point, advanceShift),
                context.entry.posture,
                -1,
              );
        const followRotation: IAutoMovieQuaternion =
          admitted !== undefined
            ? admitted.followRotation
            : admitEndpoint(
                landed,
                swing,
                followThrough,
                landed.point,
                a.posture,
                1,
              );
        const approach: (ratio: number) => IAutoMovieVector3 =
          AutoMovieEngineVector3.prepareLerp(chamber, landed.point);
        const follow: (ratio: number) => IAutoMovieVector3 =
          AutoMovieEngineVector3.prepareLerp(landed.point, followThrough);
        const approachTurn: (ratio: number) => IAutoMovieQuaternion =
          AutoMovieEngineQuaternion.prepareSlerp(backRotation, landed.rotation);
        const followTurn: (ratio: number) => IAutoMovieQuaternion =
          AutoMovieEngineQuaternion.prepareSlerp(
            landed.rotation,
            followRotation,
          );
        return {
          backRotation,
          followRotation,
          path: (
            ratio: number,
          ): IAutoMovieMotionHumanStrikingHeld.IHandFrame => ({
            rotation:
              ratio <= 1 ? approachTurn(ratio) : followTurn(ratio - 1),
            point: ratio <= 1 ? approach(ratio) : follow(ratio - 1),
          }),
        };
      }

      // The cut laid from a landing: its path, timing and traced plan; the
      // leaned paths keep its timing.
      function lay(
        landed: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
      ): IAutoMovieResult<IAutoMovieMotionHumanActionPlan, IAutoMovieMotionError, null> {
        const about: IAutoMovieVector3 = aboutOf(landed);
        const built: ReturnType<typeof buildPath> = buildPath(landed, about);
        const { path }: ReturnType<typeof buildPath> = built;
        const entered: IAutoMovieMotionHumanStrikingHeld.IHandFrame =
          humanSwordHeld(context, s.tool.side);
        // The arm sets from its entry hold to the chamber over its own
        // travel there, the hand's or the elbow's
        // (`HumanSwordTiming.setting`).
        const armTravel: number = humanSwordTimingSetting(
          context,
          s.tool,
          entered,
          path(0),
          landed,
          a.posture,
        );
        const stop: number = humanSwordStopped(
          context,
          humanSwordWeak(s.tool, path(0)),
          humanSwordWeak(s.tool, landed),
          a.target,
          a.line,
        );
        const feinting: boolean = context.params.feint !== undefined;
        // The landing part passes the target at the speed: its velocity per
        // unit of progress at contact, the hand's chord plus the turn's
        // `SWING` (radians) about `about` of the arm from the grip to the
        // landing part, is the length the unit is timed on. A feint shows
        // only its `stop` share of the cut and withdraws without follow-through.
        const arm: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          landed.rotation,
          AutoMovieEngineVector3.subtract(
            s.tool.tip,
            AutoMovieEngineVector3.scale(s.tool.axis, back),
          ),
        );
        const strokeLength: number = AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.subtract(landed.point, chamber),
            AutoMovieEngineVector3.scale(
              AutoMovieEngineVector3.cross(about, arm),
              (HUMAN_SWORD_SWING * Math.PI) / 180,
            ),
          ),
        );
        const timed: ReturnType<typeof humanSwordTimingTimed> = humanSwordTimingTimed(
          context,
          feinting ? strokeLength * stop : strokeLength,
          s.skill(speed),
          feinting ? 0 : 1,
          0,
          armTravel,
          isTakenSwordAttack(context.params)
            ? 0
            : humanSwordTimingTravel(s.tool, path(feinting ? stop : 2), entered),
        );
        if (!timed.success) return timed;
        const clock: IAutoMovieMotionClock = timed.value;

        // The landing follows a target that moves after the start.
        const followed: ReturnType<typeof HumanSwordFollow> = HumanSwordFollow(
          context,
          a.target,
          clock.time("stroke"),
        );
        if (!followed.success) return withContactWarnings(followed, timed);
        const follow: IHumanSwordFollowFollower = followed.value;
        const planned: ReturnType<typeof planTracedStrikingBlade> = planTracedStrikingBlade(
          context,
          {
            tool: s.tool,
            clock,
            path,
            // The blade leaned about the travel through the target, either
            // way as far as the cone admits, resolved to the lean that moves
            // the hand, as far from the target as the tool holds it, the
            // model's millimetre (`HUMAN_ARM_TRAJECTORY_TOLERANCE`).
            ...(leans > 0
              ? {
                  family: {
                    key: `swordCut:${s.tool.side}`,
                    axes: [
                      {
                        from: 0,
                        to: leans,
                        resolution:
                          (HUMAN_ARM_TRAJECTORY_TOLERANCE /
                            1000 /
                            (s.tool.length - back)) *
                          (180 / Math.PI),
                        unit: "deg",
                        symmetric: true as const,
                      },
                    ],
                    path: (values: readonly number[]) =>
                      buildPath(turned(landed, values[0]!), undefined, built).path,
                  },
                }
              : {}),
            back,
            follow: follow.at,
            support: s.support,
            advance: a.advance,
            travel: a.travel,
            line: a.line,
            stay: isTakenSwordAttack(context.params),
            stop,
          },
          armTravel,
        );
        return withContactWarnings(planned, timed, followed);
      }
    }),
  };
}

/**
 * How far a blade may lean either way about a cut's travel and keep its axis
 * within a cone of the asked direction, degrees: the nearer end of the leans
 * that keep it, 180 where every lean keeps it, 0 where the blade's own lean is
 * outside. Turned by 貫 about the unit travel `k` (Rodrigues), the blade's axis
 * `d` meets the asked direction `a` at a cosine `P cos 貫 + Q sin 貫 + C`, with
 * `P = a쨌d ??(k쨌d)(a쨌k)`, `Q = a쨌(k 횞 d)` and `C = (k쨌d)(a쨌k)`. So the leans
 * within the cone are one interval about the phase `? = atan2(Q, P)`, half
 * `acos((cos cone ??C) / ??P짼 + Q짼))` wide.
 * Parameter axis: The blade's unit axis at the landing, world.
 * Parameter travel: The cut's unit travel, world.
 * Parameter asked: The unit direction the cone is about, world.
 * Parameter cone: The cone's half angle, degrees.
 * Returns: Degrees, in [0, 180].
 */
function prepareLeanReach(
  travel: IAutoMovieVector3,
  asked: IAutoMovieVector3,
  cone: number,
): (axis: IAutoMovieVector3) => number {
  const ak: number = AutoMovieEngineVector3.dot(asked, travel);
  const bound: number = Math.cos((cone * Math.PI) / 180);
  return (axis: IAutoMovieVector3): number => {
    const kd: number = AutoMovieEngineVector3.dot(travel, axis);
    const p: number = AutoMovieEngineVector3.dot(asked, axis) - kd * ak;
    const q: number = AutoMovieEngineVector3.dot(
      asked,
      AutoMovieEngineVector3.cross(travel, axis),
    );
    const c: number = kd * ak;
    const amplitude: number = Math.hypot(p, q);
    // A blade along its travel turns into itself: every lean or none.
    if (amplitude === 0) return c >= bound ? 180 : 0;
    const ratio: number = (bound - c) / amplitude;
    if (ratio <= -1) return 180;
    if (ratio >= 1) return 0;
    const half: number = Math.acos(ratio);
    const phase: number = Math.atan2(q, p);
    const reach: number =
      (Math.min(phase + half, half - phase) * 180) / Math.PI;
    return Math.min(180, Math.max(0, reach));
  };
}
