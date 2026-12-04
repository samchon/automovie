import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { prepareHumanTrunkPoseIncline } from "../trunk-pose/prepareHumanTrunkPoseIncline";
import { prepareHumanTrunkPosePelvisLimit } from "../trunk-pose/prepareHumanTrunkPosePelvisLimit";
import { prepareLiveHumanLegGoal as prepareHumanLegGoal } from "../../compose/internal/prepareLiveHumanLegGoal";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import type { IPlacedSprintStartBlocks } from "./IPlacedSprintStartBlocks";
import { prepareScaledSprintBlockFoot } from "./prepareScaledSprintBlockFoot";
import { SPRINT_FRONT_KNEE } from "./SPRINT_FRONT_KNEE";
import { SPRINT_FRONT_BLOCK_DISTANCE } from "./SPRINT_FRONT_BLOCK_DISTANCE";
import { SPRINT_REAR_KNEE_RANGE } from "./SPRINT_REAR_KNEE_RANGE";
import { SPRINT_FRONT_HIP_RANGE } from "./SPRINT_FRONT_HIP_RANGE";
import { SPRINT_START_CENTRE_OF_MASS_OFFSET } from "./SPRINT_START_CENTRE_OF_MASS_OFFSET";
import { SPRINT_FRONT_BLOCK_ANGLE } from "./SPRINT_FRONT_BLOCK_ANGLE";
import { SPRINT_REAR_BLOCK_ANGLE } from "./SPRINT_REAR_BLOCK_ANGLE";
import { SPRINT_ARM_REACH_SHARE } from "./SPRINT_ARM_REACH_SHARE";
import { sprintStartSetChain } from "./sprintStartSetChain";
import type { ISprintSetChainPoint } from "./ISprintSetChainPoint";
import type { ISprintSetChain } from "./ISprintSetChain";
import { readSprintRearAnkle } from "./readSprintRearAnkle";
import { sprintStartSetFit } from "./sprintStartSetFit";
import type { ISprintSetFit } from "./ISprintSetFit";
import { prepareReadSprintSetFit } from "./prepareReadSprintSetFit";
import { sprintStartSetHands } from "./sprintStartSetHands";
import { prepareSprintSetFrame } from "./prepareSprintSetFrame";
import type { ISprintSetBridge } from "./ISprintSetBridge";

/**
 * Fit the hips, legs and hand support of the sprint set.
 *
 * The set position's hips, pitch and feet for a body in front of a line.
 * Parameter context: The body and the entry, whose feet place the set's frame
 * (`sprintStartSetHands.frame`).
 * Parameter entry: The standing posture; the line is a foot's length ahead of its
 * stand's floor point.
 * Parameter front: The front foot.
 * Parameter sex: The measured centre-of-mass stratum.
 * Parameter placedFeet: Both feet on a placed block's plates (`sprintStartBlocks`),
 * held in all three axes; the fit then keeps the front knee within its
 * measured spread (FRONT_SD) and the rear knee and hip within theirs, and the
 * centre follows from the plates instead of its measured setting, or refuses.
 * Absent places the body-scaled blocks, the rear one from the rear knee's
 * measured mean.
 * Returns: The hips' world point, the trunk's pitch, each palm's frame raised
 * over its bridge and each foot's placement on its block, all as fitted.
 */
