import { AutoMovieGeometrySkeletonBonesOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieResolvedBone,
  IAutoMovieSimulateWearableSoftBody,
  IAutoMovieSoftAnchor,
  IAutoMovieSoftAnchorBinding,
  IAutoMovieSoftBodyBoundarySample,
  IAutoMovieSoftBodyResolvedAnchor,
  IAutoMovieSoftBodyResolvedCapsule,
  IAutoMovieSoftBodyState,
  IAutoMovieSoftCollider,
  IAutoMovieSoftColliderBodyCapsule,
  IAutoMovieSoftNodeTransform,
  IAutoMovieSoftSkin,
  IAutoMovieWearableSoftActorPose,
  IAutoMovieWearableSoftFrame,
  IAutoMovieWearableSoftResult,
} from "@automovie/interface";

import {
  prepareSimulateSoftBodyWithBoundaries,
} from "../soft-body-boundary/prepareSimulateSoftBodyWithBoundaries";
import type { ISoftWearableActor } from "./ISoftWearableActor";
import type { ISoftWearableFrame } from "./ISoftWearableFrame";
import { admitSoftWearablePlace } from "./admitSoftWearablePlace";
import { assertSoftWearableAdmission } from "./assertSoftWearableAdmission";
import { prepareSoftWearableAnchor } from "./prepareSoftWearableAnchor";
import { prepareSoftWearableCapsule } from "./prepareSoftWearableCapsule";
import { prepareSoftWearableRecords } from "./prepareSoftWearableRecords";
import { prepareSoftWearableSkinPose } from "./prepareSoftWearableSkinPose";
import { softWearableWeightedBones } from "./softWearableWeightedBones";

const BONE_INDEX = AutoMovieGeometrySkeletonBonesOperations.BONE_INDEX;

/**
 * Prepare the resolution of admitted node/bone moving anchors, body capsules
 * and the skin actor's bones from complete absolute primary-motion snapshots,
 * and the replay of cloth over them. A frame object already resolved at its
 * step is not read again, so pass a new object for a revised frame. This
 * exported resolver currently has portable test consumers and no
 * production/viewer live host.
 */
