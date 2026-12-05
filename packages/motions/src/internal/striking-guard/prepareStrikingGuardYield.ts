import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanCollidersReading } from "../collider-distance/prepareHumanCollidersReading";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { STRIKING_TARGET_LOOK_BACK } from "../striking-target/STRIKING_TARGET_LOOK_BACK";
import { readStrikingTargetLine } from "../striking-target/readStrikingTargetLine";
import { resolveHeldStrikingGuard } from "./resolveHeldStrikingGuard";
import { separateStrikingGuardStances } from "./separateStrikingGuardStances";
import { REACTION as HUMAN_PERCEPTION_REACTION } from "../law/human-perception/REACTION";

/** Prepare the floor offset needed to keep two animated guard poses clear. */
export function prepareStrikingGuardYield(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGuard.IParams>,
): (own: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 | null {
  const facing: IAutoMovieMotionHumanGuard.IParams["facing"] =
    context.params.facing;
  if (facing === undefined || facing.kind !== "person")
    return (): null => null;
  const body: IAutoMovieMotionHumanBody = context.body;

  // The other as perceived where the guard's line reads them, a look back
  // and a reaction time before (`context.aim`): their hips, heading and
  // feet.
  const seen: number =
    context.offset - STRIKING_TARGET_LOOK_BACK - HUMAN_PERCEPTION_REACTION;
  const other: IAutoMovieMotionHumanPerformerReader = context.performer(
    facing.subject,
  );
  const shown: IAutoMovieResolvedBones = other.prepareBones(STANCE_BONES)(
    seen,
  );
  const hips: IAutoMovieResolvedBone = shown[AutoMovieEngineBoneIndex.hips]!;
  const facingOf: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    hips.worldRotation,
    { x: 0, y: 0, z: 1 },
  );
  const root: IBackRoot = {
    position: hips.worldPosition,
    yaw: (Math.atan2(facingOf.x, facingOf.z) * 180) / Math.PI,
  };
  const toward: IAutoMovieVector3 = {
    x: root.position.x - context.entry.posture.root.x,
    y: 0,
    z: root.position.z - context.entry.posture.root.z,
  };
  const apart: number = AutoMovieEngineVector3.length(toward);
  if (apart <= 0) return (): null => null;
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    toward,
    1 / apart,
  );

  // The other's guard held, facing this fighter's own faced region.
  const region: IAutoMovieMotionHumanBody["surfaces"]["regions"][keyof IAutoMovieMotionHumanBody["surfaces"]["regions"]] =
    body.surfaces.regions[facing.region];
  const mine: IAutoMovieResolvedBones = preparePoseBones(body, [
    region.bone,
  ])(context.entry.pose);
  const face: IAutoMovieVector3 =
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
      region,
    )(mine[AutoMovieEngineBoneIndex[region.bone]]!).point;
  const feet: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
    left: shown[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition,
    right: shown[AutoMovieEngineBoneIndex.rightFoot]!.worldPosition,
  };
  const ahead: number = AutoMovieEngineVector3.dot(
    AutoMovieEngineVector3.subtract(feet.right, feet.left),
    AutoMovieEngineVector3.fromHeading(root.yaw),
  );
  const theirs: IAutoMovieResolvedBones = preparePoseBones(other.body)(
    prepareResolveHumanPosture(other.body)(
      resolveHeldStrikingGuard(
        other.body,
        {
          // The foot ahead leads, as the guard law reads its entry
          // (`StrikingTarget.lead`).
          lead: ahead > MINIMUM_GUARD_LEAD ? "right" : "left",
          line: AutoMovieEngineVector3.heading(
            readStrikingTargetLine(root.position, face, root.yaw),
          ),
        },
        {
          x: (feet.left.x + feet.right.x) / 2,
          y: 0,
          z: (feet.left.z + feet.right.z) / 2,
        },
        prepareEntered(other)(seen),
      ),
    ).pose,
  );
  const otherDistance = prepareHumanCollidersReading(other.body)(
    theirs,
  ).segment;
  const bonesAt: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const resolveAt: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const reading: ReturnType<typeof prepareHumanCollidersReading> =
    prepareHumanCollidersReading(body);
  return (own: IAutoMovieMotionHumanPosture): IAutoMovieVector3 | null => {
    const ours: IAutoMovieResolvedBones = bonesAt(resolveAt(own).pose);
    const ownDistance = reading(ours).segment;

    // Translate each query point instead of placing either body's colliders
    // again. The two poses remain fixed throughout the separation search.
    function gap(step: number): number {
      const move: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        axis,
        step,
      );
      let least: number = Infinity;
      for (const bone of ours) {
        if (bone === undefined) continue;
        const point: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          bone.worldPosition,
          move,
        );
        least = Math.min(least, otherDistance(point, point).distance);
      }
      for (const bone of theirs) {
        if (bone === undefined) continue;
        const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          bone.worldPosition,
          move,
        );
        least = Math.min(least, ownDistance(point, point).distance);
      }
      return least;
    }
    return separateStrikingGuardStances(axis, apart, gap);
  };
}

function prepareEntered(
  other: IAutoMovieMotionHumanPerformerReader,
): (t: number) => IAutoMovieMotionHumanPosture["joints"] {
  if (other.posture === undefined)
    return (): IAutoMovieMotionHumanPosture["joints"] => ({});
  return (t: number): IAutoMovieMotionHumanPosture["joints"] => {
    try {
      return other.posture!(t).joints;
    } catch (error) {
      if (
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "participant"
      )
        return {};
      throw error;
    }
  };
}

type IBackRoot = { position: IAutoMovieVector3; yaw: number };

const STANCE_BONES: readonly AutoMovieHumanoidBone[] = [
  "hips",
  "leftFoot",
  "rightFoot",
];

const MINIMUM_GUARD_LEAD: number = 0.02;
