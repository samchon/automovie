import { AutoMovieEngineBoneIndex, AutoMovieEngineKinematics, AutoMovieEngineQuaternion, AutoMovieEngineRigidTransform, AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieHumanoidBone, IAutoMovieMotionHumanBody, IAutoMovieMotionHumanBodyFitTypes, IAutoMovieMotionHumanColliders, IAutoMovieMotionHumanPosture, IAutoMoviePhysicalShape, IAutoMoviePose, IAutoMovieResolvedBone, IAutoMovieResolvedBones, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import { HUMAN_BODY_FIT_REQUIRED_TOLERANCE } from "../../body-fit/HUMAN_BODY_FIT_REQUIRED_TOLERANCE";
import { HUMAN_FIT_VARIABLES_BODY } from "../../body-fit/variables/HUMAN_FIT_VARIABLES_BODY";
import { prepareHumanBodyFitFit } from "../../body-fit/prepareHumanBodyFitFit";
import { prepareHumanColliderPlacement } from "../../collider-placement/prepareHumanColliderPlacement";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { prepareHumanMountPushKnee } from "./prepareHumanMountPushKnee";
import type { IPrepareMountMaterialSeatContext } from "./IPrepareMountMaterialSeatContext";
import type { IPrepareCoupledMountResult } from "./IPrepareCoupledMountResult";
import type { ITread } from "./ITread";
import { tread } from "./tread";
import { PREPARE_COUPLED_MOUNT_PRECISION } from "./PREPARE_COUPLED_MOUNT_PRECISION";
import { admittedFit } from "./admittedFit";
import { prepareAnkle } from "./prepareAnkle";
import { supportedReach } from "./supportedReach";
import { resolvedJoints } from "./resolvedJoints";
import { supports } from "./supports";
import { legOverlap } from "./legOverlap";
import { admitted } from "./admitted";
import { LEFT } from "../../reference-frames/LEFT";

/**
 * Solve the terminal mounted key in the actual seat and tread frames. The
 * pelvis bears on the deck's actual surface. The leg chains share that pelvis
 * and the tread frames. Verify the finite bearing features before publishing
 * any support and carry their actual anchors into the next action.
 * Parameter body: The measured rider.
 * Parameter support: The named material prepared for this mount.
 * Parameter preferred: The original settled posture, with the admitted seat root.
 * Returns: The seated key or the constraint that prevented its admission.
 */
export function prepareCoupledMount(
  body: IAutoMovieMotionHumanBody,
  support: IPrepareMountMaterialSeatContext,
  preferred: IAutoMovieMotionHumanPosture,
): IPrepareCoupledMountResult {
  const resolve = prepareResolveHumanPosture(body);
  const source: IAutoMoviePose = resolve({
    ...preferred,
    limbs: {},
  }).pose;
  const left: ITread | undefined = tread(body, support, source, "left");
  const right: ITread | undefined = tread(body, support, source, "right");
  if (left === undefined || right === undefined)
    return {
      success: false,
      reason: `the ${left === undefined ? "left" : "right"} tread has no bearing foothold`,
    };

  const seatSocket = body.surfaces.sockets.seat;
  const treads = [left, right];
  const hips = preparePoseBones(
    body,
    // The anchor's bone joins the side's hip and foot unless it is one of them.
    // The two treads' lists may name one bone twice (both anchors on a bone
    // above the legs): the demand takes each row once
    // (`preparePoseBoneDemand`), so the resolved bones are those of the
    // list that was deduped over both treads.
    treads.flatMap<AutoMovieHumanoidBone>(({ side, candidate }) => {
      const upper: AutoMovieHumanoidBone =
        side === "left" ? "leftUpperLeg" : "rightUpperLeg";
      const foot: AutoMovieHumanoidBone =
        side === "left" ? "leftFoot" : "rightFoot";
      const bone: AutoMovieHumanoidBone = candidate.anchor.bone;
      return bone === upper || bone === foot
        ? [upper, foot]
        : [upper, foot, bone];
    }),
  )(source);
  const anchors = treads.map((tread) => prepareAnkle(tread, hips));
  const targets = treads.map<IAutoMovieMotionHumanBodyFitTypes.ITarget>(
    ({ frame, candidate }) => ({
      bone: candidate.anchor.bone,
      point: candidate.anchor.point,
      frame,
      goal: {
        ...candidate.anchor.material,
        y: candidate.anchor.material.y + HUMAN_BODY_FIT_REQUIRED_TOLERANCE / 2,
      },
      required: true,
    }),
  );
  const advance = supportedReach(body, support, anchors, hips);
  const root = AutoMovieEngineVector3.add(preferred.root, advance);
  const limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
  const kneeAt: ReturnType<typeof prepareHumanMountPushKnee> =
    prepareHumanMountPushKnee(body);
  for (const { side, ankle, frame } of anchors) {
    const hip: IAutoMovieResolvedBone | undefined =
      hips[
        side === "left"
          ? AutoMovieEngineBoneIndex.leftUpperLeg
          : AutoMovieEngineBoneIndex.rightUpperLeg
      ];
    if (hip === undefined)
      return { success: false, reason: `the rig has no ${side} hip` };
    const joint = AutoMovieEngineVector3.add(hip.worldPosition, advance);
    const across: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      support.seat.frame.rotation,
      LEFT,
    );
    const outward: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      across,
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(
          frame.position,
          support.seat.frame.position,
        ),
        across,
      ),
    );
    // Project the side direction into the plane of the reachable knee circle.
    // Its outermost point gives the knee pole of the existing two-link fit.
    const bend: IAutoMovieVector3 | null = kneeAt(
      joint,
      ankle.position,
      AutoMovieEngineVector3.add(joint, outward),
    );
    if (bend === null)
      return {
        success: false,
        reason: `the ${side} leg has no knee plane at its tread`,
      };
    if (side === "left") limbs.leftLeg = { point: ankle.position, bend };
    else limbs.rightLeg = { point: ankle.position, bend };
  }
  const placed = resolve({ ...preferred, root, limbs }).pose;
  const start = resolvedJoints({ ...preferred, root }, placed);
  const legs: readonly AutoMovieHumanoidBone[] = [
    "leftUpperLeg",
    "leftLowerLeg",
    "rightUpperLeg",
    "rightLowerLeg",
    "leftFoot",
    "leftToes",
    "rightFoot",
    "rightToes",
  ];
  const exterior: IAutoMovieMotionHumanColliders.IExternal[] =
    support.shapes.map((shape: IAutoMoviePhysicalShape) => ({
      subject: support.subject,
      part: shape.id,
      pose: support.frame,
      shapes: [shape],
    }));
  // Keep each whole tread as an obstacle. Only its top layer can hold a foot.
  const treadSurfaces = treads.map(({ frame, plate }) => {
    const { min, max } = plate.bounds;
    const depth = Math.min(max.y - min.y, PREPARE_COUPLED_MOUNT_PRECISION);
    return {
      subject: support.subject,
      part: `${plate.shape.id}:bearing`,
      pose: frame,
      shapes: [
        {
          ...plate.shape,
          transform: {
            position: { x: 0, y: max.y - depth / 2, z: 0 },
            rotation: AutoMovieEngineQuaternion.identity(),
          },
          halfExtents: {
            x: (max.x - min.x) / 2,
            y: depth / 2,
            z: (max.z - min.z) / 2,
          },
        },
      ],
    };
  });
  // The seat socket rides the pelvis, so none of the legs' bones repeats it.
  const subjectBones: AutoMovieHumanoidBone[] = [...legs, seatSocket.bone];
  // The arm trajectory uses the resolved legs when it is prepared afterwards.
  const problem: IAutoMovieMotionHumanBodyFitTypes.IProps = {
    body,
    posture: start,
    self: false,
    targets,
    variables: HUMAN_FIT_VARIABLES_BODY.filter(
      (variable) =>
        variable.kind === "place" ||
        (variable.kind === "heading" && variable.axis === "pitch") ||
        (variable.kind === "angle" &&
          (variable.bone === "leftUpperLeg" ||
            variable.bone === "leftLowerLeg" ||
            variable.bone === "rightUpperLeg" ||
            variable.bone === "rightLowerLeg" ||
            variable.bone === "leftFoot" ||
            variable.bone === "leftToes" ||
            variable.bone === "rightFoot" ||
            variable.bone === "rightToes")),
    ),
    exterior: {
      bones: subjectBones,
      obstacles: [...exterior, ...treadSurfaces],
      clearanceBones: legs,
      contacts: [
        {
          bone: seatSocket.bone,
          subject: support.subject,
          part: support.seat.deck.id,
        },
        ...treads.map(({ side }, index) => ({
          bone: [`${side}Foot`, `${side}Toes`] as const,
          subject: support.subject,
          part: treadSurfaces[index]!.part,
        })),
      ],
    },
  };
  // Move the geometric reach seed into a neighborhood of the fixed material
  // anchors before enforcing both exact positions in every linear step.
  const fit = prepareHumanBodyFitFit(problem);
  const neighborhood = fit({
    ...problem,
    targets: targets.map(({ required: _required, ...relaxed }) => relaxed),
  });
  const first = admittedFit(neighborhood, seatSocket.bone, targets.length)
    ? neighborhood
    : fit({ ...problem, posture: neighborhood.posture });
  if (!admittedFit(first, seatSocket.bone, targets.length)) {
    const closest = first.exterior;
    const gaps = (first.exteriorContacts ?? []).map(
      ({ bone, part, separation }) =>
        `${bone} to ${part} ${separation.toExponential(3)} m`,
    );
    const anchors = first.residuals.map(
      ({ point }, index) =>
        `${targets[index]!.bone} anchor ${point.toExponential(3)} mm`,
    );
    const details = [first.reason, ...gaps, ...anchors].join(", ");
    return {
      success: false,
      reason:
        closest !== undefined && closest.separation < 0
          ? `the ${closest.bone} penetrates ${closest.subject}.${closest.part} by ${(-closest.separation).toExponential(3)} m (${details})`
          : `the rider did not retain the seat and both treads (${details})`,
    };
  }

  const posture = first.posture;
  const shown: IAutoMoviePose = resolve(posture).pose;
  const bones: IAutoMovieResolvedBones = preparePoseBones(body, subjectBones)(
    shown,
  );
  const pelvisFrame: IAutoMovieRigidTransform = {
    position: AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
      seatSocket,
    )(
      bones[AutoMovieEngineBoneIndex[seatSocket.bone]]!,
    ),
    rotation: support.seat.frame.rotation,
  };
  const pelvic = AutoMovieEngineRigidTransform.prepareRelative(
    support.seat.frame,
  )(pelvisFrame).position;
  const placedBody = prepareHumanColliderPlacement(body)(bones);
  if (legOverlap(placedBody))
    return { success: false, reason: "the fitted legs overlap" };
  const near = admitted(
    body,
    left,
    shown,
    bones,
    first.exteriorContacts?.find(({ part }) => part === treadSurfaces[0]!.part),
  );
  const far = admitted(
    body,
    right,
    shown,
    bones,
    first.exteriorContacts?.find(({ part }) => part === treadSurfaces[1]!.part),
  );
  if (near === undefined || far === undefined)
    return {
      success: false,
      reason: `the ${near === undefined ? "left" : "right"} foot has no bearing point on its tread`,
    };
  if (
    !supports(body, shown, support, placedBody, pelvisFrame, pelvic, [
      near.bearing,
      far.bearing,
    ])
  )
    return {
      success: false,
      reason: "the actual seat and treads cannot support the fitted rider",
    };
  return {
    success: true,
    value: { posture, feet: { left: near.goal, right: far.goal } },
  };
}
