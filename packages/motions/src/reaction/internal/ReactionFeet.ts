import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanEvaluation,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_BONES_FEET } from "../../internal/body-kinematics/HUMAN_BONES_FEET";
import { HUMAN_BONES_THIGHS } from "../../internal/body-kinematics/HUMAN_BONES_THIGHS";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import {
  prepareAssembleHumanPosture,
} from "../../posture/internal/prepareAssembleHumanPosture";
import { prepareHumanFootSockets } from "../../posture/internal/prepareHumanFootSockets";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";

/*
 * The feet of a body going down, held where they stood. A fall that pitches or
 * turns the whole body about its root also turns the feet with it, so a heel or
 * a toe the floor holds swings across it; the feet stay flat and planted at
 * their entry places and attitudes, by leg goals, until the part that lands
 * first bears, and the legs then return to the fall's own shape over `FADE`. A
 * body lifted off its feet (a wire's hoist) may raise each held heel about the
 * ball once the leg has straightened (`hold`'s heels), so the foot stays on the
 * floor instead of the leg falling short of it.
 */
export namespace ReactionFeet {
  /*
   * How long the legs take to leave their planted goals for the fall's shape,
   * seconds: authored.
   */
  export const FADE: number = 0.2;

  /*
   * A plan whose feet stay planted until a second: its posture with both legs'
   * goals at the entry feet; after it, over `FADE`, each goal travels to where
   * the plan's own legs put the foot, so the legs return to the fall's shape
   * without a jump. Written over the composed posture, so the fall's own leg
   * joints stay one movement.
   * Parameter plan: The fall's authored root and joint track, with no limb or digit
   * goals before the planted feet are added.
   * Parameter entry: The entry state, its feet.
   * Parameter body: The body, for the released feet's displayed frames.
   * Parameter end: The second since the action's start the feet stay planted to.
   * Parameter knee: How high above the ankle the knee's hint lies, metres; it leans
   * ahead along the heading by four tenths of that.
   * Parameter heels: Whether a held foot whose hip rises past its leg's reach
   * raises its heel about the ball (`heeled`), as a body lifted off its feet
   * does, instead of leaving the leg short of its foot; false when absent.
   * Returns: The plan with its feet held.
   */
  export function hold(
    plan: IAutoMovieMotionHumanActionPlan,
    entry: IAutoMovieMotionHumanEntryState,
    body: IAutoMovieMotionHumanBody,
    end: number,
    knee: number,
    heels: boolean = false,
  ): IAutoMovieMotionHumanActionPlan {
    // Each held foot's ball on the floor and its leg's full length, read
    // once from the entry, with the plan, for a heel rise.
    function raise(): Record<AutoMovieHumanSide, IRaise> {
      const bones: IAutoMovieResolvedBones = preparePoseBones(body)(entry.pose);
      function of(side: AutoMovieHumanSide): IRaise {
        return {
          ball: prepareHumanFootSockets(body, side)(bones).find(
            (s: IAutoMovieMotionHumanFoot.ISocket): boolean =>
              s.socket === "ball",
          )!.point,
          length:
            AutoMovieEngineVector3.distance(
              body.rest[LEGS[side].upper]!,
              body.rest[LEGS[side].lower]!,
            ) +
            AutoMovieEngineVector3.distance(
              body.rest[LEGS[side].lower]!,
              body.rest[LEGS[side].foot]!,
            ),
        };
      }
      return { left: of("left"), right: of("right") };
    }
    const raising: Record<AutoMovieHumanSide, IRaise> | undefined = heels
      ? raise()
      : undefined;
    const yaw: number = (entry.posture.yaw * Math.PI) / 180;
    const ahead: IAutoMovieVector3 = {
      x: 0.4 * knee * Math.sin(yaw),
      y: knee,
      z: 0.4 * knee * Math.cos(yaw),
    };
    // The feet's world rotations at rest, so a displayed foot's rotation can
    // be stated from its rest as a goal states it.
    const readFeet: IHumanPoseBones = preparePoseBones(body, HUMAN_BONES_FEET);
    const assemble: ReturnType<typeof prepareAssembleHumanPosture> =
      prepareAssembleHumanPosture(body);
    const share: (u: number) => number =
      AutoMovieEngineMotionSampling.prepareMinimumJerk().share;
    const rest: IAutoMovieResolvedBones = readFeet(
      assemble({
        root: { x: 0, y: 0, z: 0 },
        yaw: 0,
        pitch: 0,
        roll: 0,
        joints: {},
        limbs: {},
      }).pose,
    );
    // Each foot's pivot of the heel rise, with the entry foot, its ball and its
    // leg's length bound once.
    const heel: Record<AutoMovieHumanSide, ReturnType<typeof prepareHeeled>> | undefined =
      raising === undefined
        ? undefined
        : {
            left: prepareHeeled(
              entry.feet.left,
              raising.left.ball,
              raising.left.length,
            ),
            right: prepareHeeled(
              entry.feet.right,
              raising.right.ball,
              raising.right.length,
            ),
          };
    const lift: HeelReader | undefined =
      heel === undefined ? undefined : prepareHeelRise(heel);
    const released: FeetRaised | undefined =
      lift === undefined ? undefined : lift(plan.posture(end));
    // The feet's rest rotations' inverses, bound once.
    const inverses: Record<AutoMovieHumanSide, IAutoMovieQuaternion> = {
      left: AutoMovieEngineQuaternion.inverse(
        rest[LEGS.left.foot]!.worldRotation,
      ),
      right: AutoMovieEngineQuaternion.inverse(
        rest[LEGS.right.foot]!.worldRotation,
      ),
    };

    function prepareHeelRise(
      pivots: Record<AutoMovieHumanSide, ReturnType<typeof prepareHeeled>>,
    ): HeelReader {
      const readHips: IHumanPoseBones = preparePoseBones(
        body,
        HUMAN_BONES_THIGHS,
      );
      return (posture: IAutoMovieMotionHumanPosture): FeetRaised => {
        const hips: IAutoMovieResolvedBones = readHips(assemble(posture).pose);
        return {
          left: pivots.left(hips[LEGS.left.upper]!.worldPosition),
          right: pivots.right(hips[LEGS.right.upper]!.worldPosition),
        };
      };
    }

    function prepareRead(
      read: IAutoMovieMotionHumanActionPlan.Read,
    ): IAutoMovieMotionHumanActionPlan.Read {
      return (
        t: number,
        projection?: IAutoMovieMotionHumanPosture.Projection,
        evaluation?: IAutoMovieMotionHumanEvaluation,
      ): IAutoMovieMotionHumanPosture => {
        const posture: IAutoMovieMotionHumanPosture = read(
          t,
          projection,
          evaluation,
        );
        if (t >= end + FADE) return posture;
        const weight: number =
          t <= end ? 0 : share((t - end) / FADE);
        // The released foot follows the clamped authored shape through the
        // fade. Its bones are direct FK of that shape.
        const shown: IAutoMovieResolvedBones | undefined =
          weight > 0 ? readFeet(assemble(posture).pose) : undefined;
        const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
          ...posture.limbs,
        };
        const joints: IAutoMovieMotionHumanPosture["joints"] = {
          ...posture.joints,
        };
        const raised: FeetRaised | undefined =
          t >= end ? released : lift?.(posture);
        for (const side of ["left", "right"] as const) {
          const leg: ILeg = LEGS[side];
          const entered: IAutoMovieMotionHumanEntryState.IFoot =
            entry.feet[side];
          const lifted: IHeeled | undefined = raised?.[side];
          const foot: IAutoMovieMotionHumanEntryState.IFoot =
            lifted === undefined
              ? entered
              : { ...entered, ankle: lifted.ankle, rotation: lifted.rotation };
          if (lifted !== undefined)
            joints[leg.toes] = [
              lifted.toes * (1 - weight) +
                (posture.joints[leg.toes]?.[0] ?? 0) * weight,
              0,
              0,
            ];
          const point: IAutoMovieVector3 =
            shown === undefined
              ? foot.ankle
              : AutoMovieEngineVector3.prepareLerp(
                  foot.ankle,
                  shown[leg.foot]!.worldPosition,
                )(weight);
          const rotation: IAutoMovieQuaternion =
            shown === undefined
              ? foot.rotation
              : AutoMovieEngineQuaternion.prepareSlerp(
                  foot.rotation,
                  AutoMovieEngineQuaternion.multiply(
                    shown[leg.foot]!.worldRotation,
                    inverses[side],
                  ),
                )(weight);
          limbs[leg.limb] = {
            point,
            rotation,
            bend: AutoMovieEngineVector3.add(point, ahead),
            planted: weight === 0,
          } satisfies IAutoMovieHumanLimbGoal;
        }
        return { ...posture, joints, limbs };
      };
    }
    return preparePlan(plan, prepareRead);
  }

  /*
   * A plan whose feet arrive on the floor and stand there: from `start` to the
   * end both legs' goals hold the feet at their floor placements; over `FADE`
   * before it, each goal travels from where the plan's own legs put the foot,
   * so the legs leave the flight's shape without a jump. The arrival is the
   * reverse of `hold`'s release, and the root must already be at rest over
   * the placements from `start`.
   * Parameter plan: The authored root and joint track, with no leg goals.
   * Parameter body: The body, for the arriving feet's displayed frames.
   * Parameter feet: Each foot's ankle on the floor and its world rotation from
   * rest.
   * Parameter start: The second since the action's start the feet stand from.
   * Parameter knee: How high above the ankle the knee's hint lies, metres; it
   * leans ahead along `yaw` by four tenths of that.
   * Parameter yaw: The standing heading, degrees.
   * Returns: The plan with its feet landed.
   */
  export function land(
    plan: IAutoMovieMotionHumanActionPlan,
    body: IAutoMovieMotionHumanBody,
    feet: Readonly<
      Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>
    >,
    start: number,
    knee: number,
    yaw: number,
  ): IAutoMovieMotionHumanActionPlan {
    const heading: number = (yaw * Math.PI) / 180;
    const ahead: IAutoMovieVector3 = {
      x: 0.4 * knee * Math.sin(heading),
      y: knee,
      z: 0.4 * knee * Math.cos(heading),
    };
    const readFeet: IHumanPoseBones = preparePoseBones(body, HUMAN_BONES_FEET);
    const assemble: ReturnType<typeof prepareAssembleHumanPosture> =
      prepareAssembleHumanPosture(body);
    const share: (u: number) => number =
      AutoMovieEngineMotionSampling.prepareMinimumJerk().share;
    const rest: IAutoMovieResolvedBones = readFeet(
      assemble({
        root: { x: 0, y: 0, z: 0 },
        yaw: 0,
        pitch: 0,
        roll: 0,
        joints: {},
        limbs: {},
      }).pose,
    );
    const fading: number = start - FADE;
    // The feet's rest rotations' inverses, bound once.
    const inverses: Record<AutoMovieHumanSide, IAutoMovieQuaternion> = {
      left: AutoMovieEngineQuaternion.inverse(
        rest[LEGS.left.foot]!.worldRotation,
      ),
      right: AutoMovieEngineQuaternion.inverse(
        rest[LEGS.right.foot]!.worldRotation,
      ),
    };
    function prepareRead(
      read: IAutoMovieMotionHumanActionPlan.Read,
    ): IAutoMovieMotionHumanActionPlan.Read {
      return (
        t: number,
        projection?: IAutoMovieMotionHumanPosture.Projection,
        evaluation?: IAutoMovieMotionHumanEvaluation,
      ): IAutoMovieMotionHumanPosture => {
        const posture: IAutoMovieMotionHumanPosture = read(
          t,
          projection,
          evaluation,
        );
        if (t <= fading) return posture;
        const weight: number =
          t >= start ? 1 : share((t - fading) / FADE);
        const shown: IAutoMovieResolvedBones | undefined =
          weight < 1 ? readFeet(assemble(posture).pose) : undefined;
        const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
          ...posture.limbs,
        };
        for (const side of ["left", "right"] as const) {
          const leg: ILeg = LEGS[side];
          const foot: IAutoMovieMotionHumanFoot.IPlacement = feet[side];
          const point: IAutoMovieVector3 =
            shown === undefined
              ? foot.ankle
              : AutoMovieEngineVector3.prepareLerp(
                  shown[leg.foot]!.worldPosition,
                  foot.ankle,
                )(weight);
          const rotation: IAutoMovieQuaternion =
            shown === undefined
              ? foot.rotation
              : AutoMovieEngineQuaternion.prepareSlerp(
                  AutoMovieEngineQuaternion.multiply(
                    shown[leg.foot]!.worldRotation,
                    inverses[side],
                  ),
                  foot.rotation,
                )(weight);
          limbs[leg.limb] = {
            point,
            rotation,
            bend: AutoMovieEngineVector3.add(point, ahead),
            planted: weight === 1,
          } satisfies IAutoMovieHumanLimbGoal;
        }
        return { ...posture, limbs };
      };
    }
    return preparePlan(plan, prepareRead);
  }

  /*
   * The feet's plant windows to a share of the action.
   * Parameter end: The share the feet stay planted to.
   * Returns: Both feet's plant windows.
   */
  export function plants(end: number): IAutoMovieMotionHumanContactWindow[] {
    return FEET.map(
      (
        part: IAutoMovieMotionHumanContactWindow["part"],
      ): IAutoMovieMotionHumanContactWindow => ({
        part,
        kind: "plant",
        start: 0,
        end,
        support: { kind: "ground" },
      }),
    );
  }

  /*
   * Keep a foot writer around both the provisional and the placed plan.
   */
  function preparePlan(
    plan: IAutoMovieMotionHumanActionPlan,
    wrap: (
      read: IAutoMovieMotionHumanActionPlan.Read,
    ) => IAutoMovieMotionHumanActionPlan.Read,
  ): IAutoMovieMotionHumanActionPlan {
    const { prepare, preparePosture, ...source } = plan;
    return {
      ...source,
      posture: wrap(plan.posture),
      ...(preparePosture === undefined
        ? {}
        : {
            preparePosture: (
              channels: readonly AutoMovieMotionHumanChannel[],
            ): IAutoMovieMotionHumanActionPlan.Read =>
              wrap(preparePosture.call(plan, channels)),
          }),
      ...(prepare === undefined
        ? {}
        : { prepare: (): IAutoMovieMotionHumanActionPlan => preparePlan(prepare.call(plan), wrap) }),
    };
  }

  /*
   * The two feet's contact parts.
   */
  const FEET: readonly IAutoMovieMotionHumanContactWindow["part"][] = [
    "leftFoot",
    "rightFoot",
  ];

  /*
   * A planted foot whose hip has risen past the leg's full length from its
   * entry ankle, its heel raised about the ball by the least angle that brings
   * the ankle back within the leg's reach, the toes lifting from the foot by
   * the same angle so they stay flat, as a heel rises before the foot leaves
   * the floor. Closed form: the ankle turns on a circle about the ball's
   * lateral axis, and the circle meets the sphere of the leg's length about the
   * hip where `A cos θ + B sin θ = c`. Unchanged when the leg reaches it flat;
   * the angle of greatest reach where none reaches.
   * Parameter foot: The entry foot: its ankle and rotation.
   * Parameter ball: The ball's contact point on the floor, world metres.
   * Parameter length: The thigh's and the shank's length together, metres.
   * Returns: The placement and the toes' flexion, degrees, for the hip joint
   * now, world metres.
   */
  function prepareHeeled(
    foot: IAutoMovieMotionHumanEntryState.IFoot,
    ball: IAutoMovieVector3,
    length: number,
  ): (hip: IAutoMovieVector3) => IHeeled {
    const k: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineQuaternion.rotateVector(foot.rotation, {
        x: 1,
        y: 0,
        z: 0,
      }),
    );
    const about: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle> =
      AutoMovieEngineQuaternion.prepareAxisAngle(k);
    const r: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      foot.ankle,
      ball,
    );
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      k,
      AutoMovieEngineVector3.dot(r, k),
    );
    const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(r, along);
    const turned: IAutoMovieVector3 = AutoMovieEngineVector3.cross(k, across);
    const reach: number = AutoMovieEngineVector3.dot(r, r);
    const squared: number = length * length;
    function ankle(theta: number): IAutoMovieVector3 {
      return AutoMovieEngineVector3.add(
        ball,
        AutoMovieEngineVector3.add(
          along,
          AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.scale(across, Math.cos(theta)),
            AutoMovieEngineVector3.scale(turned, Math.sin(theta)),
          ),
        ),
      );
    }
    return (hip: IAutoMovieVector3): IHeeled => {
      if (AutoMovieEngineVector3.distance(hip, foot.ankle) <= length)
        return { ankle: foot.ankle, rotation: foot.rotation, toes: 0 };
      const d: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(hip, ball);
      const A: number = AutoMovieEngineVector3.dot(d, across);
      const B: number = AutoMovieEngineVector3.dot(d, turned);
      const c: number =
        (AutoMovieEngineVector3.dot(d, d) + reach - squared) / 2 -
        AutoMovieEngineVector3.dot(d, along);
      const rho: number = Math.hypot(A, B);
      const phi: number = Math.atan2(B, A);
      const spread: number = Math.acos(Math.max(-1, Math.min(1, c / rho)));
      // Of the two crossings, the smaller turn that raises the ankle.
      const candidates: number[] = [phi - spread, phi + spread]
        .map((theta: number): number =>
          Math.atan2(Math.sin(theta), Math.cos(theta)),
        )
        .filter((theta: number): boolean => ankle(theta).y > foot.ankle.y);
      const theta: number =
        candidates.length === 0
          ? 0
          : candidates.reduce((a: number, b: number): number =>
              Math.abs(b) < Math.abs(a) ? b : a,
            );
      return {
        ankle: ankle(theta),
        rotation: AutoMovieEngineQuaternion.multiply(
          about((theta * 180) / Math.PI),
          foot.rotation,
        ),
        toes: (Math.abs(theta) * 180) / Math.PI,
      };
    };
  }

  /*
   * A leg's upper, lower and foot bone indices, toes joint and limb.
   */
  interface ILeg {
    upper: number;
    lower: number;
    foot: number;
    toes: "leftToes" | "rightToes";
    limb: "leftLeg" | "rightLeg";
  }

  /*
   * Each side's leg.
   */
  const LEGS: Record<AutoMovieHumanSide, ILeg> = {
    left: {
      upper: AutoMovieEngineBoneIndex.leftUpperLeg,
      lower: AutoMovieEngineBoneIndex.leftLowerLeg,
      foot: AutoMovieEngineBoneIndex.leftFoot,
      toes: "leftToes",
      limb: "leftLeg",
    },
    right: {
      upper: AutoMovieEngineBoneIndex.rightUpperLeg,
      lower: AutoMovieEngineBoneIndex.rightLowerLeg,
      foot: AutoMovieEngineBoneIndex.rightFoot,
      toes: "rightToes",
      limb: "rightLeg",
    },
  };

  /*
   * What a held foot's heel rise reads from the entry: its ball on the floor,
   * world metres, and its leg's full length, metres.
   */
  interface IRaise {
    /*
     * The ball's contact point, world metres.
     */
    ball: IAutoMovieVector3;
    /*
     * The thigh's and the shank's length together, metres.
     */
    length: number;
  }

  /*
   * A planted foot's placement under a heel rise and its toes' flexion,
   * degrees.
   */
  interface IHeeled {
    /*
     * The ankle, world metres.
     */
    ankle: IAutoMovieVector3;
    /*
     * The foot's world rotation.
     */
    rotation: IAutoMovieQuaternion;
    /*
     * The toes' flexion from the foot, degrees, positive lifting them.
     */
    toes: number;
  }

  /*
   * Both heels' placements and toe bends at an authored posture.
   */
  type FeetRaised = Readonly<Record<AutoMovieHumanSide, IHeeled>>;

  /*
   * A direct read of both heel placements from the authored hip positions.
   */
  type HeelReader = (posture: IAutoMovieMotionHumanPosture) => FeetRaised;
}
