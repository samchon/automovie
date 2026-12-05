import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanAuditTangleModel,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanColliders,
} from "@automovie/interface";
import { prepareHumanColliderPlacement } from "../collider-placement/prepareHumanColliderPlacement";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { group as autoMovieMotionHumanAuditTangleModelGroup } from "../body-kinematics/auto-movie-motion-human-audit-tangle-model/group";
import { prepareEnteringFrame } from "../collider-audit/auto-movie-motion-human-audit-tangle-margin/prepareEnteringFrame";
import { prepareEnteringReadings } from "../collider-audit/auto-movie-motion-human-audit-tangle-margin/prepareEnteringReadings";
import type { Due as AutoMovieMotionHumanAuditTangleMarginDue } from "../collider-audit/auto-movie-motion-human-audit-tangle-margin/Due";

/**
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
  const arm: boolean[] = [];
  mine.parts.forEach(
    (part: IAutoMovieMotionHumanAuditTangleModel.IPart, i: number): void => {
      const index = AutoMovieEngineBoneIndex[part.bone];
      own[index] = i;
      arm[index] = ARMS.test(
        autoMovieMotionHumanAuditTangleModelGroup(part.bone),
      );
    },
  );
  const other: (number | undefined)[] = [];
  theirs.parts.forEach(
    (part: IAutoMovieMotionHumanAuditTangleModel.IPart, i: number): void => {
      other[AutoMovieEngineBoneIndex[part.bone]] = i;
    },
  );
  const count: number = theirs.parts.length;
  const requested: readonly AutoMovieHumanoidBone[] =
    partner.body.colliders.bones;
  const partnerBones = partner.prepareBones(requested);
  const placePartner = prepareHumanColliderPlacement(partner.body);
  const placeTheirs =
    prepareEnteringFrame(theirs);
  const placeMine =
    prepareEnteringFrame(mine);
  const out = prepareEnteringReadings(
    mine,
    theirs,
  );
  const into = prepareEnteringReadings(
    theirs,
    mine,
  );
  const placed = times.map((t) => placeTheirs(placePartner(partnerBones(t))));
  const place = prepareHumanColliderPlacement(body);
  const bones = preparePoseBones(body);
  const resolve = prepareResolveHumanPosture(body);
  return (posture: IAutoMovieMotionHumanPosture, head: boolean): number[] => {
    const segments: IAutoMovieMotionHumanColliders.IPlaced[] =
      place(bones(resolve(posture).pose));
    const ownFrame = placeMine(segments);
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
        !arm[AutoMovieEngineBoneIndex[bone]] &&
        (head || (bone !== "neck" && bone !== "head")),
    );
    const incoming: AutoMovieMotionHumanAuditTangleMarginDue = (
      index: number,
    ): boolean => enabled[index % segments.length] === true;
    const outgoing: AutoMovieMotionHumanAuditTangleMarginDue = (
      index: number,
    ): boolean => enabled[Math.floor(index / count)] === true;
    for (const frame of placed) {
      for (const { pair } of out(ownFrame, frame, outgoing)) {
        if (pair === undefined) continue;
        const k: number = row(pair.a, pair.b);
        deepest[k] = Math.max(deepest[k]!, pair.depth);
      }
      for (const { pair } of into(frame, ownFrame, incoming)) {
        if (pair === undefined) continue;
        const k: number = row(pair.b, pair.a);
        deepest[k] = Math.max(deepest[k]!, pair.depth);
      }
    }
    return deepest;
  };
}

/**
 * The embracer's arm segments, by their group: the upper arm, the forearm and
 * the hand with its fingers.
 */
const ARMS: RegExp = /^(left|right)(UpperArm|LowerArm|Hand)$/;
