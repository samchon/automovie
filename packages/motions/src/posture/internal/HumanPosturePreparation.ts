
import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanPostureRotation,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieMotionHumanTurnHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { HumanPostureRaw } from "./HumanPostureRaw";
import type { IHumanPostureRoute } from "./IHumanPostureRoute";
import { assembleHumanPosture } from "./assembleHumanPosture";
import { fitHumanPosture } from "./fitHumanPosture";
import { humanPostureHeading } from "./humanPostureHeading";
import { poseBones } from "./poseBones";
import { prepareHumanPoseResolution } from "./prepareHumanPoseResolution";
import { resolveHumanPosture } from "./resolveHumanPosture";
import { turnHumanPosture } from "./turnHumanPosture";
import { readHumanPoseResolution } from "./readHumanPoseResolution";

/*
 * One canonical free-leg solve or direct-joint projection, prepared once and
 * read as placed: a translated, rigidly placed or turned posture is handed on
 * with the solve placed with it (`IPlaced.fit`), so a reader takes that solve
 * instead of solving the posture again.
 */
export namespace HumanPosturePreparation {
  /*
   * One preparation's public pose and the source it was solved from: values, as
   * the authoring is. Neither is changed once prepared.
   */
  export interface IPrepared {
    /*
     * The canonical output of the source resolution, a value the caller does
     * not change.
     */
    pose: IAutoMoviePose;

    /*
     * The authoring and its solve.
     */
    readonly source: ISource;
  }

  /*
   * The authoring a preparation solved and the solve itself.
   */
  export interface ISource {
    /*
     * The body solved on.
     */
    readonly body: IAutoMovieMotionHumanBody;

    /*
     * The authoring, a value.
     */
    readonly raw: IAutoMovieMotionHumanPosture;

    /*
     * Its solve.
     */
    readonly solved: IAutoMovieMotionHumanResolveHumanPosture.ISeeded;

    /*
     * Whether the solve may be placed with a rigid motion of the authoring:
     * solved by a native reader, on free leg goals and direct joints alone
     * (`HumanPostureRaw.eligible`).
     */
    readonly placeable: boolean;
  }

  /*
   * A posture placed from a preparation, and its solve placed with it.
   */
  export interface IPlaced {
    /*
     * The placed authoring.
     */
    posture: IAutoMovieMotionHumanPosture;

    /*
     * The preparation's source.
     */
    source: ISource;

    /*
     * The placed posture's solve: the source's solve moved with the posture
     * where the source is placeable, the posture's own solve otherwise.
     * Returns: A fresh solve.
     */
    fit(): IAutoMovieMotionHumanResolveHumanPosture.ISeeded;
  }

  /*
   * Solve authoring at this explicit preparation boundary. The authoring is a
   * value: the caller does not change it once it is prepared, so the
   * preparation keeps it as given, and its public pose is the solve's own,
   * equally a value.
   * Parameter body: The performer's body.
   * Parameter posture: The authoring.
   * Parameter policy: The limb fits' solver policy: a free curve's target is
   * solved by the continuous one; ordinary when absent.
   * Parameter near: Each limb's nearby fit to continue; none when absent.
   * Parameter resolution: Optional FK reader or getter of the same evaluation.
   * Returns: The preparation.
   */
  export function prepare(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    policy: IHumanPostureRoute["policy"] = "ordinary",
    near: IAutoMovieMotionHumanResolveHumanPosture.INear = {},
    resolution?: IAutoMoviePoseResolution.ISource,
  ): IPrepared {
    const solved: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
      fitHumanPosture(
        body,
        assembleHumanPosture(body, posture),
        near,
        resolution,
        undefined,
        { assembled: true, policy },
      );
    return {
      pose: solved.pose,
      source: {
        body,
        raw: posture,
        solved,
        placeable: HumanPostureRaw.eligible(posture),
      },
    };
  }

