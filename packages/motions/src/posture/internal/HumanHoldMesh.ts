import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanInteractionMesh,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanInteractionMesh } from "./HumanInteractionMesh";

/*
 * A two-person key pose adapted to a pair of bodies, the solver behind
 * `AutoMovieMotionHumanMeeting.mesh`: the joints of both bodies at the key
 * pose, the target bodies' bone lengths and the pose's contacts go through the
 * interaction mesh (`HumanInteractionMesh`, Ho, Komura and Tai 2010), and each
 * body's adapted joints become its limb goals (each wrist and ankle on its
 * adapted joint, bent toward its adapted elbow or knee) and its hips' shift.
 *
 * A contact keeps the offset between its two joints that the key pose has, so
 * a hand on a back stays a hand's thickness off the spine joint. Everything is
 * in the key pose's own frame; the caller places it.
 *
 * First pass: a contact's offset is kept as the key pose has it, not scaled to
 * the target bodies' surfaces; the trunk's joint angles are not refitted to the
 * adapted spine, only shifted with the hips.
 */
export namespace HumanHoldMesh {
  /*
   * Adapt a key pose to a pair of bodies.
   * Parameter key: The two key bodies, in mesh order.
   * Parameter to: The two target bodies, in the same order.
   * Parameter contacts: The pose's contacts, joints the key pose has.
   * Returns: Each target body's adapted pose, in the key pose's frame.
   */
  export function adapt(
    key: readonly [
      IAutoMovieMotionHumanMeeting.IMeshKey,
      IAutoMovieMotionHumanMeeting.IMeshKey,
    ],
    to: readonly [IAutoMovieMotionHumanBody, IAutoMovieMotionHumanBody],
    contacts: readonly IAutoMovieMotionHumanMeeting.IMeshContact[],
  ): [
    IAutoMovieMotionHumanMeeting.IMeshRole,
    IAutoMovieMotionHumanMeeting.IMeshRole,
  ] {
    const points: IAutoMovieVector3[] = [];
    const index: Map<string, number> = new Map();
    key.forEach(
      (k: IAutoMovieMotionHumanMeeting.IMeshKey, side: number): void => {
        for (const [bone, resolved] of k.bones) {
          index.set(`${side}:${bone}`, points.length);
          points.push(resolved.worldPosition);
        }
      },
    );
    function at(side: Side, bone: AutoMovieHumanoidBone): number {
      return index.get(`${side}:${bone}`)!;
    }
    const bones: IAutoMovieMotionHumanInteractionMesh.IBone[] = [];
    to.forEach((body: IAutoMovieMotionHumanBody, side: number): void => {
      for (const bone of body.skeleton.bones)
        if (
          bone.parent !== null &&
          index.has(`${side}:${bone.bone}`) &&
          index.has(`${side}:${bone.parent}`)
        )
          bones.push({
            from: at(side as Side, bone.bone),
            to: at(side as Side, bone.parent),
            length: AutoMovieEngineVector3.length(
              AutoMovieEngineVector3.subtract(
                body.rest.get(bone.bone)!,
                body.rest.get(bone.parent)!,
              ),
            ),
          });
    });
    const result: IAutoMovieMotionHumanInteractionMesh.IResult =
      HumanInteractionMesh.adapt({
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
      const joints: Map<AutoMovieHumanoidBone, IAutoMovieVector3> = new Map();
      for (const bone of key[side].bones.keys())
        joints.set(bone, result.points[at(side, bone)]!);
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
      for (const [limb, end, middle] of LIMBS) {
        const point: IAutoMovieVector3 | undefined = joints.get(end);
        const bend: IAutoMovieVector3 | undefined = joints.get(middle);
        if (point !== undefined && bend !== undefined)
          limbs[limb] = { point, bend };
      }
      return {
        joints,
        shift: AutoMovieEngineVector3.subtract(
          joints.get("hips") ?? ORIGIN,
          key[side].bones.get("hips")?.worldPosition ?? ORIGIN,
        ),
        limbs,
      };
    }
    return [adapted(0), adapted(1)];
  }

  /*
   * Each limb goal's limb, end joint and bending joint.
   */
  export const LIMBS: readonly (readonly [
    keyof IAutoMovieMotionHumanPosture["limbs"],
    AutoMovieHumanoidBone,
    AutoMovieHumanoidBone,
  ])[] = [
    ["leftArm", "leftHand", "leftLowerArm"],
    ["rightArm", "rightHand", "rightLowerArm"],
    ["leftLeg", "leftFoot", "leftLowerLeg"],
    ["rightLeg", "rightFoot", "rightLowerLeg"],
  ];
}

/*
 * A body's place in mesh order.
 */
type Side = 0 | 1;

/*
 * The origin, for a key pose without hips.
 */
const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