export function prepareSimulateAutoMovieWearableSoftBody(
  props: Omit<IAutoMovieSimulateWearableSoftBody.IProps, "step" | "frames">,
): (
  moment: Pick<
    IAutoMovieSimulateWearableSoftBody.IProps,
    "step" | "frames"
  >,
) => IAutoMovieWearableSoftResult {
  assertSoftWearableAdmission(props.subjectIndex, props.maxSubjects);
  const movingAnchors: IAutoMovieSoftAnchor[] = props.domain.anchors.filter(
    (anchor: IAutoMovieSoftAnchor): boolean => anchor.binding !== undefined,
  );
  const bodyCapsules: IAutoMovieSoftColliderBodyCapsule[] =
    props.domain.colliders.flatMap(
      (
        collider: IAutoMovieSoftCollider,
      ): IAutoMovieSoftColliderBodyCapsule[] =>
        collider.kind === "body-capsule" ? [collider] : [],
    );
  const skin: IAutoMovieSoftSkin | null = props.domain.skin ?? null;
  const skinBones: AutoMovieHumanoidBone[] =
    skin === null ? [] : softWearableWeightedBones(skin.particles);
  const unmoved: boolean =
    movingAnchors.length === 0 && bodyCapsules.length === 0 && skin === null;

  const nodes: string[] = [];
  const actors: string[] = [];
  const anchors: ReturnType<typeof prepareSoftWearableAnchor>[] = movingAnchors.map(
    (
      anchor: IAutoMovieSoftAnchor,
    ): ReturnType<typeof prepareSoftWearableAnchor> => {
      const binding: IAutoMovieSoftAnchorBinding = anchor.binding!;
      // A wearable frame places whole nodes and bones, never a prop's own sites.
      if (binding.kind === "site")
        throw new Error(
          `wearable soft anchor "${anchor.id}" is bound to site "${binding.site}" of prop "${binding.prop}", which no wearable frame carries`,
        );
      const place: number = binding.kind === "node"
        ? admitSoftWearablePlace(nodes, binding.node)
        : admitSoftWearablePlace(actors, binding.actor);
      return prepareSoftWearableAnchor({ ...anchor, binding }, place);
    },
  );
  const capsules: ReturnType<typeof prepareSoftWearableCapsule>[] = bodyCapsules.map(
    (
      collider: IAutoMovieSoftColliderBodyCapsule,
    ): ReturnType<typeof prepareSoftWearableCapsule> =>
      prepareSoftWearableCapsule(
        collider,
        admitSoftWearablePlace(actors, collider.actor),
      ),
  );
  const skinPose: ReturnType<typeof prepareSoftWearableSkinPose> | null =
    skin === null
      ? null
      : prepareSoftWearableSkinPose(
          skin.actor,
          skinBones,
          admitSoftWearablePlace(actors, skin.actor),
        );
  const bindNodes: ReturnType<
    typeof prepareSoftWearableRecords<IAutoMovieSoftNodeTransform>
  > = prepareSoftWearableRecords(
    nodes,
    "node",
    (node: IAutoMovieSoftNodeTransform): string => node.node,
  );
  const bindActors: ReturnType<
    typeof prepareSoftWearableRecords<IAutoMovieWearableSoftActorPose>
  > = prepareSoftWearableRecords(
    actors,
    "actor",
    (actor: IAutoMovieWearableSoftActorPose): string => actor.actor,
  );
  const simulate: (
    step: number,
    boundaries: readonly IAutoMovieSoftBodyBoundarySample[],
  ) => IAutoMovieSoftBodyState = prepareSimulateSoftBodyWithBoundaries(
    props.domain,
    props.state ?? null,
  );
  // Each step's last frame and what it resolved to. The replay solves again
  // only from the first step whose sample is another object.
  const resolved: {
    frame: IAutoMovieWearableSoftFrame;
    boundary: IAutoMovieSoftBodyBoundarySample;
  }[] = [];
  return (
    moment: Pick<
      IAutoMovieSimulateWearableSoftBody.IProps,
      "step" | "frames"
    >,
  ): IAutoMovieWearableSoftResult => {
    const { step, frames }: typeof moment = moment;
    if (step < 0)
      throw new Error("wearable soft step must be a non-negative integer");
    if (frames.length !== step + 1)
      throw new Error(
        `wearable soft solve needs primary-motion frames 0 through ${step}`,
      );
    if (unmoved)
      throw new Error(
        `soft body "${props.domain.id}" declares no moving boundary; use the static solver`,
      );
    const boundaries: IAutoMovieSoftBodyBoundarySample[] = frames.map(
      (
        frame: IAutoMovieWearableSoftFrame,
        index: number,
      ): IAutoMovieSoftBodyBoundarySample => {
        if (resolved[index]?.frame === frame) return resolved[index].boundary;
        if (frame.step !== index)
          throw new Error(
            `wearable soft frame[${index}] must name absolute step ${index}`,
          );
        const supplied: ISoftWearableFrame = {
          nodes: bindNodes(frame.nodes, index),
          actors: bindActors(frame.actors, index).map(
            (
              actor: IAutoMovieWearableSoftActorPose | undefined,
            ): ISoftWearableActor | undefined => {
            if (actor === undefined) return undefined;
            const records: (IAutoMovieResolvedBone | undefined)[] = [];
            const repeated: boolean[] = [];
            for (const bone of actor.bones) {
              const place: number = BONE_INDEX[bone.bone];
              repeated[place] ||= records[place] !== undefined;
              records[place] = bone;
            }
            return { records, repeated };
          }),
        };
        const boundary: IAutoMovieSoftBodyBoundarySample = {
          step: index,
          anchors: anchors.map(
            (
              read: (
                frame: ISoftWearableFrame,
                step: number,
              ) => IAutoMovieSoftBodyResolvedAnchor,
            ): IAutoMovieSoftBodyResolvedAnchor => read(supplied, index),
          ),
          capsules: capsules.map(
            (
              read: (
                frame: ISoftWearableFrame,
                step: number,
              ) => IAutoMovieSoftBodyResolvedCapsule,
            ): IAutoMovieSoftBodyResolvedCapsule => read(supplied, index),
          ),
          ...(skinPose === null
            ? {}
            : { bones: skinPose(supplied, index) }),
        };
        resolved[index] = { frame, boundary };
        return boundary;
      },
    );
    return {
      state: simulate(step, boundaries),
      budget: {
        subjectIndex: props.subjectIndex,
        maxSubjects: props.maxSubjects,
        anchorsPerStep: movingAnchors.length,
        capsulesPerStep: bodyCapsules.length,
        bonesPerStep: skinBones.length,
        boundaryRecords:
          boundaries.length *
          (movingAnchors.length + bodyCapsules.length + skinBones.length),
      },
    };
  };
}