  /*
   * Snapshot a placeable preparation's canonical source facts: its joints'
   * clinical values in order and its demanded bones.
   */
  export function source(
    prepared: IPrepared,
    requested: ReadonlySet<AutoMovieHumanoidBone>,
    resolution?: IAutoMoviePoseResolution.ISource,
  ): IObservation | undefined {
    const fixed: ISource = prepared.source;
    if (!fixed.placeable) return undefined;
    const names: AutoMovieHumanoidBone[] = new Array<AutoMovieHumanoidBone>(
      fixed.solved.pose.joints.length,
    );
    const values: (number | null)[] = new Array<number | null>(
      3 * names.length,
    );
    for (let i: number = 0; i < names.length; ++i) {
      const joint: IAutoMoviePose["joints"][number] =
        fixed.solved.pose.joints[i]!;
      names[i] = joint.bone;
      values[3 * i] = joint.flexion;
      values[3 * i + 1] = joint.abduction;
      values[3 * i + 2] = joint.twist;
    }
    return {
      names,
      values,
      bones: fixed.body.poseResolution.resolveMap(
        fixed.solved.pose,
        resolution === undefined
          ? undefined
          : readHumanPoseResolution(resolution),
        requested,
      ),
    };
  }

  /*
   * Independent observations of one canonical preparation source.
   */
  export interface IObservation {
    /*
     * Canonical bone at each flat clinical slot, in the source joint order.
     */
    names: readonly AutoMovieHumanoidBone[];
    /*
     * Three exact nullable clinical-degree coordinates per ordered bone.
     */
    values: readonly (number | null)[];
    /*
     * Fresh demanded FK under this preparation's canonical rig and pose.
     */
    bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>;
  }

  /*
   * Observe a preparation's solve through FK without exposing its pose; a
   * foreign reader or an unplaceable source reads the authoring's ordinary cold
   * resolution.
   */
  export function bones(
    prepared: IPrepared,
    requested?: ReadonlySet<AutoMovieHumanoidBone>,
    source?: IAutoMoviePoseResolution.ISource,
  ): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> {
    const fixed: ISource = prepared.source;
    const resolution: IAutoMoviePoseResolution.Getter =
      prepareHumanPoseResolution(source);
    const pose: IAutoMoviePose = fixed.placeable
      ? fixed.solved.pose
      : resolveHumanPosture(
          fixed.body,
          fixed.raw,
          undefined,
          undefined,
          resolution,
        ).pose;
    return poseBones(fixed.body, pose, resolution(), requested);
  }

  /*
   * Place a prepared solve at a world-metre centre of mass.
   */
  export function placed(
    prepared: IPrepared,
    model: IAutoMovieResolveCenterOfMass.IModel,
    requested: ReadonlySet<AutoMovieHumanoidBone>,
    centre: IAutoMovieVector3,
    resolution?: IAutoMoviePoseResolution.ISource,
  ): IPlaced {
    const com: IAutoMovieVector3 = AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPlace(
      model,
      bones(prepared, requested, resolution),
    );
    const raw: IAutoMovieMotionHumanPosture = prepared.source.raw;
    return translated(prepared, {
      x: centre.x - (com.x - raw.root.x),
      y: centre.y - (com.y - raw.root.y),
      z: centre.z - (com.z - raw.root.z),
    });
  }

  /*
   * Translate the raw root and world demands by one world-metre displacement.
   * Attached goals and external colliders keep their own frames.
   */
  export function translated(
    prepared: IPrepared,
    root: IAutoMovieVector3,
  ): IPlaced {
    return placedAt(prepared.source, HumanPostureRaw.translated(prepared.source.raw, root));
  }

