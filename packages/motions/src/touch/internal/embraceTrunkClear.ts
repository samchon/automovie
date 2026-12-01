import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuditTangleMargin } from "../../audit/internal/AutoMovieMotionHumanAuditTangleMargin";
import { AutoMovieMotionHumanAuditTangleModel } from "../../audit/internal/AutoMovieMotionHumanAuditTangleModel";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { humanColliderBones } from "../../posture/internal/humanColliderBones";
import { HumanColliderPlacement } from "../../posture/internal/HumanColliderPlacement";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

/*
 * How deep an embracing body's trunk, head and legs lie in the partner at the
 * instants an embrace holds them: the partner audit's own reading
 * (`AutoMovieMotionHumanAuditPartner`), the probes of each body in the other's
 * colliders both ways, of the embracer posed in a candidate posture against the
 * partner as the partner stands at each instant. The arms are left out, since
 * the embrace lays them by its own trajectory afterwards.
 *
 * A lean that lays the chest's region on the partner's back and a chin brought
 * to the shoulder's region meet the partner's surface, but the colliders the
 * audit reads lie on or outside those surfaces, so the regions alone pressed
 * the chest 14 mm and the neck 13 mm into the partner; the solve reads this
 * depth to keep both within the skin. The depth is read per pair of segments,
 * one row for each of the embracer's segments against each of the partner's, as
 * trajopt's collision term gives each link pair its own row against the safety
 * margin (`trajopt/src/collision_terms.cpp`), so the solve linearises every
 * pair on its own gradient rather than the deepest pair's alone.
 * Parameter body: The embracer's body.
 * Parameter partner: The partner's reader.
 * Parameter times: The film seconds the partner is read at: the instants the
 * embrace holds.
 * Returns: For a posture of the embracer, and whether its head and neck are
 * read too, each pair's deepest probe of either segment in the other over the
 * instants, metres, at the embracer's segment's index times the partner's
 * segment count plus the partner's; zero when apart. A lean is bounded
 * without the head, which the solve turns to the shoulder afterwards.
 */
export function embraceTrunkClear(
  body: IAutoMovieMotionHumanBody,
  partner: IAutoMovieMotionHumanPerformerReader,
  times: readonly number[],
): (posture: IAutoMovieMotionHumanPosture, head: boolean) => number[] {
  const mine: IAutoMovieMotionHumanAuditTangleModel.IModel = body.tangle;
  const theirs: IAutoMovieMotionHumanAuditTangleModel.IModel =
    partner.body.tangle;
  const own: (number | undefined)[] = [];
  mine.parts.forEach(
    (part: IAutoMovieMotionHumanAuditTangleModel.IPart, i: number): void => {
      own[AutoMovieEngineBoneIndex[part.bone]] = i;
    },
  );
  const other: (number | undefined)[] = [];
  theirs.parts.forEach(
    (part: IAutoMovieMotionHumanAuditTangleModel.IPart, i: number): void => {
      other[AutoMovieEngineBoneIndex[part.bone]] = i;
    },
  );
  const count: number = theirs.parts.length;
  const requested: readonly AutoMovieHumanoidBone[] = humanColliderBones(
    partner.body,
  );
  const placed: IAutoMovieMotionHumanColliders.IPlaced[][] = times.map(
    (t: number): IAutoMovieMotionHumanColliders.IPlaced[] =>
      HumanColliderPlacement(partner.body, partner.bones(t, requested)),
  );
  return (posture: IAutoMovieMotionHumanPosture, head: boolean): number[] => {
    const segments: IAutoMovieMotionHumanColliders.IPlaced[] =
      HumanColliderPlacement(
        body,
        poseBones(body, resolveHumanPosture(body, posture).pose),
      );
    const deepest: number[] = new Array<number>(mine.parts.length * count).fill(
      0,
    );
    function row(a: AutoMovieHumanoidBone, b: AutoMovieHumanoidBone): number {
      return (
        own[AutoMovieEngineBoneIndex[a]]! * count +
        other[AutoMovieEngineBoneIndex[b]]!
      );
    }

    // Gate the embrace's excluded segments before shape queries, as Godot's
    // _can_collide_with does for collision layers. The full depth matrix keeps
    // its row order for the solver, with zero in pairs outside this mask.
    const enabled: boolean[] = segments.map(
      ({ bone }): boolean =>
        !ARMS.test(AutoMovieMotionHumanAuditTangleModel.group(bone)) &&
        (head || !HEAD.test(bone)),
    );
    function heard(): void {}
    const incoming: NonNullable<
      Parameters<typeof AutoMovieMotionHumanAuditTangleMargin.entering>[4]
    > = {
      due: (index: number): boolean =>
        enabled[index % segments.length] === true,
      heard,
    };
    for (const frame of placed) {
      const outgoing: NonNullable<
        Parameters<typeof AutoMovieMotionHumanAuditTangleMargin.entering>[4]
      > = {
        due: (index: number): boolean =>
          enabled[Math.floor(index / frame.length)] === true,
        heard,
      };
      for (const pair of AutoMovieMotionHumanAuditTangleMargin.entering(
        mine,
        segments,
        theirs,
        frame,
        outgoing,
      ))
      {
        const k: number = row(pair.a, pair.b);
        deepest[k] = Math.max(deepest[k]!, pair.depth);
      }
      for (const pair of AutoMovieMotionHumanAuditTangleMargin.entering(
        theirs,
        frame,
        mine,
        segments,
        incoming,
      ))
      {
        const k: number = row(pair.b, pair.a);
        deepest[k] = Math.max(deepest[k]!, pair.depth);
      }
    }
    return deepest;
  };
}

/*
 * The embracer's arm segments, by their group: the upper arm, the forearm and
 * the hand with its fingers.
 */
const ARMS: RegExp = /^(left|right)(UpperArm|LowerArm|Hand)$/;

/*
 * The embracer's head and neck.
 */
const HEAD: RegExp = /^(neck|head)$/;
