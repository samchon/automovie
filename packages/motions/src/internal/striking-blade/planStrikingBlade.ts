import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieMotionHumanStrikingBlade,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieSeededChainFit,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanBend,
} from "../../primitives/human/authoring/pose/AutoMovieMotionHumanBend";
import { mapPreparedHumanPlan } from "../action-preparation/mapPreparedHumanPlan";
import {
  prepareMotionClockThrough,
} from "../authored-motion-timing/prepareMotionClockThrough";
import { prepareSeededAt } from "../body-kinematics/prepare-refit-human-posture/prepareSeededAt";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import {
  prepareResolveHumanPosture,
} from "../body-kinematics/prepareResolveHumanPosture";
import { readMotionHumanHeld } from "../compose/readMotionHumanHeld";
import {
  prepareMotionClock,
} from "../floor-support/kneeling/prepareMotionClock";
import { HumanHandShape } from "../hand-kinematics/presets/HumanHandShape";
import {
  prepareFrame,
} from "../hand-placement/human-hand/prepareFrame";
import { humanHeldGrip } from "../held-prop/humanHeldGrip";
import { humanHeldHold } from "../held-prop/humanHeldHold";
import {
  prepareHumanLimbReference,
} from "../mobility-aids/crutches/prepareHumanLimbReference";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import {
  prepareStrikingHeldGoal,
} from "../striking-held/prepareStrikingHeldGoal";
import {
  prepareStrikingSupportGoal,
} from "../striking-held/prepareStrikingSupportGoal";
import { readStrikingHeldGrips } from "../striking-held/readStrikingHeldGrips";
import { readStrikingHeldProps } from "../striking-held/readStrikingHeldProps";
import {
  prepareStrikingAdvanceBase,
} from "../striking-travel/prepareStrikingAdvanceBase";
import {
  prepareResolveHumanTrunk,
} from "../trunk-pose/prepareResolveHumanTrunk";
import type { IBladeAnchor } from "./plan-striking-blade/IBladeAnchor";
import { prepareStrikingBladePath } from "./prepareStrikingBladePath";
import { prepareTurnedStrikingBlade } from "./prepareTurnedStrikingBlade";

/**
 * Build the stroke on its authored clock, including entry, decisive contact,
 * planted support and recovery.
 */
