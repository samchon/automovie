import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionChain,
  AutoMovieEngineMotionKeyCurve,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieArticulatedRig,
  IAutoMovieEffector,
  IAutoMovieEntity,
  IAutoMovieMotionChain,
  IAutoMovieMotionLeggedFailure,
  IAutoMovieMotionPose,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { leggedArticulation } from "./leggedArticulation";
import { leggedPose } from "./leggedPose";

export interface IPostureFoot<Effector extends string, Link extends string> {
  id: Effector;
  effector: IAutoMovieEffector<Link>;
  pair: "fore" | "hind";
  side: "left" | "right";
}

export interface IPosturePlacedFoot<Effector extends string, Link extends string>
  extends IPostureFoot<Effector, Link> {
  position: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
}

export interface IPostureFootKey<Effector extends string, Link extends string> {
  time: number;
  type: "pass" | "stop";
  pose: IAutoMovieMotionPose<Link>;
  frame: IAutoMovieEntity.IPosed<Link, string>;
  planted: readonly Effector[] | undefined;
  seated: boolean;
}

interface ILimbKey {
  time: number;
  type: "pass" | "stop";
  tip: IAutoMovieRigidTransform;
  rotations: readonly IAutoMovieQuaternion[];
  distal: IAutoMovieQuaternion | undefined;
  seated: boolean;
}

interface IPostureLimb<Link extends string> {
  id: string;
  parent: Link;
  links: readonly Link[];
  keys: readonly ILimbKey[];
  close: ReturnType<typeof leggedArticulation.prepareClose>;
  bend: PostureBend | null;
}

/** Fit every supported limb key before preparing its playback. */
export function prepareLeggedPostureLimb<
  Effector extends string,
  Link extends string,
