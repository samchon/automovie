import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanContactWindowSocketSelection,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanElbowPole } from "../../compose/internal/prepareHumanElbowPole";
import { contactWindowSocket } from "../../law/internal/contactWindowSocket";
import { HumanHandShape } from "../../posture/internal/HumanHandShape";
import { prepareBlendHumanJointBetween } from "../../posture/internal/prepareBlendHumanJointBetween";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { GymnasticsPalmRise } from "./GymnasticsPalmRise";
import { prepareGymnasticsPalmRise } from "./prepareGymnasticsPalmRise";
import { layGymnasticsWheelFoot } from "./layGymnasticsWheelFoot";
import { prepareSolveGymnasticsLaidArm } from "./prepareSolveGymnasticsLaidArm";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareHumanHandGoal } from "../../posture/internal/prepareHumanHandGoal";
import { humanFootPitch } from "../../posture/internal/humanFootPitch";

/*
 * The writer of a wheel's bearing limbs.
 * Parameter body: The body.
 * Parameter contacts: The wheel's bearing windows, shares of the duration.
 * Parameter duration: The action's seconds.
 * Parameter carried: The wheel's rigid posture at an action second.
 * Parameter fingers: The laid fingers' directions on the floor, by the hands' order
 * of contact.
 * Returns: A writer of the laid limbs into a carried posture at a second.
 */
