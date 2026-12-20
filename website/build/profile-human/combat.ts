import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import { SceneBuild } from "@automovie/gallery";
import { PlaygroundBodies } from "@automovie/gallery/compute";
import type { IAutoMovieMotionPerformance } from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanExchange,
  AutoMovieMotionHumanHandling,
  AutoMovieMotionHumanHostage,
  AutoMovieMotionHumanMeeting,
} from "@automovie/motions";

import { admitted, origin, profileEntityLocation } from "../profile-entities/plan";
import { held, humanPlan, inHand, pose, rigProp, site, stage, stock, type HumanCases } from "./stage";

/** A knife with grip, bladeHandle and point affordances for hostage pairs. */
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
  const { act, at, person }: typeof SceneBuild = SceneBuild;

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
  cases.set("hostageHold", humanPlan([
    person("holder", "m1", 0, 0, 0, [
      act("hostageHold", {
        partner: "victim",
        arm: "chest",
        weapon: { prop: "knife", point: "point", hand: "right", region: "templeRight" },
        back: 0.6,
        duration: 2,
      }, { anchor: "hold1" }),
    ]),
    person("victim", "m1", 0, 0.32, 0, [
      act("held", { partner: "holder", of: "hold1" }),
    ]),
  ], () => [hostageKnife("holder")]));

  // Paired disarm and yieldWeapon transferring knife custody at taken.
  cases.set("disarm", {
    motions: ["disarm", "yieldWeapon"],
    actionCount: 2,
    prepare: () => {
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
      const defenderChain = AutoMovieMotionHumanChain.subject("defender").play({
        id: "disarm1",
        location: profileEntityLocation,
        ...AutoMovieMotionHumanHostage.disarm(disarmProps),
      });
      const attackerChain = AutoMovieMotionHumanChain.subject("attacker").play({
        id: "yield1",
        location: profileEntityLocation,
        ...AutoMovieMotionHumanHostage.yieldWeapon(disarmProps),
      });
      const compiler = new AutoMovieCompiler();
      try {
        const film = admitted(compiler.motion.prepare({
          type: "performance",
          id: "profile-human-disarm",
          location: profileEntityLocation,
          props: [hostageKnife("attacker")],
          performers: [
            {
              id: "defender",
              location: profileEntityLocation,
              seed: "disarm",
              source: {
                type: "spawn",
                subject: PlaygroundBodies.source("m1", "defender"),
                frame: origin,
              },
              profile: { proficiency: { type: "level", level: "trained" } },
              actions: defenderChain.actions,
            },
            {
              id: "attacker",
              location: profileEntityLocation,
              seed: "disarm",
              source: {
                type: "spawn",
                subject: PlaygroundBodies.source("m1", "attacker"),
                frame: {
                  position: { x: -0.25, y: 0, z: 0.52 },
                  rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(180),
                },
              },
              profile: { proficiency: { type: "level", level: "trained" } },
              actions: attackerChain.actions,
            },
          ],
        }, { keypoints: ["defender", "attacker"] }));
        const channels = [
          (time: number) => admitted(film.read({ filmSecond: time })).performers[0]!,
          (time: number) => admitted(film.read({ filmSecond: time })).performers[1]!,
          (time: number) => admitted(film.prop("knife", { filmSecond: time })),
        ];
        return { duration: film.interval.end, read: (time: number) => channels.map((read) => read(time)) };
      } finally {
        compiler.close();
      }
    },
  });

  // Use the performer's actual entry grip and final playback readers.
  function melee(
    name: "knifeSlash" | "knifeBackslash" | "knifeStab" | "stabOverhand" | "clubStrike",
    propName: string,
    producer: "createSword" | "createClub",
    kind: string,
    siteId: string = "grip",
  ): void {
    stage(cases, act(name, { blade: propName }), () => [
      inHand(propName, producer, siteId, "right", { kind }),
    ]);
  }
  melee("knifeSlash", "knife", "createSword", "knife");
  melee("knifeBackslash", "knife", "createSword", "knife");
  melee("knifeStab", "knife", "createSword", "knife");
  melee("stabOverhand", "knife", "createSword", "knife", "reverseGrip");
  melee("clubStrike", "bat", "createClub", "bat");

  // Taken blade kept on the defending parry that stopped the lunge (matching longsword-bout).
  const hipSheath = (subject: string, wearer: string, kind: string): IAutoMovieMotionPerformance.IProp => ({
    ...stock(subject, "createSword", origin, { kind }),
    worn: {
      subject: wearer,
      bone: "hips",
      offset: { position: { x: 0.17, y: 0.05, z: 0.08 }, rotation: { x: 1, y: 0, z: 0, w: 0 } },
    },
  });
  cases.set("taken", humanPlan([
    person("red", "m1", 0, 0, 0, [
      act("pickUp", { prop: "swordR", handle: "grip", use: SceneBuild.BLADE_USE }),
      act("lunge", { blade: "swordR", target: at("blu", "chestLeft"), outcome: "parried" }, { anchor: "lunge" }),
      act("taken", { blade: "swordR", against: "parry" }),
    ]),
    person("blu", "m2", 0, 2.2, 180, [
      act("pickUp", { prop: "swordB", handle: "grip", use: SceneBuild.BLADE_USE }),
      act("parry", { blade: "swordB", against: "lunge" }, { anchor: "parry", sync: { of: "lunge", align: "stroke" } }),
    ]),
  ], () => [
    hipSheath("swordR", "red", "longsword"),
    hipSheath("swordB", "blu", "longsword"),
  ]));

  // Synchronized two-performer handover using AutoMovieMotionHumanChain.together.
  cases.set("handOver", {
    motions: ["stand", "pickUp", "handOver", "receive"],
    actionCount: 5,
    prepare: () => {
      const bottle = stock("bottle", "createDrinkware", pose(-0.22, 0.9, 0.3), { kind: "waterBottle" });
      const meeting = AutoMovieMotionHumanMeeting.share({
        kind: "handover",
        prop: "bottle",
        width: 0.06,
        dwell: 0.4,
        roles: [
          { name: "giver", subject: "a", side: "right" },
          { name: "receiver", subject: "b", side: "right" },
        ],
      });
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
        meeting,
      };
      const [receiveChain, handOverChain] = AutoMovieMotionHumanChain.together([
        {
          chain: AutoMovieMotionHumanChain.subject("b").play({
            id: "stand-b",
            location: profileEntityLocation,
            ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
          }),
          playing: {
            id: "receive",
            location: profileEntityLocation,
            ...AutoMovieMotionHumanExchange.receive(handover),
          },
        },
        {
          chain: AutoMovieMotionHumanChain.subject("a")
            .play({
              id: "stand-a",
              location: profileEntityLocation,
              ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
            })
            .play({
              id: "pickUp",
              location: profileEntityLocation,
              ...AutoMovieMotionHumanHandling.pickUp({ prop: "bottle", handle: "body", hand: "right" }),
            }),
          playing: {
            id: "handOver",
            location: profileEntityLocation,
            ...AutoMovieMotionHumanExchange.handOver(handover),
          },
        },
      ] as const);
      const actionsBySubject = new Map([
        ["a", handOverChain!.actions],
        ["b", receiveChain!.actions],
      ]);
      const compiler = new AutoMovieCompiler();
      try {
        const film = admitted(compiler.motion.prepare({
          type: "performance",
          id: "profile-human-handover",
          location: profileEntityLocation,
          props: [bottle],
          performers: (["a", "b"] as const).map((subject, i) => ({
            id: subject,
            location: profileEntityLocation,
            seed: "handOver",
            source: {
              type: "spawn",
              subject: PlaygroundBodies.source("m1", subject),
              frame: {
                position: { x: 0, y: 0, z: 0.85 * i },
                rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(180 * i),
              },
            },
            profile: { proficiency: { type: "level", level: "trained" } },
            actions: actionsBySubject.get(subject)!,
          })),
        }, { keypoints: ["a", "b"] }));
        const channels = [
          (time: number) => admitted(film.read({ filmSecond: time })).performers[0]!,
          (time: number) => admitted(film.read({ filmSecond: time })).performers[1]!,
          (time: number) => admitted(film.prop("bottle", { filmSecond: time })),
        ];
        return { duration: film.interval.end, read: (time: number) => channels.map((read) => read(time)) };
      } finally {
        compiler.close();
      }
    },
  });
}
