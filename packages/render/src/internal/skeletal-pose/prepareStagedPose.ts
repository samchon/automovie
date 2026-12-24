import {
  AutoMovieGeometryDefaultJointAxes,
  AutoMovieGeometryKinematicsJointRotation,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieHelperPose,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedJointAngles,
  IAutoMovieResolvedRig,
  IAutoMovieRestFrame,
  IAutoMovieRigidTransform,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import type { IStagedHelpers } from "./IStagedHelpers";
import type { IStagedJoint } from "./IStagedJoint";
import type { IStagedPose } from "./IStagedPose";
import { prepareStagedAngles } from "./prepareStagedAngles";
import { stagedLinkFrames } from "./stagedLinkFrames";

/**
 * Prepare the pose that the contacts and correctives of a skin read, from the
 * values of a rig.
 *
 * A bone that no joint moves rides the nearest link above it.
 *
 * @param rest The bones of the model at rest, in its own axes.
 * @param linkOf Number of the link that carries a bone.
 * @param rests What the rest of a joint is in clinical angles, by its id.
 * @param helped The helpers that are no link of the rig, or `null` without any.
 */
export function prepareStagedPose({ rig, skeleton, rest, linkOf, joints, rests, helped }: {
  readonly rig: IAutoMovieResolvedRig;
  readonly skeleton: Pick<IAutoMovieSkeleton, "id" | "bones" | "helpers">;
  readonly rest: readonly IAutoMovieResolvedBone[];
  readonly linkOf: (bone: string) => number;
  readonly joints: readonly IStagedJoint[];
  readonly rests: Readonly<Record<string, IAutoMovieRestFrame | undefined>>;
  readonly helped: IStagedHelpers | null;
}): (values: Float64Array) => IStagedPose {
  const numbers: ReadonlyMap<string, number> = new Map(
    rig.links.map(({ id }, i): [string, number] => [id, i]),
  );
  const parents: ReadonlyMap<string, string | null> = new Map(
    skeleton.bones.map(({ bone, parent }): [string, string | null] => [
      bone,
      parent,
    ]),
  );
  const standing: ReadonlyMap<string, IAutoMovieRigidTransform> = new Map(rest.map((
    { bone, worldPosition, worldRotation },
  ): [string, IAutoMovieRigidTransform] =>
    [bone, { position: worldPosition, rotation: worldRotation }]));
  const root: IAutoMovieRigidTransform = standing.get(rig.links[0]!.id) ??
    { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() };
  const still: Float64Array = stagedLinkFrames(rig, root);

  const bones = rest.map(({ bone }) => {
    const link: number = linkOf(bone);
    const parent: string | null = parents.get(bone) ?? null;
    return {
      bone,
      link,
      parent: rest.findIndex((other): boolean => other.bone === parent),
      offset: AutoMovieGeometryRigidTransform.prepareRelative(frameOf(still, link))(
        standing.get(bone)!,
      ),
    };
  });
  const turns: readonly (readonly [bone: string, read: (
    frames: Float64Array,
  ) => IAutoMovieResolvedJointAngles])[] = joints.flatMap((joint) => {
    const read: ReturnType<typeof prepareStagedAngles> = prepareStagedAngles(
      rig,
      joint,
      rests[joint.id],
    );
    return read ? [[joint.id, read] as const] : [];
  });
  const helpers = (skeleton.helpers ?? []).flatMap((helper) => {
    const link: number | undefined = numbers.get(helper.bone);
    if (link === undefined) return [];
    const { translation, rotation } = helper.rest;
    return [
      {
        bone: helper.bone,
        link,
        parent: helper.parent,
        translation,
        back: AutoMovieGeometryQuaternion.inverse(rotation),
        read: AutoMovieGeometryKinematicsJointRotation.prepareDecomposeJointRotation(
          helper.axes ?? AutoMovieGeometryDefaultJointAxes,
        ),
      },
    ];
  });

  return (values): IStagedPose => {
    const frames: Float64Array = stagedLinkFrames(rig, root, values);
    const placed: readonly IAutoMovieRigidTransform[] = bones.map(
      ({ link, offset }): IAutoMovieRigidTransform =>
        AutoMovieGeometryRigidTransform.prepareCompose(frameOf(frames, link))(
          offset,
        ),
    );
    const byId: Map<string, IAutoMovieRigidTransform> = new Map(
      bones.map(({ bone }, i): [string, IAutoMovieRigidTransform] => [
        bone,
        placed[i]!,
      ]),
    );
    const pose: IAutoMoviePose = {
      skeleton: skeleton.id, root: null,
      joints: turns.map(([bone, read]): IAutoMovieJointPose => ({ bone, ...read(frames) })),
      helpers: helpers.map((
        { bone, link, parent, translation, back, read },
      ): IAutoMovieHelperPose => {
        const frame: IAutoMovieRigidTransform = frameOf(frames, link);
        byId.set(bone, frame);
        // A parent stands before its children in the list of helpers.
        const { position, rotation }: IAutoMovieRigidTransform =
          AutoMovieGeometryRigidTransform.prepareRelative(byId.get(parent) ?? root)(frame);
        return {
          bone, ...read(AutoMovieGeometryQuaternion.multiply(back, rotation)),
          translation: { x: position.x - translation.x, y: position.y - translation.y, z: position.z - translation.z },
        };
      }),
    };
    return {
      pose: helped ? helped.complete(pose, values) : pose,
      bones: bones.map(({ bone, parent }, i): IAutoMovieResolvedBone => {
        const { position, rotation }: IAutoMovieRigidTransform = placed[i]!;
        const local: IAutoMovieQuaternion = parent === -1 ? rotation :
          AutoMovieGeometryQuaternion.multiply(AutoMovieGeometryQuaternion.inverse(placed[parent]!.rotation), rotation);
        return { bone, localRotation: local, worldPosition: position, worldRotation: rotation };
      }),
    };
  };
}

function frameOf(frames: Float64Array, link: number): IAutoMovieRigidTransform {
  const [x, y, z, qx, qy, qz, qw]: Float64Array = frames.subarray(
    7 * link,
    7 * link + 7,
  );
  return {
    position: { x: x!, y: y!, z: z! },
    rotation: { x: qx!, y: qy!, z: qz!, w: qw! },
  };
}