>(
  plant: IPosturePlacedFoot<Effector, Link>,
  bones: Partial<Record<Link, IAutoMovieArticulatedRig.IBone<Link>>>,
  entity: IAutoMovieEntity.IPrepared<Link, string>,
  keys: readonly IPostureFootKey<Effector, Link>[],
): IPostureLimb<Link> | IAutoMovieMotionLeggedFailure {
  const links: readonly Link[] = [...plant.effector.chain];
  const parent: Link | null = bones[links[0]!]!.parent;
  if (links.length < 3 || links.length > 5 || parent === null)
    return refuseLeggedPosture(
      "entity.effectors",
      plant.id,
      "Bind the foot to three to five links with a parent.",
    );
  const chain: IAutoMovieMotionChain.ILink[] = [];
  for (const id of links) {
    const bone: IAutoMovieArticulatedRig.IBone<Link> = bones[id]!;
    if (
      bone.joint.type !== "spherical" ||
      bone.joint.limit.type !== "free" ||
      (bone.joint.locked?.length ?? 0) > 0
    )
      return refuseLeggedPosture(
        "entity.rig",
        id,
        "Use freely turning spherical joints in the planted chain.",
      );
    chain.push({
      link: id,
      rest: { position: bone.rest.translation, rotation: bone.rest.rotation },
      axes: bone.joint.axes,
      limit: bone.joint.limit,
    });
  }
  const side: IAutoMovieVector3 | null = leggedArticulation.side(chain);
  if (side === null)
    return refuseLeggedPosture(
      "entity.effectors", plant.id, "Give the planted chain a bent rest plane.",
    );
  const close: ReturnType<typeof leggedArticulation.prepareClose> =
    leggedArticulation.prepareClose(chain, side);
  const bend: PostureBend | null = plant.pair === "hind" && keys.some(
    (key: IPostureFootKey<Effector, Link>): boolean => key.seated,
  ) ? prepareBend(side, plant.side) : null;
  const point: IAutoMovieVector3 = plant.effector.contact.position;
  const tipLink: Link = plant.effector.link;
  const distalLink: Link | undefined = bend === null || links.length === 3
    ? undefined
    : links[links.length - 2];
  const demand: Link[] = distalLink === undefined ? [tipLink] : [tipLink, distalLink];
  const placedLinks: (
    pose: IAutoMovieMotionPose<Link>,
  ) => Readonly<Partial<Record<Link, IAutoMovieRigidTransform>>> =
    entity.links?.(demand) ??
    ((pose: IAutoMovieMotionPose<Link>) => entity.pose(pose).links);
  const tip: IAutoMovieRigidTransform = {
    position: AutoMovieEngineVector3.subtract(
      plant.position,
      AutoMovieEngineQuaternion.rotateVector(plant.rotation, point),
    ),
    rotation: plant.rotation,
  };
  try {
    const reach: ReturnType<typeof AutoMovieEngineMotionChain.prepareReach> =
      AutoMovieEngineMotionChain.prepareReach({
        chain, point, solver: leggedPose.SOLVER,
      });
    const fitted: ILimbKey[] = [];
    for (const [i, key] of keys.entries()) {
      const base: IAutoMovieQuaternion[] = links.map(
        (link: Link): IAutoMovieQuaternion => key.pose.links[link] ?? IDENTITY,
      );
      const { type, time, seated } = key;
      if (key.planted !== undefined && !key.planted.includes(plant.id)) {
        fitted.push({
          type,
          time,
          tip: key.frame.links[tipLink],
          rotations: base,
          distal: distalLink === undefined ? undefined : key.frame.links[distalLink]!.rotation,
          seated,
        });
        continue;
      }
      const carrier: IAutoMovieRigidTransform = key.frame.links[parent];
      const direction: IAutoMovieVector3 | undefined = bend?.(carrier, seated ? 1 : 0);
      const rotations: IAutoMovieQuaternion[] = close(
        carrier,
        reach({
          base,
          parent: carrier,
          target: plant.position,
          rotation: plant.rotation,
        }).rotations,
        tip.position,
        tip.rotation,
        direction === undefined ? undefined : { bend: direction, distal: undefined },
      );
      const placed: Partial<Record<Link, IAutoMovieQuaternion>> = { ...key.pose.links };
      for (const [slot, link] of links.entries()) placed[link] = rotations[slot]!;
      const measured: Readonly<Partial<Record<Link, IAutoMovieRigidTransform>>> =
        placedLinks({ ...key.pose, links: placed });
      const actual: IAutoMovieRigidTransform = measured[tipLink]!;
      const contact: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        actual.position,
        AutoMovieEngineQuaternion.rotateVector(actual.rotation, point),
      );
      const miss: number = AutoMovieEngineVector3.distance(contact, plant.position);
      if (miss > AutoMovieEngineFilmTolerance.RIGID)
        return refuseLeggedPosture(
          `keys[${i}].planted`,
          plant.id,
          "Place the body where the limb can reach its plant.",
          `The foot misses its ground position by ${miss} m.`,
        );
      fitted.push({
        type,
        time,
        tip,
        rotations,
        distal: distalLink === undefined ? undefined : measured[distalLink]!.rotation,
        seated,
      });
    }
    return { id: plant.id, links, parent, keys: fitted, close, bend };
  } catch (error) {
    return refuseLeggedPosture(
      "entity.effectors", plant.id, "Give a nondegenerate limb chain.", String(error),
    );
  }
}

export interface IPostureLimbReader<Link extends string> {
  parent: Link;
  place(
    t: number,
    parent: IAutoMovieRigidTransform,
    pose: Partial<Record<Link, IAutoMovieQuaternion>>,
  ): void;
}

