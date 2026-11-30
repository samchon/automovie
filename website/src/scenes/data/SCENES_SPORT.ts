import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";

const { act, object, person, scene, to }: typeof SceneBuild = SceneBuild;

/** A track lane's width, metres. */
const LANE: number = 1.22;

/**
 * A drill's tempo as one contact's two halves, seconds: a sprint drill takes
 * about two contacts a second on each leg.
 */
const DRILL_TEMPO: {
  eccentricSeconds: number;
  bottomPauseSeconds: number;
  concentricSeconds: number;
} = { eccentricSeconds: 0.25, bottomPauseSeconds: 0, concentricSeconds: 0.25 };

/** A group-exercise class's tempo, beats a minute (step training, 118 to 128). */
const CLASS_BPM: number = 128;

/** World-space centre and dimensions of the pool lanes, in metres. */
const POOL: Readonly<{
  x: number;
  z: number;
  water: number;
  length: number;
  edgeWidth: number;
  freeboard: number;
}> = { x: 0, z: 1, water: 1.1, length: 13, edgeWidth: 2.5, freeboard: 0.3 };

/**
 * One sprinter's dynamic warm-up in a lane: jog out and back, leg swings, the
 * A- and B-skip, high knees, butt kicks and a stride down the straight.
 *
 * @param x The lane's middle, metres.
 * @param wait Seconds the sprinter waits first, so the squad runs a beat apart.
 * @returns The drills.
 */
function warmUp(x: number, wait: number): SceneBuild.Action[] {
  return [
    act("stand", { hold: wait }),
    act("jog", { to: to(x, 6), face: 180 }),
    act("jog", { to: to(x, 0.3), face: 0 }),
    act("legSwings", { count: 2 }),
    act("aSkip", { count: 6, tempo: DRILL_TEMPO }),
    act("bSkip", { count: 4 }),
    act("highKnees", { count: 8, tempo: DRILL_TEMPO }),
    act("buttKicks", { count: 6 }),
    act("strides", { to: to(x, 14) }),
  ];
}

/**
 * One phrase of the dance class: eight counts at the class tempo.
 *
 * @param kind The step.
 * @returns The phrase.
 */
function phrase(
  kind: "bounce" | "stepTouch" | "sway" | "boxStep",
): SceneBuild.Action {
  return act("dance", { kind, bpm: CLASS_BPM, count: 8 });
}