export function GymnasticsWheelPlants(
  body: IAutoMovieMotionHumanBody,
  contacts: readonly IAutoMovieMotionHumanContactWindow[],
  duration: number,
  carried: (t: number) => IAutoMovieMotionHumanPosture,
  fingers: GymnasticsWheelPlants.IFingers,
): (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
) => IAutoMovieMotionHumanPosture {
  const resolve = prepareResolveHumanPosture(body);
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const firstHand: number = contacts.findIndex(
    (c: IAutoMovieMotionHumanContactWindow): boolean =>
      c.part === "leftHand" || c.part === "rightHand",
  );
  const bearing = contacts.flatMap(
    (c: IAutoMovieMotionHumanContactWindow, index: number) => {
      if (
        c.part !== "leftFoot" &&
        c.part !== "rightFoot" &&
        c.part !== "leftHand" &&
        c.part !== "rightHand"
      )
        return [];
      const bone: AutoMovieHumanoidBone = c.part;
      return [{ contact: c, index, bone, from: c.start * duration }];
    },
  );
  const openingBones = new Map<number, Set<AutoMovieHumanoidBone>>();
  for (const { from, bone } of bearing) {
    let requested: Set<AutoMovieHumanoidBone> | undefined =
      openingBones.get(from);
    if (requested === undefined) {
      requested = new Set<AutoMovieHumanoidBone>();
      openingBones.set(from, requested);
    }
    requested.add(bone);
  }
  const openings = new Map<
    number,
    { yaw: number; bones: IAutoMovieResolvedBones }
  >();
  for (const [from, requested] of openingBones) {
    const entered: IAutoMovieMotionHumanPosture = carried(from);
    openings.set(from, {
      yaw: entered.yaw,
      bones: preparePoseBones(body, [...requested])(
        resolve({ ...entered, limbs: {} }).pose,
      ),
    });
  }
  const laid: ILaid[] = bearing.map(
    ({ contact: c, index, bone, from }): ILaid => {
      const side: AutoMovieHumanSide = c.part.startsWith("left")
        ? "left"
        : "right";
      const hand: boolean = c.part.endsWith("Hand");
      const opening = openings.get(from)!;
      const down: IAutoMovieResolvedBone =
        opening.bones[AutoMovieEngineBoneIndex[bone]]!;
      const along: IAutoMovieVector3 =
        index === firstHand ? fingers.first : fingers.second;
      const socket:
        | IAutoMovieMotionHumanContactWindowSocketSelection
        | undefined = contactWindowSocket(c.socket);
      const edge: IAutoMovieVector3 | undefined =
        socket?.type === "point" ? socket.point : undefined;
      const window: Omit<ILaid, "goal"> = {
        bone,
        side,
        hand,
        from,
        to: c.end * duration,
        opens: c.start <= 0,
        closes: c.end >= 1,
        fingers: along,
        ...(edge === undefined ? {} : { edge }),
      };
      if (hand) {
        const target: ReturnType<typeof prepareHumanHandGoal> =
          prepareHumanHandGoal(body, side, {
            surface: "palm",
            shape: "flat",
          });
        const point: IAutoMovieVector3 = {
          x: down.worldPosition.x,
          y: 0,
          z: down.worldPosition.z,
        };
        return {
          ...window,
          goal: (
            posture: IAutoMovieMotionHumanPosture,
          ): IAutoMovieHumanLimbGoal =>
            target(posture, { point, normal: { x: 0, y: 1, z: 0 } }, along),
        };
      }
      // The foot bears on its ball and rolls onto its edge
      // (`layGymnasticsWheelFoot`).
      return {
        ...window,
        goal: layGymnasticsWheelFoot(body, side, down, opening.yaw, edge),
      };
    },
  );
  const flat: Record<
    AutoMovieHumanSide,
    IAutoMovieMotionHumanPosture["joints"]
  > = {
    left: HumanHandShape("left", "flat"),
    right: HumanHandShape("right", "flat"),
  };
  const lead: number = Math.max(1e-9, GymnasticsWheelPlants.LEAD * duration);

  // A window's weight: 1 while it bears, eased in over the lead before it
  // and out over the lead after, 0 elsewhere.
  function prepareWeight(l: ILaid): (t: number) => number {
    const before: number = l.opens ? -Infinity : l.from - lead;
    const after: number = l.closes ? Infinity : l.to + lead;
    return (t: number): number => {
      if (t <= before || t >= after) return 0;
      if (t < l.from) return share((t - before) / lead);
      if (t > l.to) return 1 - share((t - l.to) / lead);
      return 1;
    };
  }
  // Each window's laid limb is solved once per key over its write interval.
  const step: number = lead / GymnasticsWheelPlants.KEYS;
  const changedBones: boolean[] = [];
  function start(l: ILaid): number {
    return l.opens ? l.from : Math.max(0, l.from - lead);
  }
  function last(l: ILaid): number {
    return l.closes ? l.to : Math.min(duration, l.to + lead);
  }
  function prepareLimb(l: ILaid): (t: number) => IKeyed {
    const key: AutoMovieHumanLimb = l.hand ? `${l.side}Arm` : `${l.side}Leg`;
    const middle: AutoMovieHumanoidBone = l.hand
      ? `${l.side}LowerArm`
      : `${l.side}LowerLeg`;
    const upper: AutoMovieHumanoidBone = `${l.side}UpperArm`;
    const knuckle: AutoMovieHumanoidBone = `${l.side}MiddleProximal`;
    const middleIndex: number = AutoMovieEngineBoneIndex[middle];
    const upperIndex: number = AutoMovieEngineBoneIndex[upper];
    const knuckleIndex: number = AutoMovieEngineBoneIndex[knuckle];
    const boneIndex: number = AutoMovieEngineBoneIndex[l.bone];
    const rise = l.hand
      ? prepareGymnasticsPalmRise(l.side, l.fingers)
      : undefined;
    const pole = l.hand ? prepareHumanElbowPole(body, l.side) : undefined;
    const solve = l.hand ? prepareSolveGymnasticsLaidArm(body, key) : undefined;
    const digits = flat[l.side];
    const read = preparePoseBones(body, [
      l.bone,
      middle,
      ...(l.hand ? [upper, knuckle] : []),
    ]);
    return (t: number): IKeyed => {
      const posture: IAutoMovieMotionHumanPosture = carried(t);
      // The elbow or the knee kept where the carried shape holds it, so the
      // laid limb takes the same branch as the carried one. A straight
      // arm's elbow lies on the line from the shoulder to the hand and
      // names no side, so its pole is pushed out along the olecranon: the
      // way the elbow goes as the arm bends, opposite to where an elbow
      // flexion carries the hand.
      const free: IAutoMovieMotionHumanPosture = { ...posture, limbs: {} };
      const shown: IAutoMoviePose = resolve(free).pose;
      const carriedBones: IAutoMovieResolvedBones = read(shown);
      const carriedEnd: IAutoMovieResolvedBone = carriedBones[boneIndex]!;
      const elbow: IAutoMovieVector3 = carriedBones[middleIndex]!.worldPosition;
      const bend: IAutoMovieVector3 =
        pole?.(free, carriedEnd.worldPosition, elbow) ?? elbow;
      // A palm whose wrist cannot extend so far rises about its knuckles;
      // the laid fingers are straight, extended at the knuckles by the rise.
      const risen: GymnasticsPalmRise.IRise =
        rise !== undefined
          ? rise(
              { ...l.goal(posture), bend },
              carriedBones[upperIndex]!.worldPosition,
              GymnasticsPalmRise.knuckle(
                carriedEnd,
                carriedBones[knuckleIndex]!,
              ),
            )
          : { goal: { ...l.goal(posture), bend }, joints: {} };
      // A laid foot stays the leg's goal, held by the planted leg's own fit
      // (its contact re-aim and heel rocker). A heel raised about the ball
      // pitches the toes down with the foot; they extend at their joint by
      // as much, so they stay on the floor (`humanFootHeelOff`).
      if (!l.hand)
        return {
          end: carriedEnd,
          goal: risen.goal,
          toes:
            risen.goal.rotation === undefined
              ? 0
              : Math.max(0, -humanFootPitch(risen.goal.rotation)),
          joints: [],
        };
      const joints: IKeyed["joints"] = solve!(posture, shown, risen.goal, {
        ...digits,
        ...risen.joints,
      });
      joints.forEach((angles, index): void => {
        if (angles !== undefined) changedBones[index] = true;
      });
      return { end: carriedEnd, toes: 0, joints };
    };
  }
  const keyed = laid.map((window) => ({
    window,
    prepare: GymnasticsWheelPlants.prepareWindow(
      start(window),
      last(window),
      step,
      prepareLimb(window),
    ),
  }));
  const armJoints = body.skeleton.bones.flatMap(({ bone }) => {
    const index: number = AutoMovieEngineBoneIndex[bone];
    return changedBones[index] === true
      ? [{ bone, index, blend: prepareBlendHumanJointBetween(body, bone) }]
      : [];
  });
  const windows: readonly IPrepared[] = keyed.map(({ window, prepare }) => ({
    ...window,
    index: AutoMovieEngineBoneIndex[window.bone],
    eased: prepareWeight(window),
    at: prepare((a, b): IPair => ({
      foot: window.hand ? undefined : prepareFootPair(a, b, window.edge),
      arms: window.hand
        ? armJoints.flatMap(({ bone, index, blend }): IArmReader[] => {
            const from: Angles | undefined = a.joints[index];
            const to: Angles | undefined = b.joints[index];
            if (from === undefined && to === undefined) return [];
            const fixed =
              from !== undefined && to !== undefined
                ? blend(from, to)
                : undefined;
            return [
              {
                bone,
                read: (carried, u, weight): Angles => {
                  const target: Angles =
                    fixed === undefined
                      ? blend(from ?? carried, to ?? carried)(u)
                      : fixed(u);
                  return weight >= 1 ? target : blend(carried, target)(weight);
                },
              },
            ];
          })
        : [],
    })),
  }));
  return (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieMotionHumanPosture => {
    // Each limb follows its heaviest window: two windows of one limb meet
    // only where one eases out as the other eases in.
    const heaviest: (IWeighted | undefined)[] = [];
    for (const l of windows) {
      const w: number = l.eased(t);
      if (w <= 0) continue;
      const kept: IWeighted | undefined = heaviest[l.index];
      if (kept === undefined || w > kept.weight)
        heaviest[l.index] = { laid: l, weight: w };
    }
    let limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
    };
    for (const heavy of heaviest) {
      if (heavy === undefined) continue;
      const { laid: l, weight: w }: IWeighted = heavy;
      // The two keys around the second and the ratio between them.
      const [{ arms, foot }, u] = l.at(t);
      if (foot !== undefined) {
        const { goal, toes } = foot(u, w);
        limbs[l.side === "left" ? "leftLeg" : "rightLeg"] = goal;
        if (toes > 0) {
          if (l.side === "left") joints.leftToes = [toes, 0, 0];
          else joints.rightToes = [toes, 0, 0];
        }
        continue;
      }
      // A laid arm is written as joints: the keyed solve's, each joint on
      // its rotation between the two keys, and at the ends from the
      // carried angle toward it, so no later fit of a goal chooses another
      // turn of the arm.
      for (const { bone, read } of arms)
        joints[bone] = read(posture.joints[bone] ?? ZERO_ANGLES, u, w);
      if (l.side === "left") {
        const { leftArm: _leftArm, ...kept } = limbs;
        limbs = kept;
      } else {
        const { rightArm: _rightArm, ...kept } = limbs;
        limbs = kept;
      }
    }
    return { ...posture, joints, limbs };
  };
}

