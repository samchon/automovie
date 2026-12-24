import { SceneBuild } from "@automovie/gallery";
import type { IAutoMovieMotionPerformance } from "@automovie/interface";
import {
  type AutoMovieMotionHumanExchange,
  type AutoMovieMotionHumanHostage,
  AutoMovieMotionHumanMeeting,
} from "@automovie/motions";

import { origin, profileEntityLocation } from "../entities/plan";
import { PROFILE_SPECIMENS } from "../profileSpecimens";
import { held, humanPlan, inHand, pose, rigProp, site, stage, stock, type HumanCases } from "./stage";

/**
 * A knife with grip, bladeHandle and point affordances for hostage pairs.
 *
 * @todo Waits for a knife of the archetypes that is taken by its handle and by
 *   its blade. Then that knife replaces this rig.
 */
function hostageKnife(holder: string): IAutoMovieMotionPerformance.IProp {
  return rigProp(
    "knife",
    origin,
    [
      site("grip", "handle", { x: 0, y: 0, z: 0 }),
      site("bladeHandle", "handle", { x: 0, y: 0, z: 0.04 }),
      site("point", "surface", { x: 0, y: 0, z: 0.16 }),
    ],
    [{
      id: "handle",
      material: "metal",
      kind: "capsule",
      transform: origin,
      radius: 0.015,
      halfLength: 0.05,
    }],
    {
      points: {
        grip: { point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 } },
        bladeHandle: { point: { x: 0, y: 0, z: 0.04 }, normal: { x: 0, y: 1, z: 0 } },
        point: { point: { x: 0, y: 0, z: 0.16 }, normal: { x: 0, y: 0, z: 1 } },
      },
      held: { subject: holder, side: "right", site: "grip" },
    },
  );
}

