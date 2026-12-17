import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreRomTolerance,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMovieMotionError,
  IAutoMoviePlantChain,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieSeededChainFit,
  IAutoMovieSwivelNear,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareFrameHumanBone } from "../action-preparation/prepareFrameHumanBone";
import { worldHumanLimbGoal } from "../action-preparation/worldHumanLimbGoal";
import { prepareFitHumanLimb } from "../arm-pose-planning/prepareFitHumanLimb";
import { prepareProjectHumanLimb } from "../arm-pose-planning/prepareProjectHumanLimb";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareReadHumanLimbSeed } from "../body-kinematics/prepareReadHumanLimbSeed";
import { prepareFitHumanFixedWrist } from "../hand-kinematics/prepareFitHumanFixedWrist";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { describeUnseededLimb } from "../limb-chain-placement/describeUnseededLimb";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { readHumanLimbPoint } from "../reach-placement/readHumanLimbPoint";
import type { IHumanLimbKey } from "./IHumanLimbKey";
import type { IHumanLimbTrackKeys } from "./IHumanLimbTrackKeys";
import type { IFittedHumanLimbKey } from "./prepare-fit-human-limb-key/IFittedHumanLimbKey";
import { prepareKeyProjection } from "./prepare-fit-human-limb-key/prepareKeyProjection";
import { prepareStraightLimbSwivel } from "./prepare-fit-human-limb-key/prepareStraightLimbSwivel";
import { projectHumanShin } from "./prepare-fit-human-limb-key/projectHumanShin";
import { prepareFitHumanLimbKeyContact } from "./prepareFitHumanLimbKeyContact";

/**
 * One key's fit, its goal carried from the input's frame into the world. A fit
 * that refuses refuses the track with the same refusal, its axis prefixed by
 * the key's index. A fit with no replayable hinge is refused
 * as `reach`. Reuse a key's verified swivel and twist when already available.
 *
 * Each kernel a key kind needs is prepared here once, for the kinds the
 * caller's keys take (`serves`). A retained wrist needs its displayed frame.
 * Only a measured contact miss can require the point correction.
 * Parameter props: The limb, its body and the track's fixed options.
 * Parameter serves: The kinds of the keys the fit is asked, one entry per kind
 * or per key.
 * Parameter continueStraight: Whether the reader has adjacent fitted keys to
 *   carry a swivel through full extension.
 * Parameter project: Bind this key policy's solver. Repeated searches on the
 *   same rig can share its geometry, while each track owns its endpoint fits.
 */
