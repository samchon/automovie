import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";

const { act, at, object, person, scene, to }: typeof SceneBuild = SceneBuild;

/** The sport scenes composed from the lexicon's sport families of #3392. */
export const SCENES_GAMES: readonly IScene[] = [
  scene(
    {
      id: "tennis-rally",
      title: "Tennis feed",
      summary:
        "A feeder hand-feeds a ball over the net and the receiver drives it back with a forehand.",
      setting: "sport",
      roles: { ana: "receiver", bea: "feeder" },
      needs: [],
      view: "three-quarter",
      distance: 13.7,
    },
    "tennis",
    [
      person("bea", "f2", 0, 6, 180, [
        act("bend", {
          target: { kind: "prop", subject: "tennis-ball", point: "grip" },
          hand: "left",
        }),
        act("pickUp", {
          prop: "tennis-ball",
          hand: "left",
          handle: "grip",
          lift: 0.14,
        }),
        act("pickUp", {
          prop: "bea-racket",
          handle: "grip",
          lift: 0.1,
          use: { tip: "sweetSpot", line: "oblique" },
        }),
        act("stand", { hold: 1.5 }),
        act(
          "ballSport",
          {
            kind: "handballThrow",
            hand: "left",
            prop: "tennis-ball",
            at: { x: -0.81, y: 1.28, z: 0.55 },
            flightSeconds: 0.85,
          },
          { anchor: "tennis-feed" },
        ),
        act("racket", {
          kind: "readyPosition",
          hold: 0.4,
          implement: "bea-racket",
        }),
        act("step", { direction: "left", steps: 1 }),
        act("step", { direction: "right", steps: 1 }),
        act("racket", {
          kind: "readyPosition",
          hold: 0.4,
          implement: "bea-racket",
        }),
        act("step", { direction: "right", steps: 1 }),
        act("step", { direction: "left", steps: 1 }),
        act("racket", {
          kind: "readyPosition",
          hold: 0.4,
          implement: "bea-racket",
        }),
      ]),
      person("ana", "f1", 0, 0, 0, [
        act("pickUp", {
          prop: "ana-racket",
          handle: "grip",
          lift: 0.11,
          use: { tip: "sweetSpot", line: "oblique" },
        }),
        act("racket", {
          kind: "readyPosition",
          hold: 0.25,
          implement: "ana-racket",
        }),
        act("step", { direction: "right", steps: 1 }),
        act("step", { direction: "left", steps: 1 }),
        act("bounce", { count: 4 }),
        act(
          "tennisForehandReturn",
          {
            tool: "ana-racket",
            ball: "tennis-ball",
            target: {
              kind: "point",
              frame: "world",
              at: { x: 0.8, y: 0, z: 5.6 },
            },
            impact: 0.55,
            speed: 8.9,
          },
          {
            anchor: "tennis-return",
            sync: { of: "tennis-feed", event: "stroke", offset: 0.85 - 0.55 },
          },
        ),
        act("racket", {
          kind: "splitStep",
          hold: 0.2,
          implement: "ana-racket",
        }),
        act("step", { direction: "right", steps: 1 }),
        act("step", { direction: "left", steps: 1 }),
        act("racket", {
          kind: "readyPosition",
          hold: 0.4,
          implement: "ana-racket",
        }),
        act("racket", {
          kind: "splitStep",
          hold: 0.2,
          implement: "ana-racket",
        }),
        act("step", { direction: "left", steps: 1 }),
        act("step", { direction: "right", steps: 1 }),
      ]),
    ],
    [
      // A bench beside each player, its seat 0.44 m up, holds the racket
      // lying along it, its grip toward the player; the feeder's also holds the
      // ball beside the grip.
      {
        ...object("ana-bench", "createBench", "flat", -0.36, 0.75, 0, 0, {
          height: 0.44,
        }),
        fixed: true,
      },
      {
        ...object("bea-bench", "createBench", "flat", 0.35, 5.2, 0, 0, {
          height: 0.44,
        }),
        fixed: true,
      },
      {
        ...object(
          "ana-racket",
          "createRacket",
          "tennis",
          -0.36,
          0.19,
          0,
          0.452,
        ),
        rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
      },
      {
        ...object("bea-racket", "createRacket", "tennis", 0.35, 5.76, 0, 0.452),
        rotation: { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
      },
      object(
        "tennis-ball",
        "createSphericalBall",
        "tennis",
        0.25,
        5.68,
        0,
        0.474,
      ),
      {
        ...object("court-net", "createTennisNet", undefined, 0, 3),
        fixed: true,
      },
    ],
  ),
  scene(
    {
      id: "at-bat",
      title: "At bat",
      summary:
        "A pitcher winds up and throws overarm to the plate; the batter, set in his stance, swings and drives it into the field, where the shortstop charges the ground ball; the catcher holds her crouch behind the plate.",
      setting: "sport",
      roles: { pit: "pitcher", bat: "batter", cat: "catcher", fie: "fielder" },
      needs: [],
      refusedUntil: 3552,
      view: "side",
    },
    "baseball",
    [
      person("pit", "m2", 0, 6, 180, [
        act("pickUp", { prop: "baseball", handle: "grip", lift: 0.1 }),
        act("stand", { hold: 1 }),
        act(
          "pitch",
          { target: at("cat", "palmLeft"), prop: "baseball" },
          { anchor: "pit" },
        ),
      ]),
      // A right-handed batter faces the plate from its first-base side, the
      // bat taken up from beside his back foot.
      person("bat", "m1", 0.9, 0.7, 270, [
        act("pickUp", {
          prop: "bat",
          handle: "grip",
          lift: 0.05,
          use: { tip: "strike", line: "along" },
        }),
        act("battingStance"),
        act(
          "baseballHit",
          {
            tool: "bat",
            ball: "baseball",
            target: { kind: "point", frame: "world", at: { x: -8, y: 0, z: 25 } },
            speed: 38,
          },
          { anchor: "hit", sync: { of: "pit", event: "stroke", offset: -0.3 } },
        ),
      ]),
      person("cat", "f2", 0, 0, 0, [act("catcherCrouch", { hold: 4 })]),
      person("fie", "f1", -3, 10, 200, [
        act("stand", { hold: 1 }),
        act("fieldGrounder", {}, { sync: { of: "hit", event: "stroke", offset: 0.4 } }),
      ]),
    ],
    [
      object("baseball", "createBall", "baseball", 0.22, 5.8),
      object("bat", "createBaseballBat", undefined, 1.2, 0.95),
    ],
  ),
  scene(
    {
      id: "volleyball",
      title: "Volleyball rehearsal",
      summary:
        "Four players rehearse digs, overhead sets, arm swings and timed jumps.",
      setting: "sport",
      roles: { v1: "libero", v2: "setter", v3: "hitter", v4: "blocker" },
      needs: [],
    },
    "volleyball",
    [
      person("v1", "f1", -1, -1, 0, [
        act("readyPosition", { hold: 0.3 }),
        act("volleyDig", {}, { anchor: "vb-dig1" }),
        act("readyPosition", { hold: 0.35 }),
        act("volleyDig", {}, { anchor: "vb-dig2" }),
        act("readyPosition", { hold: 0.35 }),
        act("volleyDig", {}, { anchor: "vb-dig3" }),
        act("readyPosition", { hold: 0.9 }),
        act("fistPump", { count: 2 }),
      ]),
      person("v2", "f2", 0, 0, 0, [
        act("readyPosition", { hold: 0.3 }),
        act("stand", { hold: 1.5 }),
        act(
          "volleySet",
          {},
          {
            anchor: "vb-set1",
            sync: { of: "vb-dig1", event: "stroke", offset: 0.15 },
          },
        ),
        act("bounce", { count: 1 }),
        act("stand", { hold: 1.5 }),
        act(
          "volleySet",
          {},
          {
            anchor: "vb-set2",
            sync: { of: "vb-dig2", event: "stroke", offset: 0.15 },
          },
        ),
        act("bounce", { count: 1 }),
        act("stand", { hold: 1.5 }),
        act(
          "volleySet",
          {},
          {
            anchor: "vb-set3",
            sync: { of: "vb-dig3", event: "stroke", offset: 0.15 },
          },
        ),
        act("stand", { hold: 0.3 }),
        act("readyPosition", { hold: 0.2 }),
        act("victory"),
      ]),
      person("v3", "m1", 1, 0.2, 0, [
        act("bounce", { count: 5 }),
        act("stand", { hold: 1.5 }),
        act(
          "ballSport",
          { kind: "volleyballSpike" },
          {
            anchor: "vb-spike1",
            sync: { of: "vb-set1", event: "stroke", offset: 0.65 },
          },
        ),
        act("step", { direction: "back", steps: 1 }),
        act("bounce", { count: 2 }),
        act("stand", { hold: 1.5 }),
        act(
          "ballSport",
          { kind: "volleyballSpike" },
          {
            anchor: "vb-spike2",
            sync: { of: "vb-set2", event: "stroke", offset: 0.65 },
          },
        ),
        act("step", { direction: "back", steps: 1 }),
        act("bounce", { count: 2 }),
        act("stand", { hold: 1.5 }),
        act(
          "ballSport",
          { kind: "volleyballSpike" },
          {
            anchor: "vb-spike3",
            sync: { of: "vb-set3", event: "stroke", offset: 0.65 },
          },
        ),
        act("step", { direction: "back", steps: 1 }),
        act("fistPump", { count: 3 }),
      ]),
      person("v4", "m2", 1.5, 2.6, 180, [
        act("bounce", { count: 5 }),
        act("stand", { hold: 1.5 }),
        act(
          "jump",
          { to: to(1.5, 2.4) },
          { sync: { of: "vb-spike1", event: "stroke", offset: -0.44 } },
        ),
        act("step", { direction: "back", steps: 1 }),
        act("bounce", { count: 1 }),
        act("stand", { hold: 1 }),
        act(
          "jump",
          { to: to(1.5, 2.4) },
          { sync: { of: "vb-spike2", event: "stroke", offset: -0.44 } },
        ),
        act("step", { direction: "back", steps: 1 }),
        act("bounce", { count: 1 }),
        act("stand", { hold: 1 }),
        act(
          "jump",
          { to: to(1.5, 2.4) },
          { sync: { of: "vb-spike3", event: "stroke", offset: -0.44 } },
        ),
        act("handsOnHips", { hold: 1 }),
        act("dontKnow"),
      ]),
    ],
  ),
  scene(
    {
      id: "penalty",
      title: "Penalty",
      summary:
        "A kicker places the ball, steps back and scores high as the keeper dives the wrong way; a defender waiting at the edge of the area breaks in on the kick.",
      setting: "sport",
      roles: { kic: "kicker", kee: "goalkeeper", def: "defender" },
      needs: [],
    },
    "penalty",
    [
      person("kic", "m1", 0, 0, 0, [
        act("walk", { to: to(0, -1), face: 0 }),
        act("handsOnHips", { hold: 1.8 }),
        act("look", { target: at("kee", "face"), duration: 1.2 }),
        act("stand", { hold: 1.5 }),
        act("dash", { to: to(0, 1) }),
        act(
          "kickRight",
          {
            ball: "ball",
            target: {
              kind: "point",
              frame: "world",
              at: { x: 1.7, y: 0.9, z: 11.4 },
            },
            speed: 22,
            lift: 4,
          },
          { anchor: "pen-kick" },
        ),
        act("fistPump", { count: 1 }),
      ]),
      // On the goal line facing the kicker until the kick (Law 14): side
      // steps along the line, then set.
      person("kee", "m2", 0, 11, 180, [
        act("step", { direction: "left", steps: 1 }),
        act("step", { direction: "right", steps: 2 }),
        act("step", { direction: "left", steps: 1 }),
        act("step", { direction: "right", steps: 1 }),
        act("step", { direction: "left", steps: 1 }),
        act("crouch", { hold: 1.2 }),
        act("stand", { hold: 1.9 }),
        act(
          "goalkeeperDiveLeft",
          {},
          { sync: { of: "pen-kick", event: "stroke", offset: 0.3 } },
        ),
      ]),
      // Outside the area, behind the mark and 9.5 m from it until the kick
      // (Law 14), then in for a rebound.
      person("def", "f1", 5, -6.8, 0, [
        act("handsOnHips", { hold: 3 }),
        act("stand", { hold: 1 }),
        act(
          "dash",
          { to: to(2.2, 4) },
          { sync: { of: "pen-kick", event: "stroke" } },
        ),
        act("handsOnHips", { hold: 1 }),
      ]),
    ],
    // The ball on the spot, ahead of where the kicker's run ends.
    [object("ball", "createSphericalBall", "football", 0, 1.3)],
  ),
  scene(
    {
      id: "golf",
      title: "Golf",
      summary:
        "One golfer takes his driver, addresses the ball and drives it down the fairway; another reads the green and holes her putt.",
      setting: "sport",
      roles: { g1: "golfer", g2: "golfer" },
      needs: [],
    },
    "golf",
    [
      // A right-hander faces +Z across the line, the target to his left
      // (+X); the ball sits off his left heel.
      person("g1", "m1", -1, 0, 0, [
        act("pickUp", {
          prop: "driver",
          handle: "grip",
          lift: 0.05,
          use: { tip: "head", line: "along" },
        }),
        act("racket", { kind: "golfAddress", implement: "driver", hold: 0.8 }),
        act("golfDrive", {
          tool: "driver",
          ball: "golfBall",
          target: { kind: "point", frame: "world", at: { x: 60, y: 0, z: 0.6 } },
          speed: 70,
        }),
        act("look", {
          target: { kind: "point", frame: "world", at: { x: 40, y: 15, z: 0.6 } },
          duration: 1.6,
        }),
      ]),
      // On the green she crouches behind the ball to read the line, then
      // addresses it and rolls it into the cup.
      person("g2", "f1", 2.35, 1.1, 0, [
        act("pickUp", {
          prop: "putter",
          handle: "grip",
          lift: 0.05,
          use: { tip: "head", line: "along" },
        }),
        act("crouch", { depth: "full", hold: 1.2 }),
        act("racket", { kind: "golfAddress", implement: "putter", hold: 0.6 }),
        act("golfPutt", {
          tool: "putter",
          ball: "puttBall",
          target: { kind: "prop", subject: "green", point: "cup" },
          speed: 1.4,
        }),
        act("look", { target: { kind: "prop", subject: "green", point: "cup" }, duration: 1.5 }),
      ]),
    ],
    [
      // Each club stands on its sole beside its golfer's right foot.
      object("driver", "createGolfClub", "driver", -1.35, 0.25),
      object("golfBall", "createBall", "golf", -0.92, 0.62, 0, 0.0214),
      { ...object("green", "createPuttingGreen", undefined, 3.4, 1.5), fixed: true },
      object("putter", "createGolfClub", "putter", 2.05, 1.2),
      object("puttBall", "createBall", "golf", 2.4, 1.5, 0, 0.0214),
    ],
  ),
  scene(
    {
      id: "gymnastics-hall",
      title: "Gymnastics hall",
      summary:
        "A tumbling class works its progression on three strips: rolls and a handstand, cartwheels into a round-off, and a round-off into a back salto.",
      setting: "sport",
      roles: { g1: "gymnast", g2: "gymnast", g3: "gymnast" },
      needs: [],
      view: "side",
    },
    "gymnastics",
    [
      // Each strip a step further along the progression, a second apart, so
      // the eye moves from the near strip to the far one.
      person("g2", "f2", -3, 1, 90, [
        act("gesture", { kind: "raiseHand" }),
        act("forwardRoll"),
        act("backwardRoll"),
        act("handstand", { hold: 1 }),
        act("forwardRoll"),
        act("gesture", { kind: "raiseHand" }),
      ]),
      person("g1", "f1", -3, -2, 90, [
        act("stand", { hold: 1 }),
        act("gesture", { kind: "raiseHand" }),
        act("cartwheelLeft"),
        act("cartwheelRight"),
        act("roundOffRight"),
        act("gesture", { kind: "raiseHand" }),
      ]),
      person("g3", "m1", -3, 4, 90, [
        act("stand", { hold: 2 }),
        act("gesture", { kind: "raiseHand" }),
        act("roundOffRight"),
        act("backSalto", { to: to(-0.8, 4) }),
        act("gesture", { kind: "raiseHand" }),
      ]),
    ],
  ),
  scene(
    {
      id: "high-jump",
      title: "High jump and long jump",
      summary:
        "A high jumper curves in and clears the bar with a Fosbury flop; beside her a long jumper runs down the runway, takes off from the board and lands in the sand.",
      setting: "sport",
      roles: { hj: "high jumper", lj: "long jumper" },
      needs: [],
      view: "three-quarter",
    },
    "jumps",
    [
      person("hj", "f1", -4, -1.5, 90, [
        act("legSwings", { count: 4 }),
        act("armCircles", { count: 1 }),
        act("stand", { hold: 1 }),
        act("gestureClap", {}, { anchor: "hj-clap" }),
        // The approach meets the bar on a curve, then passes the right
        // footfall as the jump's planted entry.
        act(
          "run",
          {
            to: to(0.8, 0.57),
            via: [to(-3.2, -1.25), to(-2.1, -0.86), to(-1.35, -0.28)],
            pace: "run",
          },
          { until: { type: "event", event: "rightHeelStrike2" } },
        ),
        act(
          "fosburyFlop",
          {
            to: { x: 1.2, y: 0.7, z: 0 },
            bar: "bar",
            on: "mat",
            apexReserve: 0.35,
            takeoffFoot: "right",
          },
          { anchor: "hj-flop" },
        ),
      ]),
      // The run is cut at the right foot's third footfall, on the board,
      // and the jump takes off from it.
      person("lj", "m1", -6, 4, 90, [
        act("stand", { hold: 2.5 }),
        act(
          "run",
          { to: to(9, 4), pace: "run" },
          { until: { type: "event", event: "rightHeelStrike3" } },
        ),
        act("longJump", { pit: "pit", distance: 5.5 }),
        act("fistPump", { count: 2 }),
      ]),
    ],
    // The +X flight reaches the crossbar near its apex, just ahead of the
    // mat. The long jump's runway runs along +X to the board's take-off line.
    [
      object("bar", "createHighJump", "highJump", 0, 0, 90, 0, {
        height: 1.4,
      }),
      object("mat", "createLandingMat", "highJump", 2.2, 0, 90),
      { ...object("pit", "createJumpPit", undefined, 1, 4, 90), fixed: true },
    ],
  ),
  scene(
    {
      id: "relay",
      title: "Relay",
      summary:
        "Four runners carry a baton down the track, passing it at speed hand to hand, and the anchor runs it in and celebrates.",
      setting: "sport",
      roles: {
        r1: "first leg",
        r2: "second leg",
        r3: "third leg",
        r4: "anchor",
      },
      needs: [],
      view: "side",
    },
    "relay",
    [
      // Each pass is run as both runners sprint off together, the outgoing
      // one a metre ahead in the next lane, so the hands meet at `at`, film
      // seconds about 1.5 s into both sprints.
      person("r1", "m1", -7, 0, 90, [
        act("sprintStart", { hold: 1.3 }),
        act(
          "sprint",
          { to: to(1, 0) },
          {
            anchor: "rl-leg1",
            over: [act("relayIncoming", { partner: "r2", at: 4.3, baton: "baton", end: "front" })],
          },
        ),
        act("jog", { to: to(2.5, -1.4), face: 90 }),
        act("handsOnHips", { hold: 1.8 }),
        act("walk", { to: to(6, -1.4), face: 90 }),
        act("fistPump", { count: 2 }),
      ]),
      person("r2", "f1", -6, 0.6, 90, [
        act("legSwings", { count: 2 }),
        act("stand", { hold: 1 }),
        act(
          "sprint",
          { to: to(2, 0.6) },
          {
            sync: { of: "rl-leg1", event: "start" },
            over: [act("relayOutgoing", { partner: "r1", at: 4.3, baton: "baton", end: "front" })],
          },
        ),
        act(
          "sprint",
          { to: to(10, 0.6) },
          {
            anchor: "rl-leg2",
            over: [act("relayIncoming", { partner: "r3", at: 6.5, baton: "baton", end: "front" })],
          },
        ),
        act("jog", { to: to(11.5, 2), face: 90 }),
        act("handsOnHips", { hold: 1.8 }),
        act("walk", { to: to(15.3, 2), face: 90 }),
      ]),
      person("r3", "m2", 3, 0, 90, [
        act("armCircles", { count: 2 }),
        act("legSwings", { count: 1 }),
        act("stand", { hold: 1.5 }),
        act(
          "sprint",
          { to: to(11, 0) },
          {
            sync: { of: "rl-leg2", event: "start" },
            over: [act("relayOutgoing", { partner: "r2", at: 6.5, baton: "baton", end: "front" })],
          },
        ),
        act(
          "sprint",
          { to: to(19, 0) },
          {
            anchor: "rl-leg3",
            over: [act("relayIncoming", { partner: "r4", at: 8.7, baton: "baton", end: "front" })],
          },
        ),
        act("jog", { to: to(20.5, -1.4), face: 90 }),
        act("handsOnHips", { hold: 1.8 }),
        act("walk", { to: to(21.8, -1.4), face: 90 }),
      ]),
      person("r4", "f2", 12, 0.6, 90, [
        act("armCircles", { count: 2 }),
        act("legSwings", { count: 2 }),
        act("stand", { hold: 2 }),
        act(
          "sprint",
          { to: to(26, 0.6) },
          {
            sync: { of: "rl-leg3", event: "start" },
            over: [act("relayOutgoing", { partner: "r3", at: 8.7, baton: "baton", end: "front" })],
          },
        ),
        act("fistPump", { count: 2 }),
        act("victory"),
      ]),
    ],
    // The baton starts in the first runner's right fist, held by its grip
    // with its front end ahead of the thumb, the end each pass pushes into
    // the next palm.
    [
      SceneBuild.worn("baton", "createRelayBaton", undefined, "r1", "rightHand", {
        x: 0,
        y: 0.08,
        z: 0.03,
      }),
    ],
  ),
  scene(
    {
      id: "victory-lap",
      title: "Victory lap",
      summary:
        "The winner runs through the line, celebrates and bumps fists with the runner-up; the third grips his shoulder.",
      setting: "sport",
      roles: { w1: "winner", w2: "runner-up", w3: "third" },
      needs: [],
    },
    "victory",
    [
      person("w1", "m1", 0, -9, 0, [
        act("run", { to: to(0, 0), pace: "run", face: 0 }),
        act("fistPump"),
        act("victory"),
        act("fistBump", { partner: "w2" }),
        act("gestureWave", { count: 3 }),
        act("fistPump", { count: 2 }),
      ]),
      // The third keeps his distance until he comes in for the hand on the
      // shoulder.
      person("w2", "f1", 0.8, 0.3, 300, [
        act("handsOnHips", { hold: 1.6 }),
        act("gestureClap"),
        act("handsOnHips", { hold: 1.6 }),
        act("gestureClap"),
        act("handsOnHips", { hold: 1.2 }),
        act("fistBump", { partner: "w1" }),
        act("thumbsUp"),
        act("handsOnHips", { hold: 1.6 }),
        act("gestureClap"),
      ]),
      person("w3", "m2", -1.6, 0.05, 90, [
        act("handsBehindHead"),
        act("walk", { to: to(-0.45, 0.05), face: 90 }),
        act("firmPress", { target: at("w1", "shoulderRight") }),
        act("step", { direction: "back", steps: 2 }),
        act("gestureClap"),
        act("handsOnHips", { hold: 1.2 }),
        act("thumbsUp"),
        act("gestureClap"),
      ]),
    ],
  ),
  scene(
    {
      id: "ball-yard",
      title: "Snap and pass",
      summary:
        "A center snaps the ball back to the quarterback in the shotgun, who passes to a receiver standing open; the receiver catches it and runs.",
      setting: "sport",
      roles: { ce: "center", qb: "quarterback", wr: "receiver" },
      needs: [],
    },
    "ball-yard",
    [
      // The center faces downfield over the ball and snaps it back between
      // his legs to the quarterback 4.5 m behind.
      person("ce", "m2", 0, 0, 0, [
        act("pickUp", { prop: "football", handle: "grip", lift: 0.1 }),
        act(
          "gridironSnap",
          { target: at("qb", "sternum"), prop: "football" },
          { anchor: "snap" },
        ),
        act("crouch", { hold: 1.5 }),
      ]),
      person("qb", "m1", 0, -4.5, 0, [
        act("twoHandCatch", { partner: "snap", ball: "football" }),
        act(
          "gridironPass",
          { target: at("wr", "sternum"), prop: "football" },
          { anchor: "pass" },
        ),
        act("fistPump"),
      ]),
      person("wr", "f1", 3, 0, 0, [
        act("run", { to: to(1.5, 6), pace: "run", face: 200 }),
        act("gesture", { kind: "raiseHand" }),
        act("twoHandCatch", { partner: "pass", ball: "football" }),
        act("run", { to: to(1.5, 12), pace: "jog" }),
      ]),
    ],
    // The ball lies on the line of scrimmage at the center's feet.
    [object("football", "createOvalBall", "americanFootball", 0, 0.35)],
  ),
  scene(
    {
      id: "martial-forms",
      title: "Martial arts forms",
      summary:
        "Three students run punches, blocks and stances in different orders, then bow together.",
      setting: "sport",
      roles: { k1: "student", k2: "student", k3: "student" },
      needs: [],
    },
    "forms",
    [
      person("k1", "m1", -1.2, 0, 0, [
        act("horseStance", { hold: 1 }),
        act("karatePunches", { count: 4 }),
        act("frontStance", { hold: 0.5 }),
        act("lowBlock", { count: 2 }),
        act("risingBlock", { count: 2 }),
        act("gesture", { kind: "bow" }, { anchor: "mf-bow" }),
      ]),
      person("k2", "f1", 0, 0, 0, [
        act("frontStance", { hold: 0.5 }),
        act("lowBlock", { count: 2 }),
        act("risingBlock", { count: 2 }),
        act("horseStance", { hold: 1 }),
        act("karatePunches", { count: 4 }),
        act("stand", { hold: 0.5 }),
        act("gesture", { kind: "bow" }, { sync: { of: "mf-bow" } }),
      ]),
      person("k3", "m2", 1.2, 0, 0, [
        act("martialArt", { kind: "taiChiTransfer" }, { anchor: "mf-tai" }),
        act(
          "horseStance",
          { hold: 1.5 },
          { sync: { of: "mf-tai", event: "relax" } },
        ),
        act("stand", { hold: 3 }),
        act("gesture", { kind: "bow" }, { sync: { of: "mf-bow" } }),
      ]),
    ],
  ),
  scene(
    {
      id: "throwing-circle",
      title: "Throwing circle",
      summary:
        "Three throwers in three circles: a shot put, a discus and a hammer, each picked up in the circle, thrown down the sector and watched to its landing.",
      setting: "sport",
      roles: { sp: "shot putter", dt: "discus thrower", ht: "hammer thrower" },
      needs: [],
      distance: 16,
    },
    "throwing-circle",
    (
      [
        ["sp", "m2", -4.5, "shot", "shot", 17, 0],
        ["dt", "f1", 0, "discus", "discus", 50, 2],
        ["ht", "m1", 4.5, "hammer", "hammer", 65, 4],
      ] as const
    ).map(
      ([subject, body, x, event, implement, distance, wait]): SceneBuild.Performer =>
        person(subject, body, x, 0, 0, [
          act("stand", { hold: wait }),
          act("pickUp", {
            prop: implement,
            handle: event === "hammer" ? "handle" : "grip",
            lift: 0.1,
          }),
          act("fieldThrow", {
            event,
            implement,
            area: `${event}-circle`,
            distance,
          }),
          act("look", {
            target: {
              kind: "point",
              frame: "world",
              at: { x, y: 0, z: distance },
            },
            duration: 1.5,
          }),
        ]),
    ),
    [
      ...(
        [
          ["shot", -4.5],
          ["discus", 0],
          ["hammer", 4.5],
        ] as const
      ).map(
        ([event, x]): ReturnType<typeof object> => ({
          ...object(`${event}-circle`, "createThrowingCircle", undefined, x, 0, 0, 0, {
            event,
          }),
          fixed: true,
        }),
      ),
      // Each implement lies in its circle at the thrower's right foot.
      object("shot", "createShot", "men", -4.8, 0.3, 0, 0.06),
      object("discus", "createDiscus", "women", -0.3, 0.3, 0, 0.02),
      object("hammer", "createHammerThrow", "men", 4.2, 0.3, 0, 0.06),
    ],
  ),
  scene(
    {
      id: "hurdles",
      title: "Hurdles",
      summary:
        "A hurdler attacks three hurdles at the three-step rhythm: a long take-off, the lead leg up and over, the trail knee brought round high, and three quick steps to the next.",
      setting: "sport",
      roles: { hu: "hurdler" },
      needs: [],
      view: "side",
      distance: 14,
    },
    "hurdles",
    [
      // Each run is cut at the take-off foot's footfall before a hurdle; the
      // clearance lands on the lead foot and the next run takes the stride
      // on: landing, recovery and preparatory steps, then the take-off.
      person("hu", "m1", -12, 0, 90, [
        act("stand", { hold: 1 }),
        act(
          "run",
          { to: to(30, 0), pace: "run" },
          { until: { type: "event", event: "leftHeelStrike4" } },
        ),
        act("hurdleClear", { hurdle: "h1" }),
        act(
          "run",
          { to: to(30, 0), pace: "run" },
          { until: { type: "event", event: "leftHeelStrike2" } },
        ),
        act("hurdleClear", { hurdle: "h2" }),
        act(
          "run",
          { to: to(30, 0), pace: "run" },
          { until: { type: "event", event: "leftHeelStrike2" } },
        ),
        act("hurdleClear", { hurdle: "h3" }),
        act("run", { to: to(30, 0), pace: "run" }),
      ]),
    ],
    // Men's 110 m hurdles 9.14 m apart; each faces the runner coming along
    // +X (its face toward -Z, turned a quarter).
    [
      ...[0, 9.14, 18.28].map(
        (x: number, i: number): ReturnType<typeof object> => ({
          ...object(`h${i + 1}`, "createHurdle", "men110", x, 0, 90),
          fixed: true,
        }),
      ),
    ],
  ),
  scene(
    {
      id: "sprint-start",
      title: "Sprint start",
      summary:
        "Three sprinters back into their starting blocks on the marks, rise to set, drive out at the gun and run.",
      setting: "sport",
      roles: { s4: "sprinter", s5: "sprinter", s6: "sprinter" },
      needs: [],
      view: "side",
    },
    "sprint-start",
    (
      [
        ["s4", "m1", -1.22],
        ["s5", "m2", 0],
        ["s6", "f1", 1.22],
      ] as const
    ).map(
      ([subject, body, x]): SceneBuild.Performer =>
        person(subject, body, x, 0, 0, [
          act("stand", { hold: 1 }),
          act("sprintStart", { on: `${subject}-block`, hold: 1.5, drive: 0.4 }),
          act("sprint", { to: to(x, 20) }),
        ]),
    ),
    // Each block's front end a little behind the start line, which lies a
    // foot's length ahead of where the sprinter stands.
    [
      ...[-1.22, 0, 1.22].map(
        (x: number, i: number): ReturnType<typeof object> => ({
          ...object(`s${i + 4}-block`, "createStartingBlock", undefined, x, 0.1),
          fixed: true,
        }),
      ),
    ],
  ),
];