export function planStrikingBlade(
  context: IAutoMovieMotionHumanActionContext,
  stroke: IAutoMovieMotionHumanStrikingBlade.IStroke,
  along?: boolean,
  prepareFollow?: () => NonNullable<
    IAutoMovieMotionHumanStrikingBlade.IStroke["follow"]
  >,
  measure: boolean = false,
): IAutoMovieResult<IAutoMovieMotionHumanActionPlan, IAutoMovieMotionError, null> {
  const { tool, clock }: IAutoMovieMotionHumanStrikingBlade.IStroke = stroke;
  const body: IAutoMovieMotionHumanBody = context.body;
  const end: number = clock.end;
  const left: boolean = tool.side === "left";
  const other: AutoMovieHumanSide = left ? "right" : "left";
  const upperArm: number = left
    ? AutoMovieCoreBoneIndex.leftUpperArm
    : AutoMovieCoreBoneIndex.rightUpperArm;
  const lowerArm: number = left
    ? AutoMovieCoreBoneIndex.leftLowerArm
    : AutoMovieCoreBoneIndex.rightLowerArm;
  const handBone: number = left
    ? AutoMovieCoreBoneIndex.leftHand
    : AutoMovieCoreBoneIndex.rightHand;
  // The arm goals of the holding side and of the other.
  function onMine(
    goal: IAutoMovieHumanLimbGoal,
  ): Pick<IAutoMovieMotionHumanPosture["limbs"], "leftArm" | "rightArm"> {
    return left ? { leftArm: goal } : { rightArm: goal };
  }
  function onOther(
    goal: IAutoMovieHumanLimbGoal,
  ): Pick<IAutoMovieMotionHumanPosture["limbs"], "leftArm" | "rightArm"> {
    return left ? { rightArm: goal } : { leftArm: goal };
  }
  const trunkBones: readonly AutoMovieHumanoidBone[] = [
    "chest",
    left ? "leftUpperArm" : "rightUpperArm",
  ];
  const trunkAt: ReturnType<typeof prepareResolveHumanTrunk> =
    prepareResolveHumanTrunk(body, trunkBones);
  const handBones: readonly AutoMovieHumanoidBone[] = [
    left ? "leftHand" : "rightHand",
  ];
  const elbowBones: readonly AutoMovieHumanoidBone[] = [
    left ? "leftLowerArm" : "rightLowerArm",
  ];
  const base: IAutoMovieMotionHumanActionPlan = prepareStrikingAdvanceBase(
    context,
    stroke,
  );
  // A support hand that already holds the same prop (a musket's left hand
  // from the butt to above the lock) keeps its grip through the stroke: a
  // held hand is driven only by an action that grips what it holds.
  const grip: ReturnType<typeof readMotionHumanHeld> | undefined =
    stroke.support !== null &&
    tool.held !== undefined &&
    context.entry.holds[other] === tool.held.prop
      ? readMotionHumanHeld(context, other, tool.held.prop)
      : undefined;
  if (grip?.success === false) return grip;
  const supporting: IAutoMovieMotionHumanHeld.IHeld | undefined = grip?.value;
  const support: IAutoMovieMotionHumanStrikingBlade.ISupport | null =
    stroke.support;
  const supportAt:
    | ReturnType<typeof prepareStrikingSupportGoal>
    | undefined =
    support === null ? undefined : prepareStrikingSupportGoal(body, tool);
  const turn: number = stroke.turn ?? 0;
  const turnedBy: ReturnType<typeof prepareTurnedStrikingBlade> = prepareTurnedStrikingBlade(
    turn,
  );
  const strokeAt: number = clock.time("stroke");

  // The hand as displayed at the entry, kept relative to the root so it
  // travels with an advance.
  const bones: IAutoMovieResolvedBones = preparePoseBones(
    body,
    handBones,
  )(context.entry.pose);
  const held: IAutoMovieMotionHumanStrikingHeld.IHandFrame = {
    point: AutoMovieCoreVector3.subtract(
      prepareFrame(body, tool.side, "grip")(bones).point,
      context.entry.posture.root,
    ),
    rotation: bones[handBone]!.worldRotation,
  };
  const fingers: IAutoMovieMotionHumanPosture["joints"] =
    tool.prop === undefined
      ? HumanHandShape(tool.side, "fist")
      : (readStrikingHeldProps(context, tool)[0]?.fingers ?? {});
  const supportingFingers: IAutoMovieMotionHumanPosture["joints"] =
    support === null ? {} : HumanHandShape(other, "fist");
  const goalOf: ReturnType<typeof prepareStrikingHeldGoal> =
    prepareStrikingHeldGoal(context, tool, stroke.back);
  // The goal's elbow bend is given at each read.
  const noBend: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

  // How far the tool is from the entry hold to its path, in [0, 1].
  const present: (t: number) => number = stroke.stay
    ? prepareMotionClock(clock, "start", "ready").progress
    : clock.envelope(["start", "ready"], ["relax", "end"]);
  function shoulderOf(
    posture: IAutoMovieMotionHumanPosture,
    read?: () => IAutoMovieResolvedBones,
  ): IAutoMovieVector3 {
    return (read?.() ?? trunkAt(posture))[upperArm]!.worldPosition;
  }

  // The holding shoulder where the stroke starts and where it lands.
  const ends: readonly [IAutoMovieVector3, IAutoMovieVector3] = [
    shoulderOf(base.posture(0)),
    shoulderOf(turnedBy(base.posture(strokeAt))),
  ];
  const through: (t: number) => number = prepareMotionClockThrough(clock, [
    "strokeStart",
    "stroke",
    "strokeEnd",
  ]);
  function progressAt(t: number): number {
    return stroke.stop * through(t);
  }
  // The stroke's family (`IStroke.family`): the planner chooses a value per
  // axis for the holding arm, and every frame of the stroke reads the path
  // of that choice; until it has chosen, the stroke's own path, the
  // family's preferred member.
  const family: IAutoMovieMotionHumanStrikingBlade.IFamily | undefined =
    stroke.family;
  // The member of the choice the planner has made, built where it is made.
  let chosen: typeof onPath | undefined;
  function member(values: readonly number[]): typeof onPath {
    return prepareStrikingBladePath({
      stroke: { ...stroke, path: family!.path(values) },
      shoulderOf,
      borne: ends,
    });
  }
  // A stroke recovered to its guard draws the tool back the way it came,
  // from where the stroke left it to the path's start, the on-guard
  // line it attacked from, and keeps it there: the recovery of a fencing
  // attack ends on guard, not in the hold the blade was taken up in.
  const relaxAt: number = along === true ? clock.time("relax") : 0;
  const recovered: number = along === true ? progressAt(relaxAt) : 0;
  function frame(
    posture: IAutoMovieMotionHumanPosture,
    t: number,
    weight: number,
    read?: () => IAutoMovieResolvedBones,
    overridePath?: typeof onPath,
    path: typeof onPath = onPath,
  ): IAutoMovieMotionHumanStrikingHeld.IHandFrame {
    const pathOf: typeof onPath = overridePath ?? chosen ?? path;
    if (along === true && weight < 1 && t > relaxAt)
      return pathOf(posture, t, read, recovered * weight);
    const at: IAutoMovieMotionHumanStrikingHeld.IHandFrame = pathOf(
      posture,
      t,
      read,
      progressAt(t),
    );
    if (weight >= 1) return at;
    // The blend runs from the hold at the root of this moment to the path.
    return {
      point: AutoMovieCoreVector3.prepareLerp(
        AutoMovieCoreVector3.add(posture.root, held.point),
        at.point,
      )(weight),
      rotation: AutoMovieCoreQuaternion.prepareSlerp(
        held.rotation,
        at.rotation,
      )(weight),
    };
  }

  // The tool's frame at a progress along its path at a second, carried
  // with the advance and a followed target.
  const onPath: ReturnType<typeof prepareStrikingBladePath> = prepareStrikingBladePath(
    {
      stroke,
      shoulderOf,
      borne: ends,
    },
  );

  // The holding arm's own solution at the decisive pose, the reference of
  // every goal of the stroke, so the fit stays on one side of its choices
  // from the entry hold to the return. Solved when the plan is prepared,
  // on the plan's own base and the target as the placed performance shows
  // it; each read before that solves it cold.
  // The elbow's hint is anchored there too: solved once at the decisive
  // pose and carried on the chest from the shoulder, since a hint solved
  // anew at each instant jumped by 0.24 m inside one 1/48 s step and
  // swapped the arm's configuration by itself.
  const hang: ReturnType<typeof AutoMovieMotionHumanBend.prepareHang> =
    AutoMovieMotionHumanBend.prepareHang(body, tool.side);
  const resolveAt: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const elbowAt: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    elbowBones,
  );
  const referenceAt: ReturnType<typeof prepareHumanLimbReference> =
    prepareHumanLimbReference(left ? "leftArm" : "rightArm");
  function carried(
    posture: IAutoMovieMotionHumanPosture,
    hint: IAutoMovieVector3,
    read?: () => IAutoMovieResolvedBones,
  ): IAutoMovieVector3 {
    const bones: IAutoMovieResolvedBones = read?.() ?? trunkAt(posture);
    return AutoMovieCoreVector3.add(
      bones[upperArm]!.worldPosition,
      AutoMovieCoreQuaternion.rotateVector(
        bones[AutoMovieCoreBoneIndex.chest]!.worldRotation,
        hint,
      ),
    );
  }
  function anchorKept(): IBladeAnchor | undefined {
    // A stroke that starts from the pose the previous action holds keeps
    // that arm: its elbow's hint, carried on the chest as it stood, and
    // its reference, so the same pose is the same arm at the boundary.
    const entered: IAutoMovieHumanLimbGoal | undefined =
      stroke.kept === true
        ? left
          ? context.entry.posture.limbs.leftArm
          : context.entry.posture.limbs.rightArm
        : undefined;
    if (entered?.reference === undefined) return undefined;
    const at: IAutoMovieResolvedBones = trunkAt(context.entry.posture);
    return {
      reference: entered.reference,
      hint: AutoMovieCoreQuaternion.rotateVector(
        AutoMovieCoreQuaternion.inverse(
          at[AutoMovieCoreBoneIndex.chest]!.worldRotation,
        ),
        AutoMovieCoreVector3.subtract(
          entered.bend,
          at[upperArm]!.worldPosition,
        ),
      ),
    };
  }
  function anchor(source: IAutoMovieMotionHumanActionPlan): IBladeAnchor {
    const decisive: IAutoMovieMotionHumanStrikingHeld.IHandFrame =
      stroke.path(stroke.stop, strokeAt);
    const turnedAt: IAutoMovieMotionHumanPosture = turnedBy(
      source.posture(strokeAt),
    );
    const stood: IAutoMovieMotionHumanPosture =
      supportAt === undefined
        ? turnedAt
        : {
            ...turnedAt,
            limbs: {
              ...turnedAt.limbs,
              ...onOther(supportAt(turnedAt, decisive, support!)),
            },
          };
    const goal: IAutoMovieHumanLimbGoal = goalOf(decisive, noBend);
    const posed: IAutoMoviePose = resolveAt({
      ...stood,
      limbs: {
        ...stood.limbs,
        ...onMine({ ...goal, bend: hang(stood) }),
      },
    }).pose;
    const elbow: IAutoMovieVector3 = elbowAt(posed)[lowerArm]!.worldPosition;
    const bones: IAutoMovieResolvedBones = trunkAt(stood);
    return {
      reference: referenceAt(posed),
      hint: AutoMovieCoreQuaternion.rotateVector(
        AutoMovieCoreQuaternion.inverse(
          bones[AutoMovieCoreBoneIndex.chest]!.worldRotation,
        ),
        AutoMovieCoreVector3.subtract(elbow, bones[upperArm]!.worldPosition),
      ),
    };
  }
  const metadata: Omit<IAutoMovieMotionHumanActionPlan, "posture"> = {
    end,
    events: clock.events(),
    contacts: [
      ...base.contacts,
      ...readStrikingHeldGrips(tool),
      ...(supporting === undefined ? [] : [humanHeldGrip(supporting)]),
    ],
    contact: stroke.decisive ?? "stroke",
    holds: [
      ...readStrikingHeldProps(context, tool),
      ...(supporting === undefined
        ? []
        : [humanHeldHold(context, supporting)]),
    ],
    ...(tool.wields === undefined ? {} : { wields: tool.wields }),
    hands: support === null ? [tool.side] : [tool.side, other],
  };
  function preparePosture(
    source: IAutoMovieMotionHumanActionPlan,
    referenceArm: () => IBladeAnchor,
    path?: typeof onPath,
  ): IAutoMovieMotionHumanActionPlan["posture"] {
    let lastFamilyValues: readonly number[] | undefined;
    let lastFamilyMember: typeof onPath | undefined;
    function readFamilyMember(values: readonly number[]): typeof onPath {
      if (
        lastFamilyValues !== undefined &&
        lastFamilyMember !== undefined &&
        lastFamilyValues.length === values.length &&
        lastFamilyValues.every(
          (entry: number, index: number): boolean => entry === values[index],
        )
      )
        return lastFamilyMember;
      lastFamilyValues = [...values];
      lastFamilyMember = member(lastFamilyValues);
      return lastFamilyMember;
    }
    return (
      asked: number,
      projection?: IAutoMovieMotionHumanPosture.Projection,
    ): IAutoMovieMotionHumanPosture => {
      const t: number = Math.min(end, Math.max(0, asked));
      const weight: number = present(t);
      const posture: IAutoMovieMotionHumanPosture = turnedBy(
        source.posture(t, projection),
        weight,
      );
      // The shoulder and the carried elbow hint share this instant's trunk.
      const trunk: IAutoMovieResolvedBones = trunkAt(posture);
      function read(): IAutoMovieResolvedBones {
        return trunk;
      }
      const at: IAutoMovieMotionHumanStrikingHeld.IHandFrame = frame(
        posture,
        t,
        weight,
        read,
        undefined,
        path,
      );
      const arm: IBladeAnchor = referenceArm();
      const bend: IAutoMovieVector3 = carried(posture, arm.hint, read);
      // When recovering along the stroke path (`along === true`, `t > relaxAt`),
      // the hand retraces `pathOf` back to chamber and keeps the same anchored
      // elbow branch rather than releasing the reference mid-return.
      const referenceWeight: number =
        along === true && t > relaxAt ? 1 : weight;
      const reference: IAutoMovieHumanLimbGoal["reference"] = {
        ...arm.reference,
        weight: referenceWeight,
      };
      function goalAt(
        frameAt: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
      ): IAutoMovieHumanLimbGoal {
        return { ...goalOf(frameAt, noBend), bend, reference };
      }
      const goal: IAutoMovieHumanLimbGoal = goalAt(at);
      return {
        ...posture,
        joints: {
          ...posture.joints,
          ...fingers,
          ...supportingFingers,
        },
        limbs: {
          ...posture.limbs,
          ...onMine(
            family === undefined
              ? goal
              : {
                  ...goal,
                  family: {
                    key: family.key,
                    axes: family.axes,
                    choose: (values: readonly number[]): void => {
                      chosen = readFamilyMember(values);
                    },
                    at: (
                      values: readonly number[],
                    ): IAutoMovieHumanLimbGoal =>
                      goalAt(
                        frame(
                          posture,
                          t,
                          weight,
                          read,
                          readFamilyMember(values),
                          path,
                        ),
                      ),
                  },
                },
          ),
          ...(supportAt === undefined
            ? {}
            : onOther(supportAt(posture, at, support!))),
        },
      };
    };
  }
  const keptAnchor: IBladeAnchor | undefined = anchorKept();
  let baseAnchor: IBladeAnchor | undefined =
    keptAnchor ?? (measure ? anchor(base) : undefined);
  const readBaseAnchor: () => IBladeAnchor = (): IBladeAnchor =>
    (baseAnchor ??= anchor(base));
  const value: IAutoMovieMotionHumanActionPlan = {
    ...metadata,
    posture: preparePosture(base, readBaseAnchor),
    prepare: (): ReturnType<typeof mapPreparedHumanPlan> =>
      mapPreparedHumanPlan(base, preparePlaced),
  };
  return withContactWarnings({ success: true, value }, grip);

  function preparePlaced(source: IAutoMovieMotionHumanActionPlan): IAutoMovieMotionHumanActionPlan {
    const prepared: IBladeAnchor =
      keptAnchor ?? (source === base ? readBaseAnchor() : anchor(source));
    const path: typeof onPath =
      prepareFollow === undefined
        ? onPath
        : prepareStrikingBladePath({
            stroke: { ...stroke, follow: prepareFollow() },
            shoulderOf,
            borne: ends,
          });
    const rawPosture: IAutoMovieMotionHumanActionPlan["posture"] =
      preparePosture(source, (): IBladeAnchor => prepared, path);
    if (supportAt === undefined || end <= 0) {
      return {
        ...metadata,
        posture: rawPosture,
      };
    }
    // Two-handed strokes bypass one-handed arm trajectory planning, so pre-solve
    // the coupled arm-pair swivel seeds once on a sparse knot grid here. Every
    // verified continuous sub-interval then evaluates both arms in closed form
    // (O(1)) during settlement and frame sampling instead of running the coupled
    // 2D pair search on every frame.
    const seededAt = prepareTwoHandedSeeds(
      body,
      rawPosture,
      resolveAt,
      clock.events().map((event) => event.time),
      end,
      stroke.stay && stroke.advance === "none" && prepareFollow === undefined
        ? clock.time("ready")
        : undefined,
    );
    return {
      ...metadata,
      posture: (
        asked: number,
        projection?: IAutoMovieMotionHumanPosture.Projection,
      ): IAutoMovieMotionHumanPosture => {
        const posture: IAutoMovieMotionHumanPosture = rawPosture(
          asked,
          projection,
        );
        if (projection !== undefined) return posture;
        const seeds = seededAt(Math.min(end, Math.max(0, asked)));
        if (seeds === undefined) return posture;
        const leftGoal: IAutoMovieHumanLimbGoal | undefined =
          posture.limbs.leftArm;
        const rightGoal: IAutoMovieHumanLimbGoal | undefined =
          posture.limbs.rightArm;
        return {
          ...posture,
          limbs: {
            ...posture.limbs,
            ...(leftGoal !== undefined && seeds.left !== undefined
              ? { leftArm: { ...leftGoal, seed: seeds.left } }
              : {}),
            ...(rightGoal !== undefined && seeds.right !== undefined
              ? { rightArm: { ...rightGoal, seed: seeds.right } }
              : {}),
          },
        };
      },
    };
  }
}