/** The sport scenes master's vocabulary plays. */
export const SCENES_SPORT: readonly IScene[] = [
  scene(
    {
      id: "warm-up",
      title: "Sprinters' warm-up",
      summary:
        "Four sprinters warm up in their lanes: a jog out and back, leg swings, A- and B-skips, high knees, butt kicks and a stride.",
      setting: "sport",
      roles: { jo: "sprinter", kim: "sprinter", lou: "sprinter", mo: "sprinter" },
      needs: [],
      featured: 3,
      distance: 14,
    },
    "warm-up",
    [
      person("jo", "m1", -1.5 * LANE, 0, 0, warmUp(-1.5 * LANE, 0)),
      person("kim", "f1", -0.5 * LANE, 0, 0, warmUp(-0.5 * LANE, 0.4)),
      person("lou", "m2", 0.5 * LANE, 0, 0, warmUp(0.5 * LANE, 0.8)),
      person("mo", "f2", 1.5 * LANE, 0, 0, warmUp(1.5 * LANE, 1.2)),
    ],
  ),
  scene(
    {
      id: "dance-circle",
      title: "Dance-fitness class",
      summary:
        "An instructor leads two members through eight-count phrases at 128 beats a minute: bounce, step-touch, box step and sway.",
      setting: "sport",
      roles: { ny: "instructor", ol: "member", pia: "member" },
      needs: [],
      featured: 4,
    },
    "dance-circle",
    [
      person("ny", "f1", 0, 2, 180, [
        phrase("bounce"),
        phrase("stepTouch"),
        phrase("boxStep"),
        phrase("sway"),
      ]),
      ...(
        [
          ["ol", "m1", -0.8],
          ["pia", "f2", 0.8],
        ] as const
      ).map(
        ([subject, body, x]): SceneBuild.Performer =>
          person(subject, body, x, 0, 0, [
            phrase("bounce"),
            phrase("stepTouch"),
            phrase("boxStep"),
            phrase("sway"),
          ]),
      ),
    ],
  ),
  scene(
    {
      id: "court-drills",
      title: "Passing station",
      summary:
        "Two basketball players drill passes: a chest pass caught into the shot pocket, a bounce pass back, then defensive slides.",
      setting: "sport",
      roles: { quin: "guard", rae: "wing" },
      needs: [],
      view: "side",
    },
    "court-drills",
    [
      person("quin", "m2", 0, 0, 0, [
        act("pickUp", { prop: "ball", handle: "grip", lift: 0.15 }),
        act(
          "ballSport",
          {
            kind: "chestPass",
            prop: "ball",
            at: { x: 0, y: 1.3, z: 2.25 },
            flightSeconds: 0.42,
          },
          { anchor: "cd-chest" },
        ),
        act(
          "stageCatch",
          { partner: "cd-bounce", ball: "ball" },
          { sync: { of: "cd-bounce" } },
        ),
        act("defensiveSlide"),
      ]),
      person("rae", "f1", 0, 2.8, 180, [
        act("gesture", { kind: "raiseHand", hand: "left" }),
        act(
          "stageCatch",
          { partner: "cd-chest", ball: "ball", intercept: 0.42 },
          { sync: { of: "cd-chest" } },
        ),
        act(
          "ballSport",
          {
            kind: "bouncePass",
            prop: "ball",
            at: { x: 0, y: 0, z: 1.2 },
            flightSeconds: 0.28,
          },
          { anchor: "cd-bounce" },
        ),
        act("defensiveSlide"),
      ]),
    ],
    [object("ball", "createSphericalBall", "basketball", 0, 0.49)],
  ),
  scene(
    {
      id: "gymnastics-floor",
      title: "Floor passes",
      summary:
        "Two gymnasts salute and tumble a pass each: a round-off into a back salto, and a front handspring into a front salto.",
      setting: "sport",
      roles: { uma: "gymnast", vic: "gymnast" },
      needs: [],
      view: "side",
    },
    "gymnastics-floor",
    [
      person("uma", "f1", -3, -1.5, 90, [
        act("gesture", { kind: "raiseHand" }),
        act("roundOffRight"),
        act("backSalto", { to: to(-0.8, -1.5) }),
        act("gesture", { kind: "raiseHand" }),
      ]),
      person("vic", "m1", -3, 1.5, 90, [
        act("stand", { hold: 1 }),
        act("gesture", { kind: "raiseHand" }),
        act("frontHandspring"),
        act("frontSalto", { to: to(0.8, 1.5) }),
        act("gesture", { kind: "raiseHand" }),
      ]),
    ],
  ),
  scene(
    {
      id: "pool",
      title: "Pool lanes",
      summary:
        "Two swimmers train in their lanes: front crawl into backstroke, and breaststroke into front crawl, treading water between.",
      setting: "sport",
      roles: { wil: "swimmer", xia: "swimmer" },
      needs: [],
    },
    "pool",
    [
      person("wil", "m2", -1.25, -4.5, 0, [
        act("frontCrawl", { count: 6, water: POOL.water }),
        act("treadWater", { count: 1, water: POOL.water }),
        act("backstroke", { count: 4, water: POOL.water }),
      ]),
      person("xia", "f2", 1.25, -4.5, 0, [
        act("treadWater", { count: 1, water: POOL.water }),
        act("breaststroke", { count: 5, water: POOL.water }),
        act("frontCrawl", { count: 4, water: POOL.water }),
      ]),
    ],
    [
      object("water", "createPoolWater", undefined, POOL.x, POOL.z, 0, POOL.water, {
        width: 2 * POOL.edgeWidth,
        length: POOL.length,
      }),
      ...([-1, 1] as const).flatMap(
        (end: -1 | 1): ReturnType<typeof object>[] =>
          [-0.5, 0.5].map(
            (lane: number): ReturnType<typeof object> =>
              object(
                `deck-${end < 0 ? "south" : "north"}-${lane < 0 ? 1 : 2}`,
                "createPoolEdge",
                "deckEdge",
                POOL.x + lane * POOL.edgeWidth,
                POOL.z + (end * POOL.length) / 2,
                end < 0 ? 0 : 180,
                POOL.water + POOL.freeboard,
                { width: POOL.edgeWidth, freeboard: POOL.freeboard },
              ),
          ),
      ),
    ],
  ),
  scene(
    {
      id: "water-polo",
      title: "Water polo",
      summary:
        "In deep water an attacker eggbeaters high, rises on the kick and shoots overhead for the top corner while a defender raises a hand into the lane and the goalkeeper lunges up to block.",
      setting: "sport",
      roles: { ata: "attacker", def: "defender", kee: "goalkeeper" },
      needs: [],
    },
    "water-polo",
    [
      person("ata", "m1", 0, 0.5, 0, [
        act("aquatic", {
          kind: "waterPolo",
          role: "attack",
          water: POOL.water,
          prop: "ball",
          at: { x: 0.9, y: POOL.water + 0.65, z: 6.3 },
        }),
      ]),
      person("def", "m2", 0.35, 1.7, 180, [
        act("aquatic", { kind: "waterPolo", role: "defend", water: POOL.water }),
      ]),
      person("kee", "f1", 0, 5.6, 180, [
        act("aquatic", { kind: "waterPolo", role: "keeper", water: POOL.water }),
      ]),
    ],
    [
      object("polo-water", "createPoolWater", undefined, 0, 1, 0, POOL.water, {
        width: 2 * POOL.edgeWidth,
        length: POOL.length,
      }),
      { ...object("goal", "createWaterPoloGoal", undefined, 0, 6.4, 180, POOL.water), fixed: true },
      // The ball starts in the attacker's shooting hand.
      SceneBuild.worn("ball", "createWaterPoloBall", undefined, "ata", "rightHand", {
        x: 0,
        y: 0.1,
        z: 0.08,
      }),
    ],
  ),
];
