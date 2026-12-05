import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionPlan, IAutoMovieVector3, IAutoMovieMotionHumanPosture, IAutoMovieMotionHumanContactWindow, AutoMovieHumanSide } from "@automovie/interface";
import type { IHumanPlan } from "../../action-preparation/IHumanPlan";
import { prepareSurfaceStroke } from "../../surface-swim/prepareSurfaceStroke";
import { prepareExerciseKeyFrom } from "../../exercise-keys/prepareExerciseKeyFrom";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_MATERIAL_CONTACT_NORMAL } from "../../material-contact/geometry/HUMAN_MATERIAL_CONTACT_NORMAL";
import { humanFrameForward } from "../../floor-support/crawl/humanFrameForward";

import type { Context as AquaticPostureContext } from "../../aquatic-support/aquatic-posture/Context";
import type { RaceKind } from "./RaceKind";
import type { IEdge as IAquaticPoolEdge } from "./IEdge";
import { laneEdge as aquaticPoolLaneEdge } from "./laneEdge";
import { departure as aquaticDiveDeparture } from "../aquatic-dive/departure";
import type { RaceStroke } from "./RaceStroke";
import { prepareAlong as aquaticPosturePrepareAlong } from "../../aquatic-support/aquatic-posture/prepareAlong";
import type { ISurface as IHumanSupportStepPlantsSurface } from "../../carrier-support/human-support-step-plants/ISurface";
import { wallRotation } from "./wallRotation";
import { prepareKey as aquaticPosturePrepareKey } from "../../aquatic-support/aquatic-posture/prepareKey";
import type { IContactPair as IAquaticWallContactContactPair } from "../aquatic-wall-contact/IContactPair";
import { prepare as aquaticWallContactPrepare } from "../aquatic-wall-contact/prepare";
import { translate as aquaticPostureTranslate } from "../../aquatic-support/aquatic-posture/translate";
import { blend as aquaticPostureBlend } from "../../aquatic-support/aquatic-posture/blend";
import { prepareKey as aquaticWallContactPrepareKey } from "../aquatic-wall-contact/prepareKey";

/*
 * Pool racing starts, stroke and wall reversal. World Aquatics distinguishes
 * crawl wall contact from the simultaneous separated breaststroke touch (7.7).
 * Puel et al. (PMID 22176710) motivate separating rotation, plant and push.
 */

/**
 * Pool race with an authored short trajectory, resolved wall contacts and a
 * reused stroke cycle on either trajectory.
 */