interface ITwoHandedSeedKnot {
  time: number;
  left: IAutoMovieSwivelSeed | undefined;
  right: IAutoMovieSwivelSeed | undefined;
  ok: boolean;
}

interface ITwoHandedSeedSegment {
  t0: number;
  t1: number;
  left0: IAutoMovieSwivelSeed | undefined;
  left1: IAutoMovieSwivelSeed | undefined;
  right0: IAutoMovieSwivelSeed | undefined;
  right1: IAutoMovieSwivelSeed | undefined;
}

/**
 * Pre-solve coupled two-arm swivel seeds at deterministic knots and verify
 * closed-form interpolation across each interval so frame sampling avoids
 * repeated 2D coupled arm-pair optimization.
 */
function prepareTwoHandedSeeds(
  body: IAutoMovieMotionHumanBody,
  rawPosture: IAutoMovieMotionHumanActionPlan["posture"],
  resolveAt: ReturnType<typeof prepareResolveHumanPosture>,
  eventTimes: readonly number[],
  end: number,
  stationaryFrom: number | undefined,
): (
  t: number,
) =>
  | {
      left: IAutoMovieSwivelSeed | undefined;
      right: IAutoMovieSwivelSeed | undefined;
    }
  | undefined {
  const MAX_SPAN: number = 0.16;
  const MAX_SWIVEL_STEP: number = 28;
  const rawTimes: number[] = [0, end];
  for (const time of eventTimes) {
    if (time > 0 && time < end) rawTimes.push(time);
  }
  rawTimes.sort((a: number, b: number): number => a - b);
  const anchors: number[] = [];
  for (const time of rawTimes) {
    if (anchors.length === 0 || time - anchors[anchors.length - 1]! > 1e-5)
      anchors.push(time);
  }
  const times: number[] = [anchors[0]!];
  for (let i: number = 0; i < anchors.length - 1; i++) {
    const t0: number = anchors[i]!;
    const t1: number = anchors[i + 1]!;
    const isStatic: boolean =
      stationaryFrom !== undefined && t0 >= stationaryFrom - 1e-5;
    const steps: number = isStatic
      ? 1
      : Math.max(1, Math.ceil((t1 - t0) / MAX_SPAN));
    for (let s: number = 1; s <= steps; s++)
      times.push(t0 + ((t1 - t0) * s) / steps);
  }

  const solveKnot = (time: number): ITwoHandedSeedKnot => {
    const posture: IAutoMovieMotionHumanPosture = rawPosture(time);
    const resolved: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
      resolveAt(posture);
    return {
      time,
      left: resolved.seeds.leftArm ?? undefined,
      right: resolved.seeds.rightArm ?? undefined,
      ok: resolved.admission === undefined,
    };
  };

  const knots: ITwoHandedSeedKnot[] = [];
  for (const time of times) {
    knots.push(solveKnot(time));
  }

  const seedLeft = prepareSeededAt(body, "leftArm");
  const seedRight = prepareSeededAt(body, "rightArm");
  const interpolateSeed = (
    s0: IAutoMovieSwivelSeed,
    s1: IAutoMovieSwivelSeed,
    u: number,
  ): IAutoMovieSwivelSeed => {
    const delta: number = AutoMovieCoreMath.wrapDegrees(s1.swivel - s0.swivel);
    const swivel: number = AutoMovieCoreMath.wrapDegrees(s0.swivel + u * delta);
    const twist: number | undefined =
      s0.twist !== undefined && s1.twist !== undefined
        ? s0.twist + u * (s1.twist - s0.twist)
        : undefined;
    return {
      swivel,
      branch: s0.branch,
      ...(twist === undefined ? {} : { twist }),
    };
  };

  const compatible = (
    s0: IAutoMovieSwivelSeed | undefined,
    s1: IAutoMovieSwivelSeed | undefined,
  ): boolean =>
    s0 !== undefined &&
    s1 !== undefined &&
    s0.branch === s1.branch &&
    Math.abs(AutoMovieCoreMath.wrapDegrees(s1.swivel - s0.swivel)) <=
      MAX_SWIVEL_STEP;

  const verifyInterval = (
    k0: ITwoHandedSeedKnot,
    k1: ITwoHandedSeedKnot,
    isStatic: boolean,
  ): { left: boolean; right: boolean } => {
    let leftOk: boolean = k0.ok && k1.ok && compatible(k0.left, k1.left);
    let rightOk: boolean = k0.ok && k1.ok && compatible(k0.right, k1.right);
    if (!leftOk && !rightOk) return { left: false, right: false };
    const probes: readonly number[] = isStatic ? [0.5] : [0.25, 0.5, 0.75];
    for (const u of probes) {
      const t: number = k0.time + u * (k1.time - k0.time);
      const posture: IAutoMovieMotionHumanPosture = rawPosture(t);
      const basePose: IAutoMoviePose = resolveAt({
        ...posture,
        limbs: {
          ...(posture.limbs.leftLeg === undefined
            ? {}
            : { leftLeg: posture.limbs.leftLeg }),
          ...(posture.limbs.rightLeg === undefined
            ? {}
            : { rightLeg: posture.limbs.rightLeg }),
        },
      }).pose;
      if (leftOk) {
        const goal: IAutoMovieHumanLimbGoal | undefined =
          posture.limbs.leftArm;
        const fit: IAutoMovieSeededChainFit | null =
          goal === undefined
            ? null
            : seedLeft(basePose, goal, interpolateSeed(k0.left!, k1.left!, u));
        if (fit === null) leftOk = false;
      }
      if (rightOk) {
        const goal: IAutoMovieHumanLimbGoal | undefined =
          posture.limbs.rightArm;
        const fit: IAutoMovieSeededChainFit | null =
          goal === undefined
            ? null
            : seedRight(
                basePose,
                goal,
                interpolateSeed(k0.right!, k1.right!, u),
              );
        if (fit === null) rightOk = false;
      }
      if (!leftOk && !rightOk) break;
    }
    return { left: leftOk, right: rightOk };
  };

  const segments: ITwoHandedSeedSegment[] = [];
  const buildSegment = (
    k0: ITwoHandedSeedKnot,
    k1: ITwoHandedSeedKnot,
    depth: number,
  ): void => {
    const isStatic: boolean =
      stationaryFrom !== undefined && k0.time >= stationaryFrom - 1e-5;
    const verified = verifyInterval(k0, k1, isStatic);
    if (verified.left && verified.right) {
      segments.push({
        t0: k0.time,
        t1: k1.time,
        left0: k0.left,
        left1: k1.left,
        right0: k0.right,
        right1: k1.right,
      });
      return;
    }
    if (depth < 1 && !isStatic && k1.time - k0.time > 0.04) {
      const mid: ITwoHandedSeedKnot = solveKnot((k0.time + k1.time) / 2);
      buildSegment(k0, mid, depth + 1);
      buildSegment(mid, k1, depth + 1);
      return;
    }
    segments.push({
      t0: k0.time,
      t1: k1.time,
      left0: verified.left ? k0.left : undefined,
      left1: verified.left ? k1.left : undefined,
      right0: verified.right ? k0.right : undefined,
      right1: verified.right ? k1.right : undefined,
    });
  };
  for (let i: number = 0; i < knots.length - 1; i++) {
    buildSegment(knots[i]!, knots[i + 1]!, 0);
  }
  if (segments.length === 0) return (): undefined => undefined;

  return (t: number) => {
    let lo: number = 0;
    let hi: number = segments.length - 1;
    while (lo < hi) {
      const mid: number = (lo + hi) >> 1;
      if (t > segments[mid]!.t1) lo = mid + 1;
      else hi = mid;
    }
    const seg: ITwoHandedSeedSegment = segments[lo]!;
    if (seg.left0 === undefined && seg.right0 === undefined) return undefined;
    const span: number = seg.t1 - seg.t0;
    const u: number =
      span <= 1e-9 ? 0 : Math.min(1, Math.max(0, (t - seg.t0) / span));
    return {
      left:
        seg.left0 !== undefined && seg.left1 !== undefined
          ? interpolateSeed(seg.left0, seg.left1, u)
          : undefined,
      right:
        seg.right0 !== undefined && seg.right1 !== undefined
          ? interpolateSeed(seg.right0, seg.right1, u)
          : undefined,
    };
  };
}