/*
 * Prepare a foot's laid and carried geometry between two solved keys. A foot
 * bearing on an edge turns about that edge; otherwise its ankle interpolates.
 */
function prepareFootPair(
  a: IKeyed,
  b: IKeyed,
  edge: IAutoMovieVector3 | undefined,
): FootReader {
  const from: IAutoMovieHumanLimbGoal = a.goal!;
  const to: IAutoMovieHumanLimbGoal = b.goal!;
  const ra: IAutoMovieHumanLimbGoal["rotation"] = from.rotation;
  const rb: IAutoMovieHumanLimbGoal["rotation"] = to.rotation;
  const heldEdge: IAutoMovieVector3 | undefined =
    ra === undefined || rb === undefined ? undefined : edge;
  const point = AutoMovieEngineVector3.prepareLerp(
    heldEdge === undefined
      ? from.point
      : AutoMovieEngineVector3.add(
          from.point,
          AutoMovieEngineQuaternion.rotateVector(ra!, heldEdge),
        ),
    heldEdge === undefined
      ? to.point
      : AutoMovieEngineVector3.add(
          to.point,
          AutoMovieEngineQuaternion.rotateVector(rb!, heldEdge),
        ),
  );
  const laidRotation =
    ra === undefined || rb === undefined
      ? undefined
      : AutoMovieEngineQuaternion.prepareSlerp(ra, rb);
  const endPoint = AutoMovieEngineVector3.prepareLerp(
    a.end.worldPosition,
    b.end.worldPosition,
  );
  const endRotation = AutoMovieEngineQuaternion.prepareSlerp(
    a.end.worldRotation,
    b.end.worldRotation,
  );
  const toeTravel: number = b.toes - a.toes;
  return (u, weight) => {
    const turned = laidRotation?.(u);
    const at: IAutoMovieVector3 = point(u);
    const goal: IAutoMovieHumanLimbGoal = {
      ...from,
      point:
        heldEdge === undefined || turned === undefined
          ? at
          : AutoMovieEngineVector3.subtract(
              at,
              AutoMovieEngineQuaternion.rotateVector(turned, heldEdge),
            ),
      ...(turned === undefined ? {} : { rotation: turned }),
    };
    return {
      goal:
        weight >= 1
          ? goal
          : {
              ...goal,
              point: AutoMovieEngineVector3.prepareLerp(
                endPoint(u),
                goal.point,
              )(weight),
              ...(goal.rotation === undefined
                ? {}
                : {
                    rotation: AutoMovieEngineQuaternion.prepareSlerp(
                      endRotation(u),
                      goal.rotation,
                    )(weight),
                  }),
            },
      toes: (a.toes + toeTravel * u) * weight,
    };
  };
}

