import { AutoMovieEngineBoneIndex, AutoMovieEngineMotionSampling, AutoMovieEngineVector3, AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionPlan, IAutoMovieMotionHumanContactWindow, IAutoMovieVector3, AutoMovieHumanSide, IAutoMovieMotionHumanPosture, IAutoMovieQuaternion, IAutoMovieHumanLimbGoal, AutoMovieMotionHumanChannel } from "@automovie/interface";
import { prepareHumanArmAnglesAngles } from "../../arm-placement/prepareHumanArmAnglesAngles";
import { prepareHumanElbowPlace } from "../../body-kinematics/prepareHumanElbowPlace";
import { prepareHumanHandFingers } from "../../hand-kinematics/prepareHumanHandFingers";
import { prepareHumanLegArc } from "../../limb-chain-placement/prepareHumanLegArc";
import { prepareLiveHumanLegGoal as prepareHumanLegGoal } from "../prepareLiveHumanLegGoal";
import { trajectoryArmGoal } from "../../arm-placement/trajectoryArmGoal";
import { prepareExerciseKeyFrom } from "../../exercise-keys/prepareExerciseKeyFrom";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import type { IHumanMaterialContactFace } from "../../material-contact/geometry/IHumanMaterialContactFace";
import type { IHumanMaterialContactSite } from "../../material-contact/geometry/IHumanMaterialContactSite";
import { prepareHumanFootSole } from "../../foot-support/prepareHumanFootSole";
import { AquaticEdge } from "../AquaticEdge";

import type { Context as AquaticPostureContext } from "../../aquatic-support/aquatic-posture/Context";
import type { IEdge as IAquaticEdgeEdge } from "../aquatic-edge/IEdge";
import { deck as aquaticEdgeDeck } from "../aquatic-edge/deck";
import { FREEBOARD } from "./FREEBOARD";
import { prepareAt as aquaticEdgePrepareAt } from "../aquatic-edge/prepareAt";
import { PALM_BACK } from "./PALM_BACK";
import { PALM_SIDE } from "./PALM_SIDE";
import { STAND_BACK } from "./STAND_BACK";
import { markers as aquaticPostureMarkers } from "../../aquatic-support/aquatic-posture/markers";
import { prepareKey as aquaticPosturePrepareKey } from "../../aquatic-support/aquatic-posture/prepareKey";
import { blend as aquaticPostureBlend } from "../../aquatic-support/aquatic-posture/blend";
import { translate as aquaticPostureTranslate } from "../../aquatic-support/aquatic-posture/translate";
import { PLACE } from "./PLACE";
import { KNEE } from "./KNEE";
import { STANCE } from "./STANCE";
import { palm as aquaticEdgeExitPalm } from "./palm";
import { DURATION } from "./DURATION";
import { SIDES as HUMAN_HAND_SIDES } from "../../hand-placement/human-hand/SIDES";
import { prepareOffset as humanHandPrepareOffset } from "../../hand-placement/human-hand/prepareOffset";
import { admit as aquaticEdgeAdmit } from "../aquatic-edge/admit";
import { PRESS } from "./PRESS";
import { STANCE_PREP } from "./STANCE_PREP";
import { LET_GO } from "./LET_GO";

/*
 * Climb out over a pool's edge unaided, as a swimmer does at a deck a forearm
 * or less above the water: both palms go onto the deck behind the edge
 * (`hands`), the arms press the body up until the hips clear the deck
 * (`pressed`), a knee comes onto the deck (`knee`), and the swimmer stands on
 * the deck behind the edge (`standing`). The palms bear from `hands` until the
 * knee is down, so the hands load before the body rises. A deck higher above
 * the water than `FREEBOARD` is refused.
 */

/**
 * Plan the exit at the named pool edge.
 */