export function prepareFitHumanLimbKey(
  props: Pick<
    IHumanLimbTrackKeys,
    "input" | "limb" | "body" | "work" | "command" | "wristAngles"
  >,
  serves: readonly Pick<IHumanLimbKey, "fitted" | "fixedWrist" | "retainFittedWrist" | "freeAnkle">[],
  continueStraight: boolean = false,
  project: typeof prepareProjectHumanLimb = prepareProjectHumanLimb,
): (
  key: IHumanLimbKey,
  index: number,
) => IAutoMovieResult<IFittedHumanLimbKey, IAutoMovieMotionError, null> {
  const { input, limb, body, command }: typeof props = props;
  let refusalGeometry: {
    length: number;
    upper: ReturnType<typeof prepareFrameHumanBone>;
  } | undefined;
  const side: AutoMovieHumanSide | undefined =
    limb === "leftArm" ? "left" : limb === "rightArm" ? "right" : undefined;
  const pending: typeof serves = serves.filter(
    (key): boolean => key.fitted === undefined,
  );
  const fixing: boolean = side !== undefined && pending.some(
    (key): boolean => key.fixedWrist === true,
  );
  const ordinary: typeof serves = side === undefined
    ? pending
    : pending.filter((key): boolean => key.fixedWrist !== true);
  const retaining: boolean = ordinary.some(
    (key): boolean => key.retainFittedWrist === true || key.freeAnkle === true,
  );
  // An admitted key already supplies the seed. The remaining ordinary and
  // fixed-wrist keys share one rig and projection, while the latter still
  // check the displayed frame against both contact bounds.
  const raw: ReturnType<typeof prepareProjectHumanLimb> | undefined =
    pending.length === 0 ? undefined : project(body, limb, "key");
  const fit: ReturnType<typeof prepareFitHumanLimb> | undefined =
    raw === undefined
      ? undefined
      : prepareFitHumanLimb(
          body,
          limb,
          "key",
          pending.length === 1 ? raw : prepareKeyProjection(raw),
        );
  const fixed: ReturnType<typeof prepareFitHumanFixedWrist> | undefined =
    side !== undefined && fixing
      ? prepareFitHumanFixedWrist(body, side, fit!)
      : undefined;
  const legChain: IAutoMoviePlantChain | undefined =
    retaining && side === undefined ? body.chains[limb]!.chain : undefined;
  const leg: ReturnType<typeof preparePoseBones> | undefined = legChain === undefined
    ? undefined
    : preparePoseBones(body, [
        legChain.upper,
        legChain.lower,
        legChain.effector,
      ]);
  const wrist: ReturnType<typeof prepareFrameHumanBone> | undefined = retaining && side !== undefined
    ? prepareFrameHumanBone(body, body.chains[limb]!.chain.effector)
    : undefined;
  // Keeping a fitted wrist does not itself require a point correction.
  let close: ReturnType<typeof prepareFitHumanLimbKeyContact> | undefined;
  let readAlternative: ReturnType<typeof prepareReadHumanLimbSeed> | undefined;
  const straight: ReturnType<typeof prepareStraightLimbSwivel> | undefined =
    continueStraight && ordinary.some(
      (key): boolean => key.retainFittedWrist !== true && key.freeAnkle !== true,
    ) ? prepareStraightLimbSwivel(props) : undefined;
  return (
    key: IHumanLimbKey,
    index: number,
  ): IAutoMovieResult<IFittedHumanLimbKey, IAutoMovieMotionError, null> => {
    if (input !== undefined && key.frame === undefined)
      return refuseHumanMotion({
        kind: "parameter",
        axis: `keys[${index}].frame`,
        value: undefined,
        reason: `the ${limb} goal is in input "${input}", whose frame the key lacks`,
        fix: "give each key the input's world frame at its second",
      });
    if (key.fitted !== undefined) return { success: true, value: key.fitted };
    const requested: IAutoMovieHumanLimbGoal =
      key.frame === undefined
        ? key.goal
        : worldHumanLimbGoal(key.frame, key.goal);
    // The entry rotation fills the playback curve, but imposing it on a
    // free ankle can move a prescribed knee off its target. Keep the end
    // frame actually reached by the free fit for playback instead.
    const goal: IAutoMovieHumanLimbGoal = key.freeAnkle === true
      ? { ...requested, rotation: undefined }
      : requested;
    props.work?.({ kind: "fit", operation: "fitHumanLimb", command });
    function declined(
      failure: IAutoMovieResult.IFailure<null, IAutoMovieMotionError>,
    ): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> {
      return {
        ...failure,
        errors: failure.errors.map(
          (error: IAutoMovieMotionError): IAutoMovieMotionError => ({
            ...error,
            axis: "keys[" + index + "]." + error.axis,
            path: "keys[" + index + "]." + error.path,
          }),
        ),
      };
    }
    if (key.fixedWrist === true && side !== undefined) {
      const checked: ReturnType<NonNullable<typeof fixed>> = fixed!(
        key.pose,
        goal,
        key.placed ?? [],
      );
      if (!checked.success) return declined(checked);
      const shown: typeof checked.value = checked.value;
      if (!shown.held) {
        interface IBound {
          value: number;
          maximum: number;
          unit: "m" | "deg";
        }
        const bound: IBound | undefined =
          shown.miss > AutoMovieCoreFilmTolerance.REFINEMENT
            ? {
                value: shown.miss,
                maximum: AutoMovieCoreFilmTolerance.REFINEMENT,
                unit: "m",
              }
            : shown.degrees > AutoMovieCoreRomTolerance
              ? {
                  value: shown.degrees,
                  maximum: AutoMovieCoreRomTolerance,
                  unit: "deg",
                }
              : undefined;
        return withContactWarnings(refuseHumanMotion({
          kind: "reach",
          axis: `keys[${index}].goal`,
          value: bound?.value,
          feasible:
            bound === undefined
              ? null
              : {
                  kind: "range",
                  minimum: 0,
                  maximum: bound.maximum,
                  unit: bound.unit,
                },
          reason: `the ${limb} has no legal fixed wrist on the displayed base; the fitted wrist misses by ${(1000 * shown.miss).toFixed(1)} mm and ${shown.degrees.toFixed(2)} degrees`,
          fix: "bring the body closer while keeping its supports or select another grip",
        }), checked);
      }
      return {
        ...checked,
        value: props.wristAngles === true
          ? {
              ...shown.fitted.seed!,
              wristAngles: readWristAngles(shown.fitted),
            }
          : shown.fitted.seed!,
      };
    }
    let tested: ReturnType<NonNullable<typeof fit>> = fit!(
      key.pose,
      goal,
      key.placed ?? [],
    );
    if (!tested.success) return declined(tested);
    let fitted: IAutoMovieSeededChainFit = tested.value;
    // A pole fit can put the material point on target without a replayable
    // hinge. Use that pose only as a starting swivel. Solve the same goal
    // again, then check the contact on the actual seeded wrist. A fixed
    // wrist has its own stricter fit above and never takes this path.
    let recovered: IAutoMovieRigidTransform | undefined;
    if (fitted.seed === null && fitted.unseeded === "alternative" &&
        key.retainFittedWrist && wrist !== undefined &&
        goal.contact !== undefined && goal.rotation !== undefined) {
      readAlternative ??= prepareReadHumanLimbSeed(body, limb);
      const seed = readAlternative(fitted.pose);
      if (seed !== null) {
        props.work?.({ kind: "fit", operation: "fitHumanLimb", command });
        const continued: ReturnType<NonNullable<typeof fit>> = fit!(
          key.pose,
          goal,
          key.placed ?? [],
          undefined,
          { ...seed, tolerance: AutoMovieCoreRomTolerance },
        );
        if (!continued.success)
          return declined(withContactWarnings(continued, tested));
        tested = withContactWarnings(continued, tested);
        let candidate: IAutoMovieSeededChainFit = continued.value;
        const anchor: IAutoMovieVector3 = AutoMovieCoreRigidTransform.preparePoint({
          position: goal.point, rotation: goal.rotation,
        })(goal.contact);
        // The same preferred turn can select the pole again at a wrist
        // limit. For a free point contact only, pivot about the original
        // material anchor using the turn the arm actually reached.
        if (candidate.seed === null && candidate.unseeded === "alternative" &&
            goal.freedom === undefined && goal.limits === undefined &&
            goal.on === undefined && goal.family === undefined) {
          const { rotation } = wrist(body.poseResolution.read(fitted.pose));
          const point: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
            anchor,
            AutoMovieCoreQuaternion.rotateVector(rotation, goal.contact),
          );
          props.work?.({ kind: "fit", operation: "fitHumanLimb", command });
          const pivot: ReturnType<NonNullable<typeof fit>> = fit!(
            key.pose,
            { ...goal, point, rotation },
            key.placed ?? [],
            undefined,
            { ...seed, tolerance: AutoMovieCoreRomTolerance },
          );
          if (pivot.success && pivot.value.seed !== null &&
              pivot.value.seed.branch === seed.branch &&
              !pivot.value.seed.vanished && !pivot.value.seed.unreached &&
              (pivot.value.value?.overshoot ?? 0) === 0) {
            candidate = pivot.value;
            tested = withContactWarnings(pivot, tested);
          }
        }
        if (candidate.seed !== null) {
          const frame = wrist(body.poseResolution.read(candidate.pose));
          const point = AutoMovieCoreRigidTransform.preparePoint(frame)(
            goal.contact,
          );
          if (AutoMovieCoreVector3.distance(anchor, point) <=
              (key.contactTolerance ?? AutoMovieCoreFilmTolerance.REFINEMENT)) {
            fitted = candidate;
            recovered = frame;
          }
        }
      }
    }
    if (fitted.seed !== null) {
      if (key.retainFittedWrist !== true && key.freeAnkle !== true) {
        const seed: IFittedHumanLimbKey = readSeed(fitted);
        const continued: ReturnType<NonNullable<typeof straight>> = straight?.(
          fitted,
          goal,
        );
        if (continued === undefined) return { ...tested, value: seed };
        return {
          ...tested,
          value: {
            ...seed,
            continueSwivel: (
              swivel: number,
            ): IAutoMovieResult<IFittedHumanLimbKey, IAutoMovieMotionError, null> => {
              const near: IAutoMovieSwivelNear | undefined = continued(swivel);
              if (near === undefined) return { success: true, value: seed };
              props.work?.({ kind: "fit", operation: "fitHumanLimb", command });
              const candidate: ReturnType<NonNullable<typeof fit>> = fit!(
                key.pose,
                goal,
                key.placed ?? [],
                undefined,
                near,
              );
              if (!candidate.success) return declined(candidate);
              return {
                ...candidate,
                value: straight!(candidate.value, goal) === undefined
                  ? seed
                  : readSeed(candidate.value),
              };
            },
          },
        };
      }
      if (leg !== undefined && legChain !== undefined) {
        const lower: number = AutoMovieCoreBoneIndex[legChain.lower];
        const end: number = AutoMovieCoreBoneIndex[legChain.effector];
        let shown: IAutoMovieResolvedBones = leg(fitted.pose);
        let notes: typeof tested = tested;
        let continueShin: IFittedHumanLimbKey["continueShin"];
        if (key.shinShare !== undefined) {
          const share: number = key.shinShare;
          const mark: IAutoMovieVector3 = readHumanLimbPoint(
            goal.bend,
            goal.point,
            share,
          );
          function miss(bones: IAutoMovieResolvedBones): number {
            return AutoMovieCoreVector3.distance(
              mark,
              readHumanLimbPoint(
                bones[lower]!.worldPosition,
                bones[end]!.worldPosition,
                share,
              ),
            );
          }
          const gap: number = miss(shown);
          if (gap > AutoMovieCoreFilmTolerance.REFINEMENT) {
            let remaining: number = gap;
            const hip: IAutoMovieVector3 = shown[AutoMovieCoreBoneIndex[legChain.upper]]!.worldPosition;
            const candidate: IAutoMovieHumanLimbGoal | undefined = projectHumanShin(
              goal,
              hip,
              mark,
              shown[lower]!.worldPosition,
              share,
            );
            if (candidate !== undefined) {
              props.work?.({ kind: "fit", operation: "fitHumanLimb", command });
              const retry: ReturnType<NonNullable<typeof fit>> =
                fit!(key.pose, candidate, key.placed ?? []);
              if (retry.success && retry.value.seed !== null) {
                const alternative: IAutoMovieResolvedBones = leg(
                  retry.value.pose,
                );
                const residual: number = miss(alternative);
                if (residual < gap) {
                  remaining = residual;
                  shown = alternative;
                  fitted = retry.value;
                  notes = withContactWarnings(retry, tested);
                }
              }
            }
            if (
              key.frame === undefined &&
              remaining > AutoMovieCoreFilmTolerance.REFINEMENT
            ) {
              continueShin = (
                adjacent: NonNullable<IFittedHumanLimbKey["shin"]>,
              ): ReturnType<NonNullable<IFittedHumanLimbKey["continueShin"]>> => {
                const carried: IAutoMovieHumanLimbGoal = projectHumanShin(
                  goal, hip, mark, AutoMovieCoreVector3.add(hip, adjacent.relative), share,
                ) ?? goal;
                props.work?.({ kind: "fit", operation: "fitHumanLimb", command });
                const continued: ReturnType<NonNullable<typeof fit>> = fit!(
                  key.pose, carried, key.placed ?? [], undefined,
                  { ...adjacent.seed, tolerance: AutoMovieCoreRomTolerance },
                );
                if (!continued.success) return undefined;
                const trial: IAutoMovieSeededChainFit = continued.value;
                if (trial.seed === null || trial.seed.branch !== adjacent.seed.branch ||
                    trial.seed.vanished || trial.seed.unreached || (trial.value?.overshoot ??
                      0) > 0)
                  return undefined;
                const actual: IAutoMovieResolvedBones = leg(trial.pose);
                if (miss(actual) >= remaining) return undefined;
                return {
                  ...continued,
                  value: {
                    ...readSeed(trial),
                    knee: actual[lower]!.worldPosition,
                    wrist: AutoMovieCoreRigidTransform.bone(actual[end]!),
                  },
                };
              };
            }
          }
        }
        const knee: IAutoMovieVector3 = shown[lower]!.worldPosition;
        const ankle: IAutoMovieRigidTransform = AutoMovieCoreRigidTransform.bone(
          shown[end]!,
        );
        // Both frame conversions use the same inverse after the final
        // fit callback. The next key may carry a different live frame.
        const frame: IAutoMovieRigidTransform | undefined = key.frame;
        const inverse: IAutoMovieQuaternion | undefined = frame === undefined
          ? undefined
          : AutoMovieCoreQuaternion.inverse(frame.rotation);
        return {
          ...notes,
          value: {
            ...readSeed(fitted),
            ...(key.shinShare === undefined || key.frame !== undefined ? {} : {
              shin: {
                seed: fitted.seed!,
                relative: AutoMovieCoreVector3.subtract(
                  knee, shown[AutoMovieCoreBoneIndex[legChain.upper]]!.worldPosition,
                ),
              },
              continueShin,
            }),
            knee: inverse === undefined ? knee : AutoMovieCoreQuaternion.rotateVector(
              inverse, AutoMovieCoreVector3.subtract(knee, frame!.position),
            ),
            wrist: inverse === undefined ? ankle : {
              position: AutoMovieCoreQuaternion.rotateVector(
                inverse, AutoMovieCoreVector3.subtract(ankle.position, frame!.position),
              ),
              rotation: AutoMovieCoreQuaternion.normalize(
                AutoMovieCoreQuaternion.multiply(inverse, ankle.rotation),
              ),
            },
          },
        };
      }
      const read: ReturnType<typeof prepareFrameHumanBone> = wrist!;
      let world: IAutoMovieRigidTransform = recovered ?? read(
        body.poseResolution.read(fitted.pose),
      );
      if (
        side !== undefined && retaining &&
        (goal.restsOwn !== undefined || key.refineContact === true) &&
        goal.contact !== undefined &&
        goal.rotation !== undefined
      ) {
        const anchor: IAutoMovieVector3 = AutoMovieCoreRigidTransform.preparePoint({
          position: goal.point,
          rotation: goal.rotation,
        })(goal.contact);
        const actual: IAutoMovieVector3 = AutoMovieCoreRigidTransform.preparePoint(world)(
          goal.contact,
        );
        if (AutoMovieCoreVector3.distance(anchor, actual) >
            (key.contactTolerance ?? AutoMovieCoreFilmTolerance.REFINEMENT)) {
          close ??= prepareFitHumanLimbKeyContact(body, side);
          const report: IHumanLimbTrackKeys["work"] = props.work;
          report?.call(props, {
            kind: "fit",
            operation: "prepareFitHumanLimbKeyContact",
            command,
          });
          fitted = close(
            fitted,
            goal,
            key.placed ?? [],
            key.contactTolerance,
            // A reporter can change the caller's goal. Read the target
            // again across that boundary, otherwise use the measured point.
            report === undefined ? anchor : undefined,
            (frame: IAutoMovieRigidTransform): void => { world = frame; },
          );
        }
      }
      return {
        ...tested,
        value: {
        ...fitted.seed!,
        ...(props.wristAngles === true ? { wristAngles: readWristAngles(fitted) } : {}),
        wrist:
          key.frame === undefined
            ? world
            : AutoMovieCoreRigidTransform.prepareRelative(key.frame)(world),
        },
      };
    }
    return withContactWarnings(refuse(index, key, goal, fitted), tested);
  };

  function readSeed(fit: IAutoMovieSeededChainFit): IFittedHumanLimbKey {
    return props.wristAngles === true
      ? { ...fit.seed!, wristAngles: readWristAngles(fit) }
      : fit.seed!;
  }

  /*
   * The refusal of a key no hinged candidate lays on its goal, by its cause:
   * the goal beyond the limb's length from its root on the key's pose, every
   * swivel that reaches it past the joints' range, or the end's asked rotation
   * out of the joints' reach.
   */
  function refuse(
    index: number,
    key: IHumanLimbKey,
    goal: IAutoMovieHumanLimbGoal,
    tried: IAutoMovieSeededChainFit | undefined,
  ): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> {
    if (refusalGeometry === undefined) {
      const chain: IAutoMoviePlantChain = body.chains[limb]!.chain;
      const middle: IAutoMovieVector3 = body.rest[AutoMovieCoreBoneIndex[chain.lower]]!;
      refusalGeometry = {
        length: AutoMovieCoreVector3.distance(body.rest[AutoMovieCoreBoneIndex[chain.upper]]!, middle) +
          AutoMovieCoreVector3.distance(middle, body.rest[AutoMovieCoreBoneIndex[chain.effector]]!),
        upper: prepareFrameHumanBone(body, chain.upper),
      };
    }
    const { length, upper }: typeof refusalGeometry = refusalGeometry;
    const root: IAutoMovieVector3 = upper(
      body.poseResolution.read(key.pose),
    ).position;
    const apart: number = AutoMovieCoreVector3.distance(root, goal.point);
    const axis: string = `keys[${index}].goal`;
    if (apart > length + AutoMovieCoreFilmTolerance.REFINEMENT)
      return refuseHumanMotion({
        kind: "reach",
        axis,
        value: apart,
        feasible: { kind: "range", minimum: 0, maximum: length, unit: "m" },
        reason: `the ${limb} reaches ${(1000 * length).toFixed(0)} mm from its root and the goal lies ${(1000 * apart).toFixed(0)} mm away`,
        fix: "bring the goal within the limb's length, or move or turn the body toward it first",
      });
    if (tried?.unseeded !== undefined)
      return refuseHumanMotion({
        kind: "reach",
        axis,
        value: goal.point,
        reason: describeUnseededLimb(limb, tried.unseeded),
        fix: "move the goal away from the limb root and choose a reachable, clear bend",
      });
    const overshoot: number = tried?.value?.overshoot ?? 0;
    if (overshoot > 0)
      return refuseHumanMotion({
        kind: "reach",
        axis,
        value: overshoot,
        feasible: { kind: "range", minimum: 0, maximum: 0, unit: "deg" },
        reason: `every elbow or knee placement of the ${limb} that lays its end on the goal passes the joints' range by ${overshoot.toFixed(1)} degrees`,
        fix: "turn or lean the body toward the goal, or give a goal the joints reach",
      });
    return refuseHumanMotion({
      kind: "reach",
      axis,
      value: goal.point,
      reason: `no elbow or knee placement of the ${limb} lays its end on the goal${tried?.value === undefined ? "" : ` with the asked rotation, missed by ${tried.value.error.toFixed(1)} degrees at best`}`,
      fix: "give a goal and rotation the limb reaches from where the body stands",
    });
  }

  function readWristAngles(fit: IAutoMovieSeededChainFit): IAutoMovieVector3 {
    const hand = body.chains[limb]!.chain.effector;
    for (let i: number = fit.pose.joints.length - 1; i >= 0; --i) {
      const joint: IAutoMovieJointPose = fit.pose.joints[i]!;
      if (joint.bone === hand)
        return { x: joint.flexion ?? 0, y: joint.abduction ?? 0, z: joint.twist ?? 0 };
    }
    return { x: 0, y: 0, z: 0 };
  }
}