/** Staged melee, hostage, darts, taken-blade and paired handover fixtures. */
export function combat(cases: HumanCases): void {
  const { act, person }: typeof SceneBuild = SceneBuild;

  // Darts release on the authored delivery clock.
  stage(cases, act("throwDart", {
    dart: "dart",
    side: "right",
    board: { type: "site", entity: "board", site: "bull" },
    flight: 0.25,
    prepare: 0.375,
    deliver: 0.125,
    follow: 0.125,
    recover: 1.375,
    ready: { rightUpperArm: [65, 0, 0], rightLowerArm: [100, 0, 0] },
    released: { rightUpperArm: [65, 0, 0], rightLowerArm: [55, 0, 0] },
    followed: { rightUpperArm: [65, 0, 0], rightLowerArm: [30, 0, 0] },
  }), () => [
    held("dart", "right"),
    {
      id: "board",
      location: profileEntityLocation,
      frame: pose(0, 1.7, 2.5),
      points: { bull: { point: origin.position, normal: { x: 0, y: 0, z: -1 } } },
    },
  ]);

  // Paired hostage hold and held actions sharing the holder's anchor.
  const hostageProps: AutoMovieMotionHumanHostage.IHold = {
    approach: 0.4,
    hold: 2,
    withdraw: 0.4,
    holder: { performer: "holder", action: "hold1" },
    hostage: { performer: "victim", action: "held1" },
    route: { target: { type: "world", transform: pose(0, 0, -0.6) } },
    holds: [{
      kind: "grip",
      effector: { type: "hand", side: "left", surface: "palm" },
      on: { type: "site", entity: "victim", site: "chest" },
    }],
    follows: [{
      kind: "bear",
      effector: { type: "back" },
      on: { type: "site", entity: "holder", site: "chest" },
    }],
    weapon: {
      prop: "knife",
      point: "point",
      side: "right",
      target: { type: "site", entity: "victim", site: "templeRight" },
    },
  };
  cases.set("hostageHold", humanPlan([
    person("holder", "m1", 0, 0, 0, [
      act("hostageHold", hostageProps, { anchor: "hold1" }),
    ]),
    person("victim", "m1", 0, 0.32, 0, [
      act("held", hostageProps, { anchor: "held1" }),
    ]),
  ], () => [hostageKnife("holder")]));

  // Paired disarm and yieldWeapon transferring knife custody at taken.
  const disarmProps: AutoMovieMotionHumanHostage.IDisarm = {
    approach: 0.5,
    hold: 1,
    withdraw: 0.4,
    defender: { performer: "defender", action: "disarm1" },
    armed: { performer: "attacker", action: "yield1" },
    weapon: "knife",
    handle: "grip",
    hand: "right",
    armedHand: "right",
    wrist: "wristRight",
    forearm: "forearmRight",
    outcome: "taken",
  };
  cases.set("disarm", humanPlan([
    person("defender", "m1", 0, 0, 0, [
      act("disarm", disarmProps, { anchor: "disarm1" }),
    ]),
    person("attacker", "m1", -0.25, 0.52, 180, [
      act("yieldWeapon", disarmProps, { anchor: "yield1" }),
    ]),
  ], () => [hostageKnife("attacker")]));

  // Use the performer's actual entry grip and final playback readers.
  const meleeAttack = {
    target: { type: "world" as const, transform: pose(0, 1.25, 0.65) },
    outcome: { type: "land" as const },
    side: "right" as const,
    speed: 6,
    delivery: 0.2,
    follow: 0.12,
    followSeconds: 0.15,
    recovery: 0.35,
  };
  const meleeSwing = {
    ...meleeAttack,
    swing: 0.25,
    windup: { target: { type: "world" as const, transform: pose(-0.3, 1.5, 0.2) } },
    windupSeconds: 0.25,
  };
  function melee(
    action: SceneBuild.Action,
    propName: string,
    producer: "createSword" | "createClub",
    specimen: Record<string, unknown>,
    siteId: string = "grip",
  ): void {
    stage(cases, action, () => [
      inHand(propName, producer, siteId, "right", specimen),
    ]);
  }
  const { knife, bat } = PROFILE_SPECIMENS;
  melee(act("knifeSlash", { blade: "knife", ...meleeSwing }), "knife", "createSword", knife);
  melee(act("knifeBackslash", { blade: "knife", ...meleeSwing }), "knife", "createSword", knife);
  melee(act("knifeStab", { blade: "knife", ...meleeAttack }), "knife", "createSword", knife);
  melee(act("stabOverhand", { blade: "knife", ...meleeSwing }), "knife", "createSword", knife, "reverseGrip");
  melee(act("clubStrike", { blade: "bat", ...meleeSwing }), "bat", "createClub", bat);

  // Taken blade kept on the defending parry that stopped the lunge (matching longsword-bout).
  const hipSheath = (subject: string, wearer: string, kind: string): IAutoMovieMotionPerformance.IProp => ({
    ...stock(subject, "createSword", origin, { kind }),
    worn: {
      subject: wearer,
      bone: "hips",
      offset: { position: { x: 0.17, y: 0.05, z: 0.08 }, rotation: { x: 1, y: 0, z: 0, w: 0 } },
    },
  });
  const bladeAxis = { from: "grip", to: "point" } as const;
  cases.set("taken", humanPlan([
    person("red", "m1", 0, 0, 0, [
      // The attacker settles the grip longer, so the defender has time to raise
      // the parry onto the stroke.
      act("pickUp", {
        prop: "swordR", handle: "grip", hand: "right", lift: 0, use: SceneBuild.BLADE_USE,
        reach: 0.45, gripClosed: 0.3,
      }),
      act("lunge", {
        blade: "swordR",
        side: "right",
        lead: "right",
        travel: 0.55,
        target: { type: "site", entity: "blu", site: "chestLeft" },
        outcome: { type: "land" },
        speed: 7,
        through: { x: 0, y: 0, z: 1 },
        delivery: 0.25,
        follow: 0,
        followSeconds: 0,
        recovery: 0.35,
      }, { anchor: "lunge" }),
      act("taken", {
        blade: "swordR",
        side: "right",
        axis: bladeAxis,
        along: 0.5,
        against: { performer: "blu", action: "parry" },
        share: 0.5,
        until: { performer: "blu", action: "parry" },
      }),
    ]),
    person("blu", "m2", 0, 2.2, 180, [
      act("pickUp", {
        prop: "swordB", handle: "grip", hand: "right", lift: 0, use: SceneBuild.BLADE_USE,
        reach: 0.45, gripClosed: 0.12,
      }),
      act("parry", {
        blade: "swordB",
        side: "right",
        axis: bladeAxis,
        along: 0.5,
        line: { against: { performer: "red", action: "lunge" }, share: 0.5 },
        approach: 0.35,
        hold: 0.6,
      }, { anchor: "parry", sync: { of: "lunge", align: "stroke" } }),
    ]),
  ], () => [
    hipSheath("swordR", "red", "longsword"),
    hipSheath("swordB", "blu", "longsword"),
  ]));

  // The receiver starts with the giver, who first takes the bottle from its place.
  const handover: AutoMovieMotionHumanExchange.IHandover = {
    giver: "a",
    receiver: "b",
    giverAction: "handOver",
    receiverAction: "receive",
    giverHand: "right",
    receiverHand: "right",
    prop: "bottle",
    handle: "body",
    outcome: "transfer",
    meeting: AutoMovieMotionHumanMeeting.share({
      kind: "handover",
      prop: "bottle",
      width: 0.06,
      dwell: 0.4,
      roles: [
        { name: "giver", subject: "a", side: "right" },
        { name: "receiver", subject: "b", side: "right" },
      ],
    }),
    approach: 0.45,
    release: 0.45,
  };
  cases.set("handOver", humanPlan([
    person("a", "m1", 0, 0, 0, [
      act("stand", { hold: 0.3 }),
      act("pickUp", { prop: "bottle", handle: "body", hand: "right", lift: 0 }),
      act("handOver", handover, { anchor: "handOver" }),
    ]),
    person("b", "m1", 0, 0.85, 180, [
      act("stand", { hold: 0.3 }),
      act("receive", handover, { anchor: "receive", sync: { of: "handOver" } }),
    ]),
  ], () => [stock("bottle", "createDrinkware", pose(-0.22, 0.9, 0.3), PROFILE_SPECIMENS.waterBottle)]));
}