  /*
   * Carry a placed solve through a numeric rigid turn: the posture takes the
   * rotation, and its solve the turned root.
   */
  export function turned(
    placed: IPlaced,
    rotation: IAutoMovieHumanPostureRotation,
  ): IPlaced {
    const posture: IAutoMovieMotionHumanPosture = {
      ...placed.posture,
      rotation,
    };
    const source: ISource = placed.source;
    return {
      posture,
      source,
      fit: (): IAutoMovieMotionHumanResolveHumanPosture.ISeeded => {
        if (!source.placeable)
          return resolveHumanPosture(source.body, posture);
        const out: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
          placed.fit();
        if (out.pose.root === null)
          return resolveHumanPosture(source.body, posture);
        const turn: IAutoMovieMotionHumanTurnHumanPosture.ITurned =
          turnHumanPosture(posture);
        return {
          ...out,
          pose: {
            ...out.pose,
            root: {
              ...out.pose.root,
              translation: turn.position,
              rotation: turn.rotation,
            },
          },
        };
      },
    };
  }

  /*
   * A placed posture as the articulation its solve reached: the placed root,
   * heading and turn, every bone at the solve's clinical angles and no goal, so
   * a reader evaluates it by forward kinematics alone instead of solving the
   * placed goals again. A neutral (null) coordinate reads as zero.
   * Parameter placed: The placed posture and its solve.
   * Returns: A fresh joints-only posture.
   */
  export function articulated(placed: IPlaced): IAutoMovieMotionHumanPosture {
    const solved: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
      placed.fit();
    const joints: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const joint of solved.pose.joints)
      joints[joint.bone] = [
        joint.flexion ?? 0,
        joint.abduction ?? 0,
        joint.twist ?? 0,
      ];
    const posture: IAutoMovieMotionHumanPosture = placed.posture;
    return {
      root: { ...posture.root },
      yaw: posture.yaw,
      pitch: posture.pitch,
      roll: posture.roll,
      joints,
      limbs: {},
      ...(posture.rotation === undefined ? {} : { rotation: posture.rotation }),
    };
  }

  /*
   * Construct a fresh rigid placement of a prepared joint-only shape.
   */
  export function rigid(
    prepared: IPrepared,
    root: IAutoMovieVector3,
    yaw: number,
    pitch: number,
    roll: number,
  ): IPlaced {
    const placed: IPlaced | undefined = tryRigid(
      prepared,
      root,
      yaw,
      pitch,
      roll,
    );
    if (placed === undefined)
      throw new Error(
        "Rigid posture placement requires a placeable joint-only source",
      );
    return placed;
  }

  /*
   * Construct the same rigid shape, declining a source that is not placeable or
   * has limb goals.
   */
  export function tryRigid(
    prepared: IPrepared,
    root: IAutoMovieVector3,
    yaw: number,
    pitch: number,
    roll: number,
  ): IPlaced | undefined {
    const source: ISource = prepared.source;
    if (!source.placeable || Object.keys(source.raw.limbs).length !== 0)
      return undefined;
    const raw: IAutoMovieMotionHumanPosture = HumanPostureRaw.translated(source.raw, root);
    raw.yaw = yaw;
    raw.pitch = pitch;
    raw.roll = roll;
    return placedAt(source, raw);
  }
}

/*
 * A posture placed from a source, and its solve: the source's solve with the
 * placed root, read when asked, or the posture's ordinary solve where the
 * source is not placeable.
 */
function placedAt(
  source: HumanPosturePreparation.ISource,
  posture: IAutoMovieMotionHumanPosture,
): HumanPosturePreparation.IPlaced {
  return {
    posture,
    source,
    fit: (): IAutoMovieMotionHumanResolveHumanPosture.ISeeded => {
      if (!source.placeable)
        return resolveHumanPosture(source.body, posture);
      const solved: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
        source.solved;
      if (solved.pose.root === null)
        return resolveHumanPosture(source.body, posture);
      return {
        ...solved,
        pose: {
          ...solved.pose,
          root: {
            ...solved.pose.root,
            translation: { ...posture.root },
            rotation:
              Object.keys(source.raw.limbs).length === 0
                ? humanPostureHeading(posture)
                : solved.pose.root.rotation,
          },
        },
      };
    },
  };
}