/** Compile joint guides and tip paths once for the analytic limb reader. */
export function prepareLeggedPostureLimbCurves<Link extends string>(
  limb: IPostureLimb<Link>,
): IPostureLimbReader<Link> | IAutoMovieMotionLeggedFailure {
  const { keys, links, parent, close, bend } = limb;
  const position = AutoMovieEngineMotionKeyCurve.prepareVector(keys.map(
    (key: ILimbKey): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
      time: key.time, type: key.type, value: key.tip.position,
    }),
  ));
  const orientation = AutoMovieEngineMotionKeyCurve.prepareRotation(keys.map(
    (key: ILimbKey): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
      time: key.time, type: key.type, value: key.tip.rotation,
    }),
  ));
  if (!position.success || !orientation.success)
    return refuseLeggedPosture(
      "keys", limb.id, "Give finite leg goals over strictly increasing seconds.",
    );
  const tipPosition: (t: number) => IAutoMovieVector3 = position.value.at;
  const tipRotation: (t: number) => IAutoMovieQuaternion = orientation.value.at;
  // The cannon fixes the hock's offset from the planted paw. Its own local
  // curve would also inherit both changing proximal turns, which can carry
  // the hock and the tibia's lower rim below the ground during the rise.
  let distalAt: ((t: number) => IAutoMovieQuaternion) | undefined;
  if (keys[0]!.distal !== undefined) {
    const distal = AutoMovieEngineMotionKeyCurve.prepareRotation(keys.map(
      (key: ILimbKey): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
        time: key.time, type: key.type, value: key.distal!,
      }),
    ));
    if (!distal.success)
      return refuseLeggedPosture("keys", limb.id, "Give the hock compatible world attitudes.");
    distalAt = distal.value.at;
  }
  let bendAt: ((t: number) => number) | undefined;
  if (bend !== null) {
    const weight = AutoMovieEngineMotionKeyCurve.prepare(keys.map(
      (key: ILimbKey): AutoMovieEngineMotionKeyCurve.IKey => ({
        time: key.time, type: key.type, value: key.seated ? 1 : 0,
      }),
    ));
    if (!weight.success)
      return refuseLeggedPosture("keys", limb.id, "Give ordered seated bend keys.");
    bendAt = weight.value.at;
  }
  const rotations: ((t: number) => IAutoMovieQuaternion)[] = [];
  for (let slot: number = 0; slot < links.length; ++slot) {
    const guide = AutoMovieEngineMotionKeyCurve.prepareRotation(keys.map(
      (key: ILimbKey): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
        time: key.time, type: key.type, value: key.rotations[slot]!,
      }),
    ));
    if (!guide.success)
      return refuseLeggedPosture("keys", limb.id, "Give the limb compatible quaternion keys.");
    rotations.push(guide.value.at);
  }
  return {
    parent,
    place(
      t: number,
      carrier: IAutoMovieRigidTransform,
      pose: Partial<Record<Link, IAutoMovieQuaternion>>,
    ): void {
      const placed: readonly IAutoMovieQuaternion[] = close(
        carrier,
        rotations.map((read: (t: number) => IAutoMovieQuaternion): IAutoMovieQuaternion => read(t)),
        tipPosition(t),
        tipRotation(t),
        bend === null ? undefined : {
          bend: bend(carrier, bendAt!(t)),
          distal: distalAt?.(t),
        },
      );
      for (const [slot, link] of links.entries()) pose[link] = placed[slot]!;
    },
  };
}

type PostureBend = (
  carrier: IAutoMovieRigidTransform,
  weight: number,
) => IAutoMovieVector3 | undefined;

/**
 * Select the raised knee branch when the hind limb folds under the haunches.
 * Ozz Animation's two-bone IK accepts a pole independent of the parent frame
 * (744eb9d, samples/two_bone_ik/sample_two_bone_ik.cc). Pass the pole outward
 * during the transition so it does not cross the sagittal reach line when the
 * standing and seated directions project to opposite sides of that line.
 */
function prepareBend(
  neutral: IAutoMovieVector3,
  side: "left" | "right",
): PostureBend {
  const outward: number = side === "left" ? 1 : -1;
  const departure: number = Math.sin(
    (AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * Math.PI) / 180,
  );
  return (carrier: IAutoMovieRigidTransform, weight: number): IAutoMovieVector3 | undefined => {
    if (weight <= 0) return undefined;
    const standing: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      carrier.rotation, neutral,
    );
    return {
      x: standing.x * (1 - weight) + outward * (Math.sin(Math.PI * weight) + weight * departure),
      y: standing.y * (1 - weight) + weight,
      z: standing.z * (1 - weight),
    };
  };
}

export function refuseLeggedPosture(
  axis: string,
  value: unknown,
  fix: string,
  reason: string = fix,
): IAutoMovieMotionLeggedFailure {
  return { success: false, axis, value, feasible: null, reason, fix };
}

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
