import { AutoMovieCoreBoneIndex, AutoMovieCoreRandom } from "@automovie/core";
import { SceneBuild } from "@automovie/gallery";
import { PlaygroundBodies } from "@automovie/gallery/compute";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanProp,
  IAutoMovieRandom,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanExchange,
  AutoMovieMotionHumanHandling,
  AutoMovieMotionHumanHostage,
  AutoMovieMotionHumanMelee,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";

import { admitted, origin } from "../profile-entities/plan";
import { held, humanPlan, pose, site, stage, stock, type HumanCases } from "./stage";

/** A knife with grip, bladeHandle and point affordances for hostage pairs. */
function hostageKnife(holder: string): IAutoMovieMotionHumanProp {
  return {
    subject: "knife",
    frame: origin,
    shapes: [{
      id: "handle",
      material: "metal",
      kind: "capsule",
      transform: origin,
      radius: 0.015,
      halfLength: 0.05,
    }],
    points: {
      grip: { point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 } },
      bladeHandle: { point: { x: 0, y: 0, z: 0.04 }, normal: { x: 0, y: 1, z: 0 } },
      point: { point: { x: 0, y: 0, z: 0.16 }, normal: { x: 0, y: 0, z: 1 } },
    },
    affordances: [
      site("grip", "handle", { x: 0, y: 0, z: 0 }),
      site("bladeHandle", "handle", { x: 0, y: 0, z: 0.04 }),
      site("point", "surface", { x: 0, y: 0, z: 0.16 }),
    ],
    held: { subject: holder, side: "right", site: "grip" },
  };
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
      subject: "board",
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
      const body = PlaygroundBodies.get("m1").body;
      const defenderChain = AutoMovieMotionHumanChain.subject("defender").play({
        name: "disarm",
        anchor: "disarm1",
        template: AutoMovieMotionHumanHostage.disarm,
        params: {
          partner: "attacker",
          prop: "knife",
          kind: "knife",
          armed: "right",
          hand: "right",
          lever: 0.5,
        },
      });
      const attackerChain = AutoMovieMotionHumanChain.subject("attacker").play({
        name: "yieldWeapon",
        template: AutoMovieMotionHumanHostage.yieldWeapon,
        params: {
          partner: "defender",
          of: "disarm1",
          prop: "knife",
          armed: "right",
        },
      });
      const film = admitted(AutoMovieMotionHumanPerformance.prepare({
        seed: "disarm",
        performers: [
          { subject: "defender", body, at: { x: 0, y: 0, z: 0 }, yaw: 0, proficiency: { type: "level", level: "trained" } },
          { subject: "attacker", body, at: { x: -0.25, y: 0, z: 0.52 }, yaw: 180, proficiency: { type: "level", level: "trained" } },
        ],
        props: [hostageKnife("attacker")],
        composition: defenderChain.with(attackerChain).node,
      }));
      const channels = [film.pose("defender"), film.pose("attacker"), film.prop("knife")];
      return { duration: film.end, read: (time: number) => channels.map((read) => read(time)) };
    },
  });

  // Melee rows prepared directly with a held weapon matching AutoMovieMotionHumanMelee.test.ts.
  function melee(
    name: "knifeSlash" | "knifeBackslash" | "knifeStab" | "stabOverhand" | "clubStrike",
    propName: string,
    producer: "createSword" | "createClub",
    kind: string,
    siteId?: string,
  ): void {
    cases.set(name, {
      motions: [name],
      actionCount: 1,
      prepare: () => {
        const body = PlaygroundBodies.get("m1").body;
        const standing = admitted(AutoMovieMotionHumanPerformance.prepare({
          seed: name,
          performers: [{
            subject: "a", body, at: origin.position, yaw: 0,
            proficiency: { type: "level", level: "trained" },
          }],
          composition: { type: "sequence", parts: [] },
        }));
        const entryPose = standing.pose("a")(0);
        const entryPosture = standing.posture("a")(0);
        const entryBones = standing.bones("a")(0);
        const foot = (side: AutoMovieHumanSide) => {
          const b = entryBones[AutoMovieCoreBoneIndex[`${side}Foot`]]!;
          return {
            ankle: b.worldPosition,
            rotation: b.worldRotation,
            planted: true,
            velocity: origin.position,
            acceleration: origin.position,
            spin: origin.position,
          };
        };
        const weapon = stock(propName, producer, pose(-0.25, 0.9, 0.2), { kind });
        const p = 2 / 3;
        const params = { blade: propName };
        const context: IAutoMovieMotionHumanActionContext<typeof params> = {
          subject: "a",
          body,
          params,
          skill: {
            p,
            seed: name,
            axes: {
              timing: p, path: p, balance: p, guard: p, power: p,
              speed: p, recovery: p, reaction: p, anticipation: p, sequencing: p,
            },
          },
          entry: {
            time: 0,
            pose: entryPose,
            velocity: { joints: [], spins: [], linear: origin.position, angular: origin.position },
            acceleration: origin.position,
            posture: entryPosture,
            feet: { left: foot("left"), right: foot("right") },
            supports: [
              { part: "leftFoot", kind: "plant", support: { kind: "ground" } },
              { part: "rightFoot", kind: "plant", support: { kind: "ground" } },
            ],
            base: { kind: "standing" },
            holds: { right: propName },
            ...(siteId === undefined ? {} : { holdSites: { right: { site: siteId } } }),
            uses: {},
          },
          offset: 0,
          // The solo fixture has no scheduling pass left. Its aim and prop
          // readers are final, so prepare the same segments playback uses.
          settled: true,
          prepareAim: () => () => ({
            success: true,
            value: { point: { x: 0, y: 1.4, z: 1.2 }, normal: { x: 0, y: 0, z: -1 } },
          }),
          action: () => ({ success: false, value: null, errors: [] }),
          performer: () => { throw new Error(`No partner in ${name} fixture`); },
          prop: () => ({ prop: weapon, frame: () => weapon.frame, state: () => ({}) }),
          meeting: () => { throw new Error(`No meeting in ${name} fixture`); },
          cue: () => ({ success: true, value: [] }),
          obstacles: () => [],
          random: (channel?: string): IAutoMovieRandom =>
            AutoMovieCoreRandom.createRandom(AutoMovieCoreRandom.deriveSeed(name, "a", "unit", "1", channel ?? "")),
          series: (channel?: string) => ({
            random: AutoMovieCoreRandom.createRandom(AutoMovieCoreRandom.deriveSeed(name, "a", "unit", "series", channel ?? "")),
            index: 1,
          }),
        };
        const plan = admitted(AutoMovieMotionHumanMelee[name](context));
        const evaluate = AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
        return {
          duration: plan.end,
          read: (time: number) => evaluate(time, [], undefined, entryPosture),
        };
      },
    });
  }
  melee("knifeSlash", "knife", "createSword", "knife");
  melee("knifeBackslash", "knife", "createSword", "knife");
  melee("knifeStab", "knife", "createSword", "knife");
  melee("stabOverhand", "knife", "createSword", "knife", "reverseGrip");
  melee("clubStrike", "bat", "createClub", "bat");

  // Taken blade kept on the defending parry that stopped the lunge (matching longsword-bout).
  const hipSheath = (subject: string, wearer: string, kind: string): IAutoMovieMotionHumanProp => ({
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
      const body = PlaygroundBodies.get("m1").body;
      const bottle = stock("bottle", "createDrinkware", pose(-0.22, 0.9, 0.3), { kind: "waterBottle" });
      const film = admitted(AutoMovieMotionHumanPerformance.prepare({
        seed: "handOver",
        performers: (["a", "b"] as const).map((subject, i) => ({
          subject,
          body,
          at: { x: 0, y: 0, z: 0.85 * i },
          yaw: 180 * i,
          proficiency: { type: "level", level: "trained" },
        })),
        props: [bottle],
        composition: AutoMovieMotionHumanChain.together([
          {
            chain: AutoMovieMotionHumanChain.subject("b").play({
              name: "stand",
              template: AutoMovieMotionHumanEveryday.stand,
              params: { hold: 0.3 },
            }),
            playing: {
              name: "receive",
              template: AutoMovieMotionHumanExchange.receive,
              params: { prop: "bottle", partner: "a", handle: "body" },
            },
          },
          {
            chain: AutoMovieMotionHumanChain.subject("a")
              .play({
                name: "stand",
                template: AutoMovieMotionHumanEveryday.stand,
                params: { hold: 0.3 },
              })
              .play({
                name: "pickUp",
                template: AutoMovieMotionHumanHandling.pickUp,
                params: { prop: "bottle", handle: "body", hand: "right" },
              }),
            playing: {
              name: "handOver",
              template: AutoMovieMotionHumanExchange.handOver,
              params: { prop: "bottle", to: "b", handle: "body" },
            },
          },
        ] as const).node,
      }));
      const channels = [film.pose("a"), film.pose("b"), film.prop("bottle")];
      return { duration: film.end, read: (time: number) => channels.map((read) => read(time)) };
    },
  });
}
