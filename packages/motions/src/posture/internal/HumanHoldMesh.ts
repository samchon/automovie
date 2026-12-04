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
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_HOLD_MESH_LIMBS } from "../../internal/interaction-mesh/HUMAN_HOLD_MESH_LIMBS";
import { humanInteractionMeshAdapt } from "../../internal/interaction-mesh/humanInteractionMeshAdapt";

/** The whole cast's adaptation to the subjects of a meeting. */
export namespace HumanHoldMesh {
  /** One key joint, identified by its role's index in the mesh. */
  export interface IJoint {
    role: number;
    bone: AutoMovieHumanoidBone;
  }

  /** A contact whose authored or reference offset the common solve retains. */
  export interface IContact {
    a: IJoint;
    b: IJoint;
    offset?: IAutoMovieVector3;
  }

  /** A joint the common solve keeps at a fixed place. */
  export interface IAnchor extends IJoint {
    point: IAutoMovieVector3;
  }

  /**
   * Fix the target bodies and joint pairs before adapting a key pose.
   *
   * @param to The target bodies, in the same order as the key poses.
   * @param contacts The pose's contacts, by role slot and joint.
   * @param anchors Fixed joints, by role slot and joint.
   * @returns The adapter of a key pose into the same frame as the key.
   */
  export function prepareAdapt(
    to: readonly IAutoMovieMotionHumanBody[],
    contacts: readonly IContact[],
    anchors?: readonly IAnchor[],
  ): (
    key: readonly IAutoMovieMotionHumanMeeting.IMeshKey[],
  ) => readonly IAutoMovieMotionHumanMeeting.IMeshRole[] {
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
                AutoMovieEngineVector3.subtract(
                  body.rest[from]!,
                  body.rest[to]!,
                ),
              ),
            },
          ];
        }),
    );
    return (
      key: readonly IAutoMovieMotionHumanMeeting.IMeshKey[],
    ): readonly IAutoMovieMotionHumanMeeting.IMeshRole[] => {
      const points: IAutoMovieVector3[] = [];
      // Each role's joints' places among the points, by bone index.
      const index: readonly (readonly (number | undefined)[])[] = key.map(
        (
          k: IAutoMovieMotionHumanMeeting.IMeshKey,
        ): readonly (number | undefined)[] => {
          const own: (number | undefined)[] = [];
          for (const { bone } of k.body.skeleton.bones) {
            const resolved: IAutoMovieResolvedBone | undefined =
              k.bones[AutoMovieEngineBoneIndex[bone]];
            if (resolved === undefined) continue;
            own[AutoMovieEngineBoneIndex[bone]] = points.length;
            points.push(resolved.worldPosition);
          }
          return own;
        },
      );
      const bones: IAutoMovieMotionHumanInteractionMesh.IBone[] = [];
      links.forEach((own: readonly ILink[], role: number): void => {
        for (const { from, to: parent, length } of own) {
          const a: number | undefined = index[role]![from];
          const b: number | undefined = index[role]![parent];
          if (a !== undefined && b !== undefined)
            bones.push({ from: a, to: b, length });
        }
      });
      const result: IAutoMovieMotionHumanInteractionMesh.IResult =
        humanInteractionMeshAdapt({
          reference: points,
          bones,
          contacts: contacts.map(
            ({ a, b, offset }: IContact): IAutoMovieMotionHumanInteractionMesh.IContact => {
              const first: number = at(a.role, a.bone);
              const second: number = at(b.role, b.bone);
              return {
                a: first,
                b: second,
                offset:
                  offset ??
                  AutoMovieEngineVector3.subtract(points[first]!, points[second]!),
              };
            },
          ),
          ...(anchors === undefined
            ? {}
            : {
                anchors: anchors.map(
                  ({ role, bone, point }: IAnchor): IAutoMovieMotionHumanInteractionMesh.IAnchor => ({
                    index: at(role, bone),
                    point,
                  }),
                ),
              }),
        });
      return key.map(
        (
          own: IAutoMovieMotionHumanMeeting.IMeshKey,
          role: number,
        ): IAutoMovieMotionHumanMeeting.IMeshRole => {
          const joints: (IAutoMovieVector3 | undefined)[] = [];
          for (const { bone } of own.body.skeleton.bones)
            if (own.bones[AutoMovieEngineBoneIndex[bone]] !== undefined)
              joints[AutoMovieEngineBoneIndex[bone]] =
                result.points[at(role, bone)]!;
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
              own.bones[AutoMovieEngineBoneIndex.hips]?.worldPosition ?? ORIGIN,
            ),
            limbs,
          };
        },
      );

      function at(role: number, bone: AutoMovieHumanoidBone): number {
        return index[role]![AutoMovieEngineBoneIndex[bone]]!;
      }
    };
  }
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
 * The origin, for a key pose without hips.
 */
const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