export function sprintStartSet(
  context: Pick<IAutoMovieMotionHumanActionContext, OfContext>,
  entry: IAutoMovieMotionHumanPosture,
  front: AutoMovieHumanSide,
  sex: OfSex = "male",
  placedFeet?: IPlacedSprintStartBlocks["feet"],
): ISprintSetFit {
  const body: IAutoMovieMotionHumanBody = context.body;
  const trunkBones: readonly AutoMovieHumanoidBone[] = [
    "leftUpperArm",
    "rightUpperArm",
    "hips",
    "leftUpperLeg",
    "rightUpperLeg",
  ];
  const read: ReturnType<typeof prepareReadSprintSetFit> =
    prepareReadSprintSetFit(body);
  const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const frame: IAutoMovieMotionHumanFrame = prepareSprintSetFrame(
    body,
    context.entry.feet,
    entry.yaw,
  );
  const forward: IAutoMovieVector3 = prepareHumanFramePoint({
    origin: { x: 0, y: 0, z: 0 },
    yaw: entry.yaw,
  })({ x: 0, y: 0, z: 1 });
  const world = prepareHumanFramePoint(frame);
  // The hands on the bridge of the thumb and index finger at the line
  // (`sprintStartSetHands`); the shoulders stand the arms' reach from the
  // seed's wrists.
  const bridges: Record<AutoMovieHumanSide, ISprintSetBridge> = {
    left: sprintStartSetHands(body, world, "left"),
    right: sprintStartSetHands(body, world, "right"),
  };
  const wrist: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
    left: bridges.left.wrist,
    right: bridges.right.wrist,
  };
  const wrists: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    wrist.left,
    wrist.right,
  )(0.5);
  const arm: number = SPRINT_ARM_REACH_SHARE * (m.upperArm + m.forearm);

  // A world point in the run's vertical plane: along the heading from the
  // frame's origin, and up.
  function plane(p: IAutoMovieVector3): ISprintSetChainPoint {
    return {
      u: AutoMovieEngineVector3.dot(
        { x: p.x - frame.origin.x, y: 0, z: p.z - frame.origin.z },
        forward,
      ),
      v: p.y,
    };
  }

  // The front foot in its block, the ball on the floor and the sole on
  // the block's face, its ball behind the line by the anthropometry-driven
  // setting's share of the leg's length (`FRONT_DISTANCE`).
  const rear: AutoMovieHumanSide = front === "left" ? "right" : "left";
  const leg: number = m.thigh + m.shank;
  const ahead: IAutoMovieMotionHumanFoot.IPlacement =
    placedFeet?.[front] ??
    prepareScaledSprintBlockFoot(
      body,
      entry.yaw,
      world,
      front,
      SPRINT_FRONT_BLOCK_ANGLE,
    )(SPRINT_FRONT_BLOCK_DISTANCE * leg);

  // The sagittal chain from that ankle to the wrists at the measured front
  // knee and hip angles on a trunk of `trunk` metres, and the rear foot in
  // its block where the rear leg from the chain's hip has the rear knee's
  // measured mean (`sprintStartSetChain`, `rear`).
  const rearAt: ReturnType<typeof prepareScaledSprintBlockFoot> | undefined =
    placedFeet === undefined
      ? prepareScaledSprintBlockFoot(
          body,
          entry.yaw,
          world,
          rear,
          SPRINT_REAR_BLOCK_ANGLE,
        )
      : undefined;
  const onLine: ISprintSetChainPoint | undefined =
    rearAt === undefined ? undefined : plane(rearAt(0).ankle);
  const ankle: ISprintSetChainPoint = plane(ahead.ankle);
  const wristPlane: ISprintSetChainPoint = plane(wrists);
  function solve(trunk: number): ISolved {
    const chain: ISprintSetChain | undefined = sprintStartSetChain({
      ankle,
      wrist: wristPlane,
      thigh: m.thigh,
      shank: m.shank,
      trunk,
      arm,
      knee: SPRINT_FRONT_KNEE,
      hip: (SPRINT_FRONT_HIP_RANGE[0] + SPRINT_FRONT_HIP_RANGE[1]) / 2,
    });
    // Placed plates fix both feet; the rear knee's range is then the
    // whole-body fit's to meet or refuse.
    if (chain !== undefined && placedFeet !== undefined)
      return { chain, feet: placedFeet };
    const u: number | undefined =
      chain === undefined || onLine === undefined
        ? undefined
        : readSprintRearAnkle(
            chain.hip,
            onLine,
            m.thigh,
            m.shank,
            (SPRINT_REAR_KNEE_RANGE[0] + SPRINT_REAR_KNEE_RANGE[1]) / 2,
          );
    if (
      chain === undefined ||
      rearAt === undefined ||
      onLine === undefined ||
      u === undefined
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "set",
        value: arm,
        reason: `no set of the front knee at ${SPRINT_FRONT_KNEE} degrees and the front hip at ${(SPRINT_FRONT_HIP_RANGE[0] + SPRINT_FRONT_HIP_RANGE[1]) / 2} brings the shoulders the arms' reach from the hands with the rear leg on its block`,
        fix: "use a body whose arms reach the line from the front block",
      });
    const behind: IAutoMovieMotionHumanFoot.IPlacement = rearAt(onLine.u - u);
    return {
      chain,
      feet:
        front === "left"
          ? { left: ahead, right: behind }
          : { left: behind, right: ahead },
    };
  }

  // The trunk inclined by a total tilt shared by the lumbopelvic rhythm,
  // the pelvis taking no more than the planted legs' hip range leaves it
  // and the spine the rest (`humanTrunkPoseIncline`), its root placed so the
  // shoulders stand at `shoulders`.
  const incline = prepareHumanTrunkPoseIncline();
  const pelvisLimit = prepareHumanTrunkPosePelvisLimit(body);
  const bonesOf = preparePoseBones(body, trunkBones);
  const resolve = prepareResolveHumanPosture(body);
  function posed(
    q: number,
    shoulders: IAutoMovieVector3,
    feet: ISolved["feet"],
  ): IStance {
    function at(limit: number): IStance {
      const tilt: IPosedAtTilt = incline(entry.joints, q, limit);
      const turned: IAutoMovieMotionHumanPosture = {
        ...entry,
        root: { x: 0, y: 0, z: 0 },
        pitch: tilt.pitch,
        roll: 0,
        joints: tilt.joints,
        // The trunk alone is read: the limbs' goals move no joint of it.
        limbs: {},
      };
      const bones: IAutoMovieResolvedBones = bonesOf(resolve(turned).pose);
      function mid(
        a: AutoMovieHumanoidBone,
        b: AutoMovieHumanoidBone,
      ): IAutoMovieVector3 {
        return AutoMovieEngineVector3.prepareLerp(
          bones[AutoMovieEngineBoneIndex[a]]!.worldPosition,
          bones[AutoMovieEngineBoneIndex[b]]!.worldPosition,
        )(0.5);
      }
      const root: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        shoulders,
        mid("leftUpperArm", "rightUpperArm"),
      );
      return {
        pitch: tilt.pitch,
        joints: tilt.joints,
        hips: AutoMovieEngineVector3.add(
          root,
          bones[AutoMovieEngineBoneIndex.hips]!.worldPosition,
        ),
        pelvis: AutoMovieEngineVector3.add(
          root,
          mid("leftUpperLeg", "rightUpperLeg"),
        ),
        root,
      };
    }
    const free: IStance = at(Infinity);
    return at(
      pelvisLimit(
        AutoMovieEngineVector3.subtract(
          free.hips,
          body.rest[AutoMovieEngineBoneIndex.hips]!,
        ),
        entry.yaw,
        { left: feet.left.ankle, right: feet.right.ankle },
      ),
    );
  }

  // The trunk's total tilt from the vertical along a hip-to-shoulders
  // direction, and the chain's shoulders in the world.
  function tilt(
    from: ISprintSetChainPoint,
    to: ISprintSetChainPoint,
  ): number {
    return 90 + (Math.atan2(from.v - to.v, to.u - from.u) * 180) / Math.PI;
  }
  function placed(chain: ISprintSetChain): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      { ...wrists, y: chain.shoulders.v },
      AutoMovieEngineVector3.scale(forward, chain.shoulders.u - wristPlane.u),
    );
  }

  // The chain on the rest trunk first. The posed trunk bends along the
  // spine, so its hip-to-shoulders length and direction at that tilt are
  // read back once, the chain set again on that length and the tilt turned
  // by the direction's difference: the fit starts at the measured set.
  const rested: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    AutoMovieEngineVector3.prepareLerp(
      body.rest[AutoMovieEngineBoneIndex.leftUpperArm]!,
      body.rest[AutoMovieEngineBoneIndex.rightUpperArm]!,
    )(0.5),
    AutoMovieEngineVector3.prepareLerp(
      body.rest[AutoMovieEngineBoneIndex.leftUpperLeg]!,
      body.rest[AutoMovieEngineBoneIndex.rightUpperLeg]!,
    )(0.5),
  );
  let set: ISolved = solve(Math.hypot(rested.y, rested.z));
  let q: number = tilt(set.chain.hip, set.chain.shoulders);
  const shoulders: ISprintSetChainPoint = plane(placed(set.chain));
  const pelvis: ISprintSetChainPoint = plane(
    posed(q, placed(set.chain), set.feet).pelvis,
  );
  const bent: number = tilt(pelvis, shoulders);
  set = solve(Math.hypot(shoulders.u - pelvis.u, shoulders.v - pelvis.v));
  q += tilt(set.chain.hip, set.chain.shoulders) - bent;
  const feet: ISolved["feet"] = set.feet;
  const seed: IStance = posed(q, placed(set.chain), feet);
  const posture: IAutoMovieMotionHumanPosture = {
    ...entry,
    root: seed.root,
    pitch: seed.pitch,
    roll: 0,
    joints: seed.joints,
    limbs: {},
  };
  const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
    leftLeg: prepareHumanLegGoal(body, "left")(posture, feet.left, true),
    rightLeg: prepareHumanLegGoal(body, "right")(posture, feet.right, true),
    leftArm: {
      point: wrist.left,
      bend: AutoMovieMotionHumanBend.prepareHang(body, "left")(posture),
    },
    rightArm: {
      point: wrist.right,
      bend: AutoMovieMotionHumanBend.prepareHang(body, "right")(posture),
    },
  };
  const posedSeed: IAutoMoviePose = resolve({ ...posture, limbs }).pose;
  const solved: IAutoMovieMotionHumanBodyFitTypes.IResult = sprintStartSetFit({
    body,
    posture,
    seed: posedSeed,
    feet,
    placed: placedFeet !== undefined,
    bridges: { left: bridges.left.targets, right: bridges.right.targets },
    front,
    // Placed plates fix the foot, so the front knee takes the measured
    // spread, 90 +/- 8 (Cavedon et al. 2019), not its mean.
    knee:
      placedFeet === undefined
        ? { type: "exact", value: SPRINT_FRONT_KNEE }
        : {
            type: "range",
            minimum: SPRINT_FRONT_KNEE - FRONT_SD,
            maximum: SPRINT_FRONT_KNEE + FRONT_SD,
          },
    rear: {
      type: "range",
      minimum: SPRINT_REAR_KNEE_RANGE[0],
      maximum: SPRINT_REAR_KNEE_RANGE[1],
    },
    hip: {
      type: "range",
      minimum: SPRINT_FRONT_HIP_RANGE[0],
      maximum: SPRINT_FRONT_HIP_RANGE[1],
    },
    // The measured centre belongs to the anthropometric block setting;
    // on placed plates it follows from where the plates stand.
    centre:
      placedFeet === undefined
        ? {
            point: world({
              x: 0,
              y: 0,
              z: m.footLength - SPRINT_START_CENTRE_OF_MASS_OFFSET[sex],
            }),
            axes: [{ type: "direction", direction: forward }],
          }
        : undefined,
  });
  return read(solved.posture);
}

/**
 * The record of `IPosedAtTilt`'s site.
 */
type IPosedAtTilt = {
  pitch: number;
  joints: IAutoMovieMotionHumanPosture["joints"];
};

/**
 * The alternatives of `OfSex`'s site.
 */
type OfSex = "female" | "male";

/**
 * The alternatives of `OfContext`'s site.
 */
type OfContext = "body" | "entry";

/**
 * A set stance at one total tilt: pelvis pitch, spine flexion, and hips and
 * root placed so the shoulders stand over the hands, world metres.
 */
interface IStance {
  pitch: number;
  joints: IAutoMovieMotionHumanPosture["joints"];
  hips: IAutoMovieVector3;
  /*
   * The hip joints' midpoint.
   */
  pelvis: IAutoMovieVector3;
  root: IAutoMovieVector3;
}

/**
 * The set's chain and both feet in their blocks.
 */
interface ISolved {
  chain: ISprintSetChain;
  feet: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>;
}

/**
 * The front knee's measured standard deviation in the set, degrees: 8
 * (Cavedon et al. 2019, table 2), the spread a set on placed plates may use.
 */
const FRONT_SD: number = 8;
