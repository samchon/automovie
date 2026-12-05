import { AutoMovieEngineBoneIndex, AutoMovieEngineKeyframeSearch, AutoMovieEngineMotionSampling, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionPlan, IAutoMovieMotionHumanExerciseKey, IAutoMovieMotionHumanPosture, IAutoMovieVector3 } from "@automovie/interface";
import { prepareHumanTrunkRegion } from "../../trunk-pose/prepareHumanTrunkRegion";
import { prepareExerciseKeyFrom } from "../../exercise-keys/prepareExerciseKeyFrom";
import type { IHumanMaterialContactSite } from "../../material-contact/geometry/IHumanMaterialContactSite";

import type { Context as AquaticPostureContext } from "../../aquatic-support/aquatic-posture/Context";
import type { IEdge as IAquaticEdgeEdge } from "../aquatic-edge/IEdge";
import { deckOf as aquaticLiftOutDeckOf } from "./deckOf";
import { wrap as aquaticLiftOutWrap } from "./wrap";
import { prepareKey as aquaticPosturePrepareKey } from "../../aquatic-support/aquatic-posture/prepareKey";
import { blend as aquaticPostureBlend } from "../../aquatic-support/aquatic-posture/blend";
import { markers as aquaticPostureMarkers } from "../../aquatic-support/aquatic-posture/markers";
import { prepareAt as aquaticEdgePrepareAt } from "../aquatic-edge/prepareAt";
import { WALL } from "./WALL";
import { HANG } from "./HANG";
import { FACE } from "./FACE";
import { LIFT } from "./LIFT";
import { OVER } from "./OVER";
import { DURATION } from "./DURATION";
import { translate as aquaticPostureTranslate } from "../../aquatic-support/aquatic-posture/translate";
import { deck as aquaticEdgeDeck } from "../aquatic-edge/deck";
import { admit as aquaticEdgeAdmit } from "../aquatic-edge/admit";

/**
 * The victim: faces the wall, is raised by its wrists and lies over the edge.
 */
export function lifted(
  context: AquaticPostureContext,
  water: number,
): IAutoMovieMotionHumanActionPlan {
  const { body, entry } = context;
  const edge: IAquaticEdgeEdge = aquaticLiftOutDeckOf(context, water);
  // The victim faces the wall, back along `out`.
  const turn: number = aquaticLiftOutWrap(
    (Math.atan2(-edge.out.x, -edge.out.z) * 180) / Math.PI -
      entry.posture.yaw,
  );
  const keyed: ReturnType<typeof aquaticPosturePrepareKey> =
    aquaticPosturePrepareKey(entry.posture);
  const exercise = prepareExerciseKeyFrom(body);
  function shape(
    trunk: IAutoMovieMotionHumanExerciseKey.ITrunk,
    limb: IAutoMovieMotionHumanExerciseKey.ILimb,
  ): IAutoMovieMotionHumanPosture {
    return keyed(exercise({ ...trunk, yaw: turn }, limb));
  }
  const hang: IAutoMovieMotionHumanPosture = shape(
    {},
    { shoulder: 165, raise: 12, elbow: 10, hip: 5, knee: 10, ankle: -20 },
  );
  const over: IAutoMovieMotionHumanPosture = shape(
    { pitch: 80, neck: -25 },
    { shoulder: 165, raise: 12, elbow: 15, hip: 80, knee: 10, ankle: -20 },
  );
  const lying: IAutoMovieMotionHumanPosture = shape(
    { pitch: 88, neck: -20 },
    { shoulder: 170, raise: 15, elbow: 20, hip: 25, knee: 10, ankle: -30 },
  );
  const face: ReturnType<typeof aquaticPostureBlend> = aquaticPostureBlend(
    body,
    entry.posture,
    hang,
  );
  const fold: ReturnType<typeof aquaticPostureBlend> = aquaticPostureBlend(
    body,
    hang,
    over,
  );
  const lie: ReturnType<typeof aquaticPostureBlend> = aquaticPostureBlend(
    body,
    over,
    lying,
  );
  const hipsAt: ReturnType<typeof aquaticPostureMarkers> =
    aquaticPostureMarkers(body, ["hips"]);
  function hipsOf(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 {
    return hipsAt(posture)[AutoMovieEngineBoneIndex.hips]!.worldPosition;
  }
  // The hips' path: hanging at the wall, raised to just above the deck,
  // over the lip as the trunk folds, resting on it.
  const deckPoint = aquaticEdgePrepareAt(edge);
  const path: readonly IAutoMovieVector3[] = [
    hipsOf(entry.posture),
    deckPoint(WALL, 0, water - HANG - edge.lip.y),
    deckPoint(WALL, 0, 0.1),
    deckPoint(0.15, 0, 0.12),
    deckPoint(0.12, 0, 0.11),
  ];
  const marks: readonly number[] = [0, FACE, LIFT, OVER, 1];
  const segmentAt = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
    marks.length,
    (i) => marks[i]!,
  );
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const segments = path.slice(0, -1).map((from, i) => {
    const at = AutoMovieEngineVector3.prepareLerp(from, path[i + 1]!);
    const start: number = marks[i]!;
    const span: number = marks[i + 1]! - start;
    return (u: number): IAutoMovieVector3 =>
      at(share(Math.min(1, (u - start) / span)));
  });
  const plan: IAutoMovieMotionHumanActionPlan = {
    end: DURATION,
    contacts: [],
    events: [
      { name: "facing", time: FACE * DURATION },
      { name: "lifted", time: LIFT * DURATION },
      { name: "over", time: OVER * DURATION },
      { name: "lying", time: DURATION },
    ],
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      const u: number = Math.max(0, Math.min(1, t / DURATION));
      const shaped: IAutoMovieMotionHumanPosture =
        u < FACE
          ? face(u / FACE)
          : u < LIFT
            ? hang
            : u < OVER
              ? fold((u - LIFT) / (OVER - LIFT))
              : lie((u - OVER) / (1 - OVER));
      // The path's leg under way: the last one once the lift-out is done.
      const next: number = segmentAt(u);
      const leg: number =
        next < 1 || next >= marks.length ? marks.length - 2 : next - 1;
      const target: IAutoMovieVector3 = segments[leg]!(u);
      return aquaticPostureTranslate(
        shaped,
        AutoMovieEngineVector3.add(
          shaped.root,
          AutoMovieEngineVector3.subtract(target, hipsOf(shaped)),
        ),
      );
    },
  };
  const deck: IHumanMaterialContactSite | undefined = aquaticEdgeDeck(
    context,
    edge,
  );
  if (deck !== undefined)
    aquaticEdgeAdmit(
      edge,
      deck.at(context.offset + DURATION),
      [
        prepareHumanTrunkRegion({
          body,
          region: "sternum",
        })(plan.posture(DURATION)).point,
      ],
      "victim's chest",
    );
  return plan;
}
