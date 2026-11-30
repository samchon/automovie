import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";

const {
  act,
  at,
  counter,
  object,
  person,
  scene,
  sheathed,
  worn,
}: typeof SceneBuild = SceneBuild;

/** A fencing step's length, metres: within what an advance and a retreat accept for every site body (the smallest takes up to 0.366). */
const STEP: number = 0.35;

/** Where a revolver rides in a right-hip holster, in the hips' frame, metres. */
const HOLSTERED: { x: number; y: number; z: number } = {
  x: -0.2,
  y: -0.05,
  z: 0.04,
};

/** The combat scenes of the lexicon's blade, stage-fight and firearm families. */
export const SCENES_FIGHT: readonly IScene[] = [
  scene(
    {
      id: "longsword-duel",
      title: "Longsword duel",
      summary:
        "Two fencers of the German school fight one exchange from Liechtenauer: the wrath strike from the roof met in the bind, the wind to the wrath point set aside, a thwart strike answered and displaced, and both back in the ox and the fool.",
      setting: "combat",
      roles: { red: "fencer", blu: "fencer" },
      needs: [],
      view: "side",
      skill: "novice",
      featured: 7,
      refusedUntil: 3528,
    },
    "duel",
    [
      // Red takes the Vor with the Zornhau "from the right shoulder", finds
      // Blu hard in the bind and winds to the point ("Be strong against it,
      // wind and thrust", Liechtenauer, Tobler 29). Blu sets the thrust aside
      // and answers with the Zwerchhau, which Red displaces (Mair).
      person("red", "m1", 0, 0, 0, [
        act("pickUp", {
          prop: "swordR",
          handle: "grip",
          use: SceneBuild.BLADE_USE,
        }),
        act("vomTag", { blade: "swordR", hands: 2, duration: 1 }),
        act("advance", { length: STEP }),
        act(
          "swordCut",
          {
            blade: "swordR",
            hands: 2,
            from: "aboveForehand",
            target: at("blu", "crown"),
            outcome: "parried",
            advance: "step",
          },
          { anchor: "zornhau" },
        ),
        act(
          "wind",
          {
            blade: "swordR",
            hands: 2,
            target: at("blu", "face"),
            outcome: "parried",
          },
          { anchor: "ort" },
        ),
        act(
          "parry",
          { blade: "swordR", hands: 2, line: "highOutside" },
          { anchor: "displace" },
        ),
        act("voidStep", { length: 0.3 }),
        act("ochs", { blade: "swordR", hands: 2, duration: 1.5 }),
        act("retreat", { length: STEP }),
      ]),
      person("blu", "m2", 0, 2.2, 180, [
        act("pickUp", {
          prop: "swordB",
          handle: "grip",
          use: SceneBuild.BLADE_USE,
        }),
        act("pflug", { blade: "swordB", hands: 2, duration: 1 }),
        act(
          "bind",
          { blade: "swordB", hands: 2, against: "zornhau" },
          { sync: { of: "zornhau", align: "stroke" } },
        ),
        act(
          "parry",
          { blade: "swordB", hands: 2, against: "ort" },
          { sync: { of: "ort", align: "stroke" } },
        ),
        act(
          "swordCut",
          {
            blade: "swordB",
            hands: 2,
            from: "forehand",
            target: at("red", "templeLeft"),
            outcome: "parried",
          },
          { sync: { of: "displace", event: "stroke", align: "stroke" } },
        ),
        act("retreat", { length: STEP }),
        act("alber", { blade: "swordB", hands: 2, duration: 1.5 }),
      ]),
    ],
    [
      sheathed("swordR", "longsword", "red", "left"),
      sheathed("swordB", "longsword", "blu", "left"),
    ],
  ),
  scene(
    {
      id: "bar-fight",
      title: "Bar fight",
      summary:
        "A film brawl at a bar, staged as stage combat: a shirt grab broken and pushed off, a slap knapped and sold, a bat swing ducked at its instant, a shove into the bar, and a bystander who startles and dives for cover.",
      setting: "combat",
      roles: { joe: "brawler", mac: "brawler", ned: "bystander" },
      needs: [],
      refusedUntil: 3551,
    },
    "bar-fight",
    [
      // Joe leads; Mac answers each move on Joe's anchors, and the victim of
      // each contact makes its movement (BYU TEDB). The bat passes 8-12 in
      // over Mac's duck.
      person("joe", "m2", 0, 0, 0, [
        act(
          "grab",
          { target: at("mac", "chestLeft"), other: at("mac", "chestRight") },
          { anchor: "bf-grab" },
        ),
        act("pushed", { target: at("mac", "palmRight") }, { anchor: "bf-push" }),
        act(
          "slapped",
          { target: at("mac", "palmRight") },
          { anchor: "bf-slap" },
        ),
        act("pickUp", { prop: "bat", handle: "grip" }),
        act(
          "clubSwing",
          { blade: "bat", target: at("mac", "templeLeft") },
          { anchor: "bf-swing" },
        ),
        act(
          "pushed",
          { target: at("mac", "palmRight") },
          { anchor: "bf-shove" },
        ),
        act("step", { direction: "back", steps: 1, length: 0.3 }),
      ]),
      person("mac", "m1", 0, 0.55, 180, [
        act(
          "grabbed",
          { target: at("joe", "palmRight") },
          { sync: { of: "bf-grab" } },
        ),
        act(
          "shove",
          { target: at("joe", "chestLeft"), hand: "right" },
          { sync: { of: "bf-push", event: "start", align: "stroke" } },
        ),
        act(
          "stageSlap",
          { target: at("joe", "cheekLeft") },
          { sync: { of: "bf-slap", event: "start", align: "stroke" } },
        ),
        act(
          "duck",
          {},
          { sync: { of: "bf-swing", align: "lowest", offset: -0.1 } },
        ),
        act("dodge", { length: 0.3 }),
        act(
          "shove",
          { target: at("joe", "chestLeft"), hand: "right" },
          { sync: { of: "bf-shove", event: "start", align: "stroke" } },
        ),
        act("guard", { duration: 1.5, facing: at("joe", "face") }),
      ]),
      person("ned", "f1", 2, 1, 270, [
        act("startle", {}, { sync: { of: "bf-push", event: "start" } }),
        act("diveForCover", {}, { sync: { of: "bf-swing", event: "start" } }),
      ]),
    ],
    [
      object("bar", "createTable", "counter", -0.9, 0.3, 90),
      object("bat", "createClub", "bat", -0.75, 0.15, 0, SceneBuild.COUNTER_TOP),
    ],
  ),
  scene(
    {
      id: "standoff",
      title: "Standoff",
      summary:
        "Two gunmen face each other down a street with single action revolvers holstered at the hip; one draws, thumbs the hammer back and fires from the hip, and the other, too late, lets his revolver drop back and raises his hands.",
      setting: "combat",
      roles: { gun: "gunman", ace: "gunman" },
      needs: [],
      view: "side",
      refusedUntil: 3528,
    },
    "standoff",
    [
      // A single action revolver fires only with the hammer cocked; the fast
      // draw cocks it as the barrel clears and fires with the arm bent at the
      // hip (Wikipedia, Fast draw).
      person("gun", "m1", 0, 0, 0, [
        act("reachHolster"),
        act("drawFirearm", { prop: "pistol" }),
        act("cockRevolver", {
          kind: {
            kind: "hinge",
            at: { kind: "prop", subject: "pistol", point: "hammer" },
            swing: 30,
          },
        }),
        act("presentFirearm", {
          gun: "pistol",
          carriage: "aim",
          extended: false,
          target: at("ace", "sternum"),
        }),
        act("recoil", { gun: "pistol" }),
        act("presentFirearm", {
          gun: "pistol",
          carriage: "aim",
          target: at("ace", "sternum"),
          hold: 2,
        }),
      ]),
      person("ace", "m2", 0, 6, 180, [
        act("reachHolster"),
        act("surrender"),
      ]),
    ],
    [
      worn("pistol", "createHandgun", "revolver", "gun", "hips", HOLSTERED),
      worn("pistolB", "createHandgun", "revolver", "ace", "hips", HOLSTERED),
    ],
  ),
  scene(
    {
      id: "firing-range",
      title: "Failure drill",
      summary:
        "Three shooters on a firing line each take a handgun off their bench and run the failure drill from low ready: two shots to the chest, one to the head, a scan, and high ready.",
      setting: "combat",
      roles: { f1: "shooter", f2: "shooter", f3: "shooter" },
      needs: [],
      skill: "novice",
      refusedUntil: 3528,
    },
    "range",
    [-2.2, 0, 2.2].map(
      (x: number, i: number): SceneBuild.Performer =>
        person(`f${i + 1}`, ["m1", "f1", "m2"][i]!, x, 0, 0, [
          act("drawFirearm", { prop: `gun${i + 1}` }),
          act("lowReady", { gun: `gun${i + 1}` }),
          // Two to the chest, one to the head, at 7 yards.
          act("takeAim", {
            gun: `gun${i + 1}`,
            target: { kind: "point", at: { x, y: 1.35, z: 6.4 }, frame: "world" },
          }),
          act("recoil", { gun: `gun${i + 1}` }),
          act("recoil", { gun: `gun${i + 1}` }),
          act("takeAim", {
            gun: `gun${i + 1}`,
            target: { kind: "point", at: { x, y: 1.65, z: 6.4 }, frame: "world" },
          }),
          act("recoil", { gun: `gun${i + 1}` }),
          act("lowReady", { gun: `gun${i + 1}` }),
          act("look", { target: { kind: "point", at: { x: x + 3, y: 1.6, z: 4 }, frame: "world" } }),
          act("look", { target: { kind: "point", at: { x: x - 3, y: 1.6, z: 4 }, frame: "world" } }),
          act("highReady", { gun: `gun${i + 1}`, hold: 1 }),
        ]),
    ),
    [-2.2, 0, 2.2].flatMap(
      (x: number, i: number): IPlaygroundComposition.IObject[] =>
        counter(
          `bench${i + 1}`,
          `gun${i + 1}`,
          "createHandgun",
          "compact",
          x,
          0,
        ),
    ),
  ),
];