/*
 * The bearing limbs of a wheel (`GymnasticsWheel`): a rigid turn carries the
 * hands and feet with the shape, so a joint that bears would turn about itself
 * and its sole or palm would lift, skate or pass into the floor. While a spoke
 * bears, its limb is solved to a laid place fixed where it came down: a foot
 * flat on its ankle's point at its own heading, a palm flat on the floor under
 * its wrist with the fingers straight. The hands are set in the T-shape
 * gymnasts are coached to and that loads the wrists and elbows least (Farana,
 * Irwin, Jandacka, Uchytil and Mullineaux 2014, Sports Biomechanics
 * 13(2):123-134; Farana et al. 2018, European Journal of Sport Science
 * 18(10):1375-1381): the first hand's fingers point along the travel, the
 * second's turned a quarter, toward the way the body faced, so neither forearm
 * stands at the end of its turn.
 *
 * Over `LEAD` of the action at each end the limb moves from the carried pose to
 * the laid one and back, blended in joint space as a skeletal control's weight
 * blends its solved chain with the input pose (each joint on its rotation,
 * `blendHumanJoint`): the solve of the laid place is the end at full weight and
 * the carried joints the end at none, so a contact taken or left mid-turn
 * neither jumps nor makes the solver choose a turn of the arm the carried pose
 * does not have. A laid arm's elbow keeps the carried one's side, a straight
 * arm's pushed out along its olecranon (`motionHumanElbowPole`), so
 * the solve has a side to bend to.
 */
export namespace GymnasticsWheelPlants {
  /*
   * A prepared pair of solutions and the share toward its end.
   */
  export type Window<Pair> = (t: number) => readonly [Pair, number];