export function race(
  context: AquaticPostureContext,
  water: number,
  kind: RaceKind,
): IAutoMovieMotionHumanActionPlan {
  const { body, entry } = context;
  const forward: IAutoMovieVector3 = humanFrameForward(entry.posture.yaw);
  const support: string | undefined = context.params.support;
  const edge: IAquaticPoolEdge | undefined =
    support === undefined ? undefined : aquaticPoolLaneEdge(context, support, forward);
  const distance: number = edge?.distance ?? context.params.wall ?? 6;
  AutoMovieMotionHumanRefusal.Bound.above("wall", distance, 3, "m");
  const flight: ReturnType<typeof aquaticDiveDeparture> =
    aquaticDiveDeparture(context, water, false);
  const breast: boolean = kind === "breaststrokeStartTurn";
  const stroke: RaceStroke = breast ? "breaststroke" : "frontCrawl";
  const inbound: IHumanPlan = prepareSurfaceStroke({
    ...context,
    params: { kind: stroke, water, count: 2 },
  });
  const outbound: IHumanPlan = prepareSurfaceStroke({
    ...context,
    entry: {
      ...entry,
      posture: { ...entry.posture, yaw: entry.posture.yaw + 180 },
    },
    params: { kind: stroke, water, count: 1 },
  });
  const tBreakout: number = flight.entry + 0.55;
  const tApproach: number = tBreakout + inbound.end;
  const tTouch: number = tApproach + 0.28;
  const tPlant: number = tTouch + (breast ? 0.43 : 0.35);
  const tPush: number = tPlant + 0.2;
  const tResume: number = tPush + 0.56;
  const duration: number = tResume + outbound.end;
  const along: ReturnType<typeof aquaticPosturePrepareAlong> =
    aquaticPosturePrepareAlong(entry.posture);
  const wall: IAutoMovieVector3 = along(distance, water - 0.32);
  const virtual: IHumanSupportStepPlantsSurface = {
    origin: wall,
    rotation: wallRotation(forward),
    width: Infinity,
    depth: Infinity,
  };
  function at(t: number): IHumanSupportStepPlantsSurface {
    return edge?.face(t) ?? virtual;
  }
  const keyed: ReturnType<typeof aquaticPosturePrepareKey> =
    aquaticPosturePrepareKey(entry.posture);
  const exercise = prepareExerciseKeyFrom(body);
  const tuck: IAutoMovieMotionHumanPosture = keyed(
    exercise(
      { pitch: breast ? 47 : 160, spine: [22, 0, 0] },
      {
        hip: 65,
        knee: 95,
        shoulder: 40,
        raise: 16,
        elbow: 75,
      },
    ),
    along(distance - 0.55, water - 0.57),
  );
  const handKey: IAutoMovieMotionHumanPosture = breast
    ? keyed(
        exercise(
          { pitch: 85 },
          {
            shoulder: 160,
            raise: 8,
            elbow: 14,
            ankle: -18,
            knee: 18,
          },
        ),
        tuck.root,
      )
    : tuck;
  const touchFace: IHumanSupportStepPlantsSurface = at(tTouch);
  const hands: IAquaticWallContactContactPair | undefined = breast
    ? aquaticWallContactPrepare(context, "Hand", handKey, touchFace, {
        ...wall,
        y: water - 0.07,
      })
    : undefined;
  const approaching: IAutoMovieMotionHumanPosture =
    hands === undefined ? tuck : hands.make(hands.start, touchFace);
  const handClearance: number[] | undefined = hands?.verify(
    approaching,
    touchFace,
  );
  const plantKey: IAutoMovieMotionHumanPosture = keyed(
    exercise(
      {
        yaw: 180,
        pitch: 68,
        spine: [14, 0, 0],
      },
      {
        hip: 50,
        spread: 8,
        knee: 95,
        ankle: 10,
        shoulder: 165,
        raise: 8,
        elbow: 10,
      },
    ),
    tuck.root,
  );
  const plantFace: IHumanSupportStepPlantsSurface = at(tPlant);
  const feet: IAquaticWallContactContactPair = aquaticWallContactPrepare(
    context,
    "Foot",
    plantKey,
    plantFace,
    wall,
  );
  const planted: IAutoMovieMotionHumanPosture = feet.make(
    feet.start,
    plantFace,
  );
  const pushFace: IHumanSupportStepPlantsSurface = at(tPush);
  const pushKey: IAutoMovieMotionHumanPosture = feet.center(
    keyed(
      exercise(
        { yaw: 180, pitch: 89 },
        {
          hip: 3,
          spread: 4,
          knee: 14,
          ankle: -29,
          shoulder: 172,
          raise: 7,
          elbow: 5,
        },
      ),
      planted.root,
    ),
    pushFace,
  );
  const pushing: IAutoMovieMotionHumanPosture = feet.make(pushKey, pushFace);

  const inboundStart: IAutoMovieVector3 = along(
    1.55,
    inbound.posture(0).root.y,
  );
  const inboundEnd: IAutoMovieVector3 = along(
    distance - 1.1,
    inbound.posture(inbound.end).root.y,
  );
  const outboundOpening: IAutoMovieMotionHumanPosture = outbound.posture(0);
  const outboundStart: IAutoMovieVector3 = along(
    distance - 1.65,
    outboundOpening.root.y,
  );
  const outShift: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    outboundStart,
    outboundOpening.root,
  );
  const incoming = AutoMovieEngineVector3.prepareLerp(
    inboundStart,
    inboundEnd,
  );
  function swimIn(t: number): IAutoMovieMotionHumanPosture {
    const shaped: IAutoMovieMotionHumanPosture = inbound.posture(t);
    const root: IAutoMovieVector3 = incoming(t / inbound.end);
    return aquaticPostureTranslate(shaped, { ...root, y: shaped.root.y });
  }
  function swimOut(t: number): IAutoMovieMotionHumanPosture {
    const shaped: IAutoMovieMotionHumanPosture =
      t === 0 ? outboundOpening : outbound.posture(t);
    return aquaticPostureTranslate(
      shaped,
      AutoMovieEngineVector3.add(shaped.root, outShift),
    );
  }
  const entering: ReturnType<typeof aquaticPostureBlend> =
    aquaticPostureBlend(body, flight.immersed, swimIn(0));
  const key: ReturnType<typeof aquaticWallContactPrepareKey> =
    aquaticWallContactPrepareKey(context);
  const touched: IAutoMovieMotionHumanPosture =
    hands === undefined ? approaching : key(approaching);
  const reach: ReturnType<typeof aquaticPostureBlend> = aquaticPostureBlend(
    body,
    swimIn(inbound.end),
    touched,
  );
  const turn: ReturnType<typeof aquaticPostureBlend> = aquaticPostureBlend(
    body,
    touched,
    key(planted),
  );
  const push: ReturnType<typeof aquaticPostureBlend> = aquaticPostureBlend(
    body,
    feet.start,
    pushKey,
  );
  const glide: ReturnType<typeof aquaticPostureBlend> = aquaticPostureBlend(
    body,
    key(pushing),
    swimOut(0),
  );

  function pressed(t: number): IAutoMovieMotionHumanPosture {
    return feet.make(push((t - tPlant) / (tPush - tPlant)), at(t));
  }
  const footClearance: number[] = feet.verify(planted, plantFace);
  for (const share of [0.25, 0.5, 0.75, 1]) {
    const t: number = tPlant + (tPush - tPlant) * share;
    feet.verify(pressed(t), at(t));
  }
  const wallSupport = {
    kind: "prop" as const,
    subject: support!,
    ...(edge?.point === "wall" ? { point: edge.point } : {}),
  };
  // The hands touch once and the feet retain their own anchors until push-off.
  const wallContacts: IAutoMovieMotionHumanContactWindow[] =
    context.params.support === undefined
      ? []
      : (["left", "right"] as const).flatMap(
          (
            side: AutoMovieHumanSide,
            index: number,
          ): IAutoMovieMotionHumanContactWindow[] => [
            ...(breast
              ? [
                  {
                    part: `${side}Hand` as const,
                    kind: "strike" as const,
                    start: tTouch / duration,
                    end: tTouch / duration,
                    support: wallSupport,
                    ...(edge?.point === "wall"
                      ? {
                          material: {
                            bone: `${side}Hand` as const,
                            point: hands!.anchor[index]!,
                            normal: HUMAN_MATERIAL_CONTACT_NORMAL,
                            clearance: handClearance![index]!,
                          },
                        }
                      : {}),
                  },
                ]
              : []),
            {
              part: `${side}Foot` as const,
              kind: "bear",
              start: tPlant / duration,
              end: tPush / duration,
              support: wallSupport,
              ...(edge?.point === "wall"
                ? {
                    material: {
                      bone: `${side}Foot` as const,
                      point: feet.anchor[index]!,
                      normal: HUMAN_MATERIAL_CONTACT_NORMAL,
                      clearance: footClearance[index]!,
                    },
                  }
                : {}),
            },
          ],
        );

  return {
    end: duration,
    events: [
      { name: "takeOff", time: flight.release },
      { name: "waterEntry", time: flight.entry },
      { name: "breakout", time: tBreakout },
      { name: breast ? "twoHandTouch" : "tumble", time: tTouch },
      { name: "wallPlant", time: tPlant },
      { name: "pushOff", time: tPush },
      { name: "resumeStroke", time: tResume },
      { name: "relax", time: duration },
    ],
    contacts: [
      ...flight.contacts.map(
        (
          contact: IAutoMovieMotionHumanContactWindow,
        ): IAutoMovieMotionHumanContactWindow => ({
          ...contact,
          end: flight.release / duration,
        }),
      ),
      ...wallContacts,
    ],
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      t = Math.min(duration, Math.max(0, t));
      if (t < flight.entry) return flight.posture(t);
      if (t < tBreakout)
        return entering((t - flight.entry) / (tBreakout - flight.entry));
      if (t < tApproach) return swimIn(t - tBreakout);
      if (t < tTouch) return reach((t - tApproach) / (tTouch - tApproach));
      if (t < tPlant) return turn((t - tTouch) / (tPlant - tTouch));
      if (t <= tPush) return pressed(t);
      if (t < tResume) return glide((t - tPush) / (tResume - tPush));
      return swimOut(t - tResume);
    },
  };
}