export function plan(
  context: AquaticPostureContext,
  water: number,
): IAutoMovieMotionHumanActionPlan {
  const { body, entry } = context;
  const edge: IAquaticEdgeEdge = AquaticEdge(context);
  const { id, lip, out } = edge;
  const deck: IHumanMaterialContactSite | undefined = aquaticEdgeDeck(
    context,
    edge,
  );
  const support: IAutoMovieMotionHumanContactWindow.ISupport =
    deck?.support ?? { kind: "prop", subject: id };
  const freeboard: number = lip.y - water;
  if (freeboard > FREEBOARD)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "support",
      value: freeboard,
      feasible: { kind: "range", minimum: 0, maximum: FREEBOARD, unit: "m" },
      reason: `the deck is ${freeboard.toFixed(2)} m above the water, too high to press out unaided`,
      fix: "exit by a ladder or a lower edge, or be lifted out",
    });

  // The swimmer faces into the deck from the water. Their left hand is on
  // the negative side of the edge's transverse axis.
  const deckPoint = aquaticEdgePrepareAt(edge);
  function on(back: number, side: number): IAutoMovieVector3 {
    return deckPoint(-back, side, 0);
  }
  const palms: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
    left: on(PALM_BACK, -PALM_SIDE),
    right: on(PALM_BACK, PALM_SIDE),
  };
  const stand: IAutoMovieVector3 = on(STAND_BACK, 0);
  const markers: ReturnType<typeof aquaticPostureMarkers> =
    aquaticPostureMarkers(body, ["hips", "leftLowerLeg", "rightLowerLeg"]);
  const hips0: IAutoMovieVector3 = markers(entry.posture)[
    AutoMovieEngineBoneIndex.hips
  ]!.worldPosition;
  const keyed: ReturnType<typeof aquaticPosturePrepareKey> =
    aquaticPosturePrepareKey(entry.posture);
  const exercise = prepareExerciseKeyFrom(body);
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const press: IAutoMovieMotionHumanPosture = keyed(
    exercise(
      { pitch: 15, neck: -10 },
      { hip: 40, knee: 30, shoulder: 20, raise: 15, elbow: 5 },
    ),
  );
  const kneel: IAutoMovieMotionHumanPosture = keyed(
    exercise(
      { pitch: 78 },
      { hip: 121, knee: 125, shoulder: 30, raise: 15, elbow: 15 },
    ),
  );
  const upright: IAutoMovieMotionHumanPosture = keyed(exercise({}, {}), {
    ...stand,
  });
  const up: ReturnType<typeof aquaticPostureBlend> = aquaticPostureBlend(
    body,
    entry.posture,
    press,
  );
  const over: ReturnType<typeof aquaticPostureBlend> = aquaticPostureBlend(
    body,
    press,
    kneel,
  );

  // Slide toward the edge at the entry depth before the palms bear.
  const staged: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    hips0,
    AutoMovieEngineVector3.scale(
      out,
      -Math.max(
        0,
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(hips0, lip),
          out,
        ) - Math.max(body.measure.chestDepth, body.measure.footLength * 0.85),
      ),
    ),
  );
  const pressed: IAutoMovieVector3 = AutoMovieEngineVector3.add(on(-0.2, 0), {
    x: 0,
    y: 0.05,
    z: 0,
  });
  function kneesOf(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 {
    const posed = markers(posture);
    return AutoMovieEngineVector3.prepareLerp(
      posed[AutoMovieEngineBoneIndex.leftLowerLeg]!.worldPosition,
      posed[AutoMovieEngineBoneIndex.rightLowerLeg]!.worldPosition,
    )(0.5);
  }
  function shift(
    posture: IAutoMovieMotionHumanPosture,
    point: IAutoMovieVector3,
    to: IAutoMovieVector3,
  ): IAutoMovieMotionHumanPosture {
    return aquaticPostureTranslate(
      posture,
      AutoMovieEngineVector3.add(
        posture.root,
        AutoMovieEngineVector3.subtract(to, point),
      ),
    );
  }
  function hipsOf(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 {
    return markers(posture)[AutoMovieEngineBoneIndex.hips]!.worldPosition;
  }
  const firstKnee: IAutoMovieVector3 = kneesOf(
    shift(press, hipsOf(press), pressed),
  );
  const restedKnee: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    on(0.16, 0),
    {
      x: 0,
      y: body.measure.shankRadius,
      z: 0,
    },
  );
  // The knees clear the lip on the water side before crossing it.
  const raisedKnee: IAutoMovieVector3 = {
    ...firstKnee,
    y: restedKnee.y + 0.035,
  };
  const kneelPlaced: IAutoMovieMotionHumanPosture = shift(
    kneel,
    kneesOf(kneel),
    restedKnee,
  );
  const armRest = aquaticPostureMarkers(body, [
    "leftHand",
    "rightHand",
    "leftLowerArm",
    "rightLowerArm",
  ]);
  const rise: ReturnType<typeof aquaticPostureBlend> = aquaticPostureBlend(
    body,
    kneelPlaced,
    upright,
  );
  const contacts: IAutoMovieMotionHumanContactWindow[] = [
    ...(["left", "right"] as const).map(
      (side: AutoMovieHumanSide): IAutoMovieMotionHumanContactWindow => ({
        part: `${side}Hand`,
        kind: "bear",
        start: PLACE,
        end: KNEE,
        support,
      }),
    ),
    ...(["left", "right"] as const).map(
      (side: AutoMovieHumanSide): IAutoMovieMotionHumanContactWindow => ({
        part: `${side}Foot`,
        kind: "plant",
        start: STANCE,
        end: 1,
        support,
      }),
    ),
  ];
  // The palms' goals, written through the hands' whole trajectories.
  const left: ReturnType<typeof aquaticEdgeExitPalm> = aquaticEdgeExitPalm(body, "left", palms.left, out);
  const right: ReturnType<typeof aquaticEdgeExitPalm> = aquaticEdgeExitPalm(
    body,
    "right",
    palms.right,
    out,
  );
  const feet: ReturnType<typeof aquaticPostureMarkers> =
    aquaticPostureMarkers(body, ["leftFoot", "rightFoot"]);
  const nominal: ReturnType<typeof feet> = feet(upright);
  // Each foot's standing ankle and rotation, where the feet settle to.
  const finishes: Record<
    AutoMovieHumanSide,
    { ankle: IAutoMovieVector3; rotation: IAutoMovieQuaternion }
  > = {
    left: {
      ankle: nominal[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition,
      rotation: nominal[AutoMovieEngineBoneIndex.leftFoot]!.worldRotation,
    },
    right: {
      ankle: nominal[AutoMovieEngineBoneIndex.rightFoot]!.worldPosition,
      rotation: nominal[AutoMovieEngineBoneIndex.rightFoot]!.worldRotation,
    },
  };
  // The point each elbow is placed toward, along the edge and out.
  const elbows: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
    left: AutoMovieEngineVector3.add(
      out,
      AutoMovieEngineVector3.scale(edge.across, -0.8),
    ),
    right: AutoMovieEngineVector3.add(
      out,
      AutoMovieEngineVector3.scale(edge.across, 0.8),
    ),
  };
  if (deck !== undefined) {
    const opening: IHumanMaterialContactFace = deck.at(
      context.offset + PLACE * DURATION,
    );
    const end: IHumanMaterialContactFace = deck.at(context.offset + DURATION);

    for (const side of HUMAN_HAND_SIDES) {
      const goal: IAutoMovieHumanLimbGoal = (side === "left" ? left : right)(
        1,
      );
      const palm: IAutoMovieVector3[] = (
        ["palm", "thumbPad", "indexPad", "littlePad"] as const
      ).map(
        (site): IAutoMovieVector3 =>
          AutoMovieEngineVector3.add(
            goal.point,
            AutoMovieEngineQuaternion.rotateVector(
              goal.rotation!,
              humanHandPrepareOffset(body, side, site, "flat")().point,
            ),
          ),
      );
      aquaticEdgeAdmit(edge, opening, palm, `${side} palm`);
      aquaticEdgeAdmit(
        edge,
        end,
        prepareHumanFootSole(body, side)(finishes[side]),
        `${side} sole`,
      );
    }
  }

  // The feet arrive at their standing sockets before the plant opens and
  // retain those places as the hips finish rising.
  const legGoal = {
    left: prepareHumanLegGoal(body, "left"),
    right: prepareHumanLegGoal(body, "right"),
  };
  const elbowsAt = {
    left: prepareHumanElbowPlace(body, "left"),
    right: prepareHumanElbowPlace(body, "right"),
  };
  const clearance: number = body.measure.footLength * 0.2;
  function landFeet(
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
  ): IAutoMovieMotionHumanPosture {
    const shown = feet(posture);
    const settled: boolean = ratio >= 1;
    const transfer: number = share(ratio);
    const limbs = { ...posture.limbs };
    for (const side of HUMAN_HAND_SIDES) {
      const name = side === "left" ? "leftFoot" : "rightFoot";
      const from = shown[AutoMovieEngineBoneIndex[name]]!;
      limbs[side === "left" ? "leftLeg" : "rightLeg"] = legGoal[side](
        posture,
        settled
          ? finishes[side]
          : prepareHumanLegArc(
              { ankle: from.worldPosition, rotation: from.worldRotation },
              finishes[side],
              clearance,
            )(transfer),
        settled,
      );
    }
    return { ...posture, limbs };
  }
  function arms(
    u: number,
    posture?: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture["limbs"] {
    const reach: number = Math.min(1, u / PLACE);
    function aim(
      side: AutoMovieHumanSide,
      target: IAutoMovieHumanLimbGoal,
    ): IAutoMovieHumanLimbGoal {
      // The hand can roll about its palm once the body transfers forward
      // toward the raised knees. Keep the wider pad contact during the press.
      const frame = u > PRESS ? { ...target, limits: undefined } : target;
      return posture === undefined || u < PLACE || u > KNEE
        ? frame
        : elbowsAt[side](
            posture,
            frame,
            (): IAutoMovieVector3 => elbows[side],
          );
    }
    return {
      leftArm: aim("left", left(reach)),
      rightArm: aim("right", right(reach)),
    };
  }
  const slideHips = AutoMovieEngineVector3.prepareLerp(hips0, staged);
  const pressHips = AutoMovieEngineVector3.prepareLerp(staged, pressed);
  const raiseKnee = AutoMovieEngineVector3.prepareLerp(firstKnee, raisedKnee);
  const restKnee = AutoMovieEngineVector3.prepareLerp(raisedKnee, restedKnee);
  const plan: IAutoMovieMotionHumanActionPlan = {
    end: DURATION,
    contacts,
    events: [
      { name: "hands", time: PLACE * DURATION },
      { name: "pressed", time: PRESS * DURATION },
      { name: "knee", time: KNEE * DURATION },
      { name: "standing", time: DURATION },
    ],
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      const u: number = Math.max(0, Math.min(1, t / DURATION));
      function plant(
        posture: IAutoMovieMotionHumanPosture,
      ): IAutoMovieMotionHumanPosture {
        return u < STANCE_PREP
          ? posture
          : landFeet(
              posture,
              Math.min(1, (u - STANCE_PREP) / (STANCE - STANCE_PREP)),
            );
      }
      if (u >= KNEE) {
        const shaped = rise((u - KNEE) / (1 - KNEE));
        if (t > LET_GO * DURATION) return plant(shaped);
        if (t === LET_GO * DURATION) {
          const shown = armRest(shaped);
          function neutral(
            side: AutoMovieHumanSide,
          ): IAutoMovieHumanLimbGoal {
            return {
              point:
                shown[
                  AutoMovieEngineBoneIndex[
                    side === "left" ? "leftHand" : "rightHand"
                  ]
                ]!.worldPosition,
              rotation:
                shown[
                  AutoMovieEngineBoneIndex[
                    side === "left" ? "leftHand" : "rightHand"
                  ]
                ]!.worldRotation,
              bend: shown[
                AutoMovieEngineBoneIndex[
                  side === "left" ? "leftLowerArm" : "rightLowerArm"
                ]
              ]!.worldPosition,
            };
          }
          return plant({
            ...shaped,
            limbs: { leftArm: neutral("left"), rightArm: neutral("right") },
          });
        }
        return plant({ ...shaped, limbs: { ...shaped.limbs, ...arms(u) } });
      }
      let posture: IAutoMovieMotionHumanPosture;
      if (u <= PRESS) {
        const advance = share(Math.min(1, u / PLACE));
        const load = Math.max(0, (u - PLACE) / (PRESS - PLACE));
        const shaped = up(load);
        const hips = u < PLACE ? slideHips(advance) : pressHips(share(load));
        posture = shift(shaped, hipsOf(shaped), hips);
      } else {
        const overDeck = (u - PRESS) / (KNEE - PRESS);
        const shaped = over(Math.min(1, 2 * overDeck));
        const knee =
          overDeck < 0.5
            ? raiseKnee(share(2 * overDeck))
            : restKnee(share(2 * overDeck - 1));
        posture = shift(shaped, kneesOf(shaped), knee);
      }
      return { ...posture, limbs: { ...posture.limbs, ...arms(u, posture) } };
    },
  };

  // Each arm reaches from the entered arm onto the deck as one admitted
  // trajectory, bears there until the knee is down, and returns to the
  // rising key's arm by `LET_GO` (`trajectoryArmGoal`).
  const trajectory = trajectoryArmGoal({
    context,
    plan,
    side: "left",
    rest: prepareHumanArmAnglesAngles("left")(entry.pose),
    with: [
      {
        side: "right",
        rest: prepareHumanArmAnglesAngles("right")(entry.pose),
      },
    ],
    span: {
      start: 0,
      ready: PLACE * DURATION,
      relax: KNEE * DURATION,
      end: LET_GO * DURATION,
    },
  });
  const leftFingers = prepareHumanHandFingers("left", "flat", 0);
  const rightFingers = prepareHumanHandFingers("right", "flat", 0);
  function prepareFingers(
    source: IAutoMovieMotionHumanActionPlan,
  ): IAutoMovieMotionHumanActionPlan {
    function preparePosture(
      channels?: readonly AutoMovieMotionHumanChannel[],
    ): IAutoMovieMotionHumanActionPlan.Read {
      const read: IAutoMovieMotionHumanActionPlan.Read =
        channels === undefined
          ? source.posture
          : (source.preparePosture?.(channels) ?? source.posture);
      const left: boolean =
        channels === undefined || channels.includes("leftHand");
      const right: boolean =
        channels === undefined || channels.includes("rightHand");
      return (t, projection, evaluation): IAutoMovieMotionHumanPosture => {
        const posture = read(t, projection, evaluation);
        const u = t / DURATION;
        if (u <= 0 || u >= LET_GO) return posture;
        const weight = share(
          Math.max(0, Math.min(1, u / PLACE, (LET_GO - u) / (LET_GO - KNEE))),
        );
        const joints = { ...posture.joints };
        if (left) Object.assign(joints, leftFingers(weight));
        if (right) Object.assign(joints, rightFingers(weight));
        return { ...posture, joints };
      };
    }
    const { prepare, ...rest } = source;
    return {
      ...rest,
      posture: preparePosture(),
      preparePosture,
      ...(prepare === undefined
        ? {}
        : { prepare: () => prepareFingers(prepare.call(source)) }),
    };
  }
  return prepareFingers(trajectory);
}
