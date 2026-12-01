import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanInteractionMesh,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { HUMAN_HOLD_MESH_LIMBS } from "./HUMAN_HOLD_MESH_LIMBS";
import { humanInteractionMeshAdapt } from "./HumanInteractionMesh";

/*
 * Adapt a key pose to a pair of bodies.
 * Parameter key: The two key bodies, in mesh order.
 * Parameter to: The two target bodies, in the same order.
 * Parameter contacts: The pose's contacts, joints the key pose has.
 * Returns: Each target body's adapted pose, in the key pose's frame.
 */
export function prepareHumanHoldMeshAdapt(
  to: readonly [IAutoMovieMotionHumanBody, IAutoMovieMotionHumanBody],
  contacts: readonly IAutoMovieMotionHumanMeeting.IMeshContact[],
): (
  key: readonly [
    IAutoMovieMotionHumanMeeting.IMeshKey,
    IAutoMovieMotionHumanMeeting.IMeshKey,
  ],
) => [
  IAutoMovieMotionHumanMeeting.IMeshRole,
  IAutoMovieMotionHumanMeeting.IMeshRole,
] {
  const links: readonly (readonly ILink[])[] = to.map(
    (body: IAutoMovieMotionHumanBody): readonly ILink[] =>
      body.skeleton.bones.flatMap((bone): ILink[] => {
        if (bone.parent === null) return [];
        const from: number = AutoMovieEngineBoneIndex[bone.bone];
        const to: number = AutoMovieEngineBoneIndex[bone.parent];
        return [
          {
            from,
            to,
            length: AutoMovieEngineVector3.length(
              AutoMovieEngineVector3.subtract(body.rest[from]!, body.rest[to]!),
            ),
          },
        ];
      }),
  );
  return (
    key: readonly [
      IAutoMovieMotionHumanMeeting.IMeshKey,
      IAutoMovieMotionHumanMeeting.IMeshKey,
    ],
  ): [
    IAutoMovieMotionHumanMeeting.IMeshRole,
    IAutoMovieMotionHumanMeeting.IMeshRole,
  ] => {
  const points: IAutoMovieVector3[] = [];
  // Each side's joints' places among the points, by the bone's index.
  const index: [(number | undefined)[], (number | undefined)[]] = [[], []];
  key.forEach(
    (k: IAutoMovieMotionHumanMeeting.IMeshKey, side: number): void => {
      for (const { bone } of k.body.skeleton.bones) {
        const resolved: IAutoMovieResolvedBone | undefined =
          k.bones[AutoMovieEngineBoneIndex[bone]];
        if (resolved === undefined) continue;
        index[side]![AutoMovieEngineBoneIndex[bone]] = points.length;
        points.push(resolved.worldPosition);
      }
    },
  );
  function at(side: Side, bone: AutoMovieHumanoidBone): number {
    return index[side][AutoMovieEngineBoneIndex[bone]]!;
  }
  const bones: IAutoMovieMotionHumanInteractionMesh.IBone[] = [];
  links.forEach((own: readonly ILink[], side: number): void => {
    for (const { from, to: parent, length } of own) {
      const a: number | undefined = index[side]![from];
      const b: number | undefined = index[side]![parent];
      if (a !== undefined && b !== undefined)
        bones.push({ from: a, to: b, length });
    }
  });
  const result: IAutoMovieMotionHumanInteractionMesh.IResult =
    humanInteractionMeshAdapt({
      reference: points,
      bones,
      contacts: contacts.map(
        (
          c: IAutoMovieMotionHumanMeeting.IMeshContact,
        ): IAutoMovieMotionHumanInteractionMesh.IContact => ({
          a: at(0, c.a),
          b: at(1, c.b),
          offset: AutoMovieEngineVector3.subtract(
            points[at(0, c.a)]!,
            points[at(1, c.b)]!,
          ),
        }),
      ),
    });
  function adapted(side: Side): IAutoMovieMotionHumanMeeting.IMeshRole {
    const joints: (IAutoMovieVector3 | undefined)[] = [];
    for (const { bone } of key[side].body.skeleton.bones)
      if (key[side].bones[AutoMovieEngineBoneIndex[bone]] !== undefined)
        joints[AutoMovieEngineBoneIndex[bone]] = result.points[at(side, bone)]!;
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
    for (const [limb, end, middle] of HUMAN_HOLD_MESH_LIMBS) {
      const point: IAutoMovieVector3 | undefined =
        joints[AutoMovieEngineBoneIndex[end]];
      const bend: IAutoMovieVector3 | undefined =
        joints[AutoMovieEngineBoneIndex[middle]];
      if (point !== undefined && bend !== undefined)
        limbs[limb] = { point, bend };
    }
    return {
      joints,
      shift: AutoMovieEngineVector3.subtract(
        joints[AutoMovieEngineBoneIndex.hips] ?? ORIGIN,
        key[side].bones[AutoMovieEngineBoneIndex.hips]?.worldPosition ?? ORIGIN,
      ),
      limbs,
    };
  }
  return [adapted(0), adapted(1)];
  };
}

/*
 * A bone and its parent, by their indices, and the rest length between them.
 */
interface ILink {
  from: number;
  to: number;
  length: number;
}

/*
 * A body's place in mesh order.
 */
type Side = 0 | 1;

/*
 * The origin, for a key pose without hips.
 */
const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