  /*
   * Solve only the finite interval: the opening, its interior knots at the
   * requested spacing, and the exact close. The shortened last interval
   * interpolates over its own length. Reads clamp to the prepared ends.
   */
  export function prepareWindow<Key>(
    first: number,
    last: number,
    step: number,
    solve: (t: number) => Key,
  ): <Pair>(preparePair: (a: Key, b: Key) => Pair) => Window<Pair> {
    const keys: IPrepareWindowKey<Key>[] = [];
    const count: number = Math.ceil((last - first) / step);
    for (let i: number = 0; i < count; ++i) {
      const at: number = first + i * step;
      if (at >= last) break;
      keys.push({ at, value: solve(at) });
    }
    keys.push({ at: last, value: solve(last) });
    return <Pair>(preparePair: (a: Key, b: Key) => Pair): Window<Pair> => {
      const exact: Pair[] = keys.map(({ value }) => preparePair(value, value));
      const closed: Pair = exact.at(-1)!;
      if (keys.length === 1) return () => [closed, 0];
      const opened: Pair = exact[0]!;
      const intervals = keys.slice(0, -1).map((a, i) => {
        const b = keys[i + 1]!;
        return {
          at: a.at,
          span: b.at - a.at,
          pair: preparePair(a.value, b.value),
        };
      });
      return (t: number): readonly [Pair, number] => {
        if (t <= first) return [opened, 0];
        if (t >= last) return [closed, 0];
        const previous: number = Math.min(
          keys.length - 2,
          Math.floor((t - first) / step),
        );
        const interval = intervals[previous]!;
        const u: number = Math.min(
          1,
          Math.max(0, (t - interval.at) / interval.span),
        );
        return u === 0
          ? [exact[previous]!, 0]
          : u === 1
            ? [exact[previous + 1]!, 0]
            : [interval.pair, u];
      };
    };
  }

  /*
   * The share of the action over which a limb takes its laid place before its
   * contact and leaves it after, provisional.
   */
  export const LEAD: number = 0.06;

  /*
   * The directions the laid fingers point along the floor, unit vectors.
   */
  export interface IFingers {
    /*
     * The first hand down: along the travel.
     */
    first: IAutoMovieVector3;

    /*
     * The second hand down: a quarter turn from the first, toward the way the
     * body faced.
     */
    second: IAutoMovieVector3;
  }

  /*
   * How many keys a lead holds: a window's laid limb is solved at keys this far
   * apart and read between them.
   */
  export const KEYS: number = 16;

  interface IPrepareWindowKey<Key> {
    at: number;
    value: Key;
  }
}

/*
 * One bearing window with its laid place.
 */
interface ILaid {
  /*
   * The bearing bone.
   */
  bone: AutoMovieHumanoidBone;

  /*
   * Its side.
   */
  side: AutoMovieHumanSide;

  /*
   * Whether a hand.
   */
  hand: boolean;

  /*
   * The window's first and last action seconds.
   */
  from: number;
  to: number;

  /*
   * Whether it begins with the action or ends with it, so takes no blend there.
   */
  opens: boolean;
  closes: boolean;

  /*
   * The laid fingers' direction, for a hand.
   */
  fingers: IAutoMovieVector3;

  /*
   * The forefoot edge a foot's window declares held, in the foot's rest frame;
   * none when it bears flat.
   */
  edge?: IAutoMovieVector3;

  /*
   * The laid limb goal, given the posture it is written into.
   */
  goal(posture: IAutoMovieMotionHumanPosture): IAutoMovieHumanLimbGoal;
}

/*
 * A window's weight at a second.
 */
interface IWeighted {
  /*
   * The window.
   */
  laid: IPrepared;

  /*
   * Its weight, in (0, 1].
   */
  weight: number;
}

/*
 * The bearing window with its finite, completed set of laid solves.
 */
interface IPrepared extends ILaid {
  index: number;
  /*
   * Read the two surrounding solved states and their interpolation share.
   */
  at: GymnasticsWheelPlants.Window<IPair>;

  /*
   * The window's weight at a second of the action.
   */
  eased: (t: number) => number;
}

interface IPair {
  foot: FootReader | undefined;
  arms: readonly IArmReader[];
}

type Angles = readonly [number, number, number];
const ZERO_ANGLES: Angles = [0, 0, 0];

interface IArmReader {
  bone: AutoMovieHumanoidBone;
  read(carried: Angles, ratio: number, weight: number): Angles;
}

type FootReader = (
  u: number,
  weight: number,
) => { goal: IAutoMovieHumanLimbGoal; toes: number };

/*
 * One window's laid limb solved at one key second, from the carried posture
 * there.
 */
interface IKeyed {
  /*
   * The carried end joint's place and turn.
   */
  end: IAutoMovieResolvedBone;

  /*
   * A foot's laid goal; none for a hand.
   */
  goal?: IAutoMovieHumanLimbGoal;

  /*
   * A foot's toes extension; zero for a hand.
   */
  toes: number;

  /*
   * A hand's laid arm and fingers: the joints the laid solve changes.
   */
  joints: (readonly [number, number, number] | undefined)[];
}
