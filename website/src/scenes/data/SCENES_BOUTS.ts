import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";

const { act, at, mutual, person, scene, sheathed }: typeof SceneBuild =
  SceneBuild;

/** A fencing step's length, metres: within what an advance and a retreat accept for every site body (the smallest takes up to 0.366). */
const STEP: number = 0.35;

/**
 * The long combat bouts: two performers trading strikes, defences and
 * footwork in one exchange after another.
 *
 * An answer names only an action composed before it, and the first
 * performer's chain is composed before the second's. So the first performer
 * leads: the second's defences answer the leader's strikes by their anchors,
 * and the second's counters are synced onto the leader's own reactions (a
 * held guard, a lean back, a step away, a fall), so each blow arrives as the
 * leader blocks or sells it. The wrestlers' exchange is the grappling
 * mutual's, whose two roles share one clock.
 */
export const SCENES_BOUTS: readonly IScene[] = [
  scene(
    {
      id: "kickboxing-round",
      title: "Kickboxing round",
      summary:
        "Two kickboxers trade combinations and counters until a head kick knocks one down.",
      setting: "combat",
      roles: { red: "kickboxer", blu: "kickboxer" },
      needs: [],
      view: "side",
    },
    "kickboxing-round",
    [
      // Both elite, opening at kicking range: Ren presses behind a feint and
      // a Dutch combination that ends in a low kick; Kai defends it with a
      // parry, a slip, a roll and a check and counters off the check; Ren
      // answers, then feints, digs the liver and ends it with a head kick.
      person(
        "red",
        "m1",
        0,
        0,
        0,
        [
          act("guard", {
            duration: 0.5,
            style: "kickboxing",
            facing: at("blu", "face"),
          }),
          act("step", { direction: "right", steps: 2 }),
          act(
            "leanBack",
            { target: at("blu", "handBackLeft") },
            { anchor: "kr-lean" },
          ),
          act("step", { direction: "forward", steps: 1 }),
          act(
            "jab",
            { at: at("blu", "face"), feint: 0.4 },
            { anchor: "kr-feint" },
          ),
          act("step", { direction: "forward", steps: 1 }),
          act("jab", { at: at("blu", "face") }, { anchor: "kr-jab" }),
          act("cross", { at: at("blu", "chin") }, { anchor: "kr-cross" }),
          act("leadHook", { at: at("blu", "jawRight") }, { anchor: "kr-hook" }),
          act(
            "roundKick",
            { at: at("blu", "thighOuterLeft") },
            { anchor: "kr-low" },
          ),
          // Kai's counters land on Ren's guard and braced elbow: Ren is
          // composed first, so Kai's strikes are timed to these instants.
          act(
            "guard",
            { duration: 0.5, style: "kickboxing" },
            { anchor: "kr-shell" },
          ),
          act("braceImpact", {}, { anchor: "kr-brace" }),
          act("guard", { duration: 0.4, style: "kickboxing" }),
          act(
            "rearHook",
            { at: at("blu", "jawLeft") },
            { anchor: "kr-counter" },
          ),
          act("guard", { duration: 0.8, style: "kickboxing" }),
          act(
            "pushed",
            { target: at("blu", "soleRight") },
            { anchor: "kr-teeped" },
          ),
          act("step", { direction: "forward", steps: 1 }),
          act(
            "jab",
            { at: at("blu", "face"), feint: 0.5 },
            { anchor: "kr-feint2" },
          ),
          act("leadHook", { at: at("blu", "liver") }, { anchor: "kr-body" }),
          act(
            "roundKick",
            { at: at("blu", "templeLeft") },
            { anchor: "kr-ko" },
          ),
          act("victory"),
        ],
        "elite",
      ),
      person(
        "blu",
        "m2",
        0,
        2.5,
        180,
        [
          act("guard", {
            duration: 0.5,
            style: "kickboxing",
            facing: at("red", "face"),
          }),
          act("step", { direction: "left", steps: 2 }),
          act(
            "jab",
            { at: at("red", "face"), accuracy: "miss" },
            { sync: { of: "kr-lean", event: "stroke", align: "impact" } },
          ),
          act("swayBack", { against: "kr-feint" }),
          act("handParry", { against: "kr-jab" }),
          act("cover", { against: "kr-cross" }),
          act("checkKick", { against: "kr-low" }),
          act(
            "cross",
            { at: at("red", "chin") },
            { sync: { of: "kr-shell", event: "set", align: "impact" } },
          ),
          act(
            "switchKick",
            { at: at("red", "ribsRight") },
            {
              sync: {
                of: "kr-brace",
                event: "start",
                offset: 1.3,
                align: "impact",
              },
            },
          ),
          act("rollUnder", { against: "kr-counter" }),
          act(
            "teep",
            { at: at("red", "abdomen") },
            { sync: { of: "kr-teeped", event: "start", align: "impact" } },
          ),
          act("highBlock", { against: "kr-feint2" }),
          act(
            "flinch",
            { target: at("red", "handBackLeft"), intensity: 0.8 },
            { sync: { of: "kr-body", event: "impact" } },
          ),
          act(
            "knockdown",
            { target: at("red", "footTopRight"), hold: 2 },
            { sync: { of: "kr-ko", event: "impact" } },
          ),
        ],
        "elite",
      ),
    ],
  ),
  scene(
    {
      id: "boxing-counters",
      title: "Boxing counters",
      summary:
        "Two boxers work the four classic defences into their counters: a parry, a slip with the cross over it, a roll under the hook, a pull counter, and a check hook that pivots off the line.",
      setting: "combat",
      roles: { ana: "boxer", bea: "boxer" },
      needs: [],
      view: "side",
    },
    "boxing-counters",
    [
      // Ana leads. Bea's counters are synced onto Ana's own reactions (a
      // flinch, a shell, a pivot), so each counter lands as Ana takes or
      // evades it. Combination punches land about 0.35 s apart (Piorkowski,
      // Lees and Barton 2011: four in-synch punches, first to fourth contact
      // 1.04-1.06 s).
      person("ana", "f1", 0, 0, 0, [
        act("guard", {
          duration: 1,
          style: "boxing",
          facing: at("bea", "face"),
        }),
        act("step", { direction: "forward", steps: 1, guard: "boxing" }),
        // Parry, then slip: the second jab is slipped and crossed over.
        act("jab", { at: at("bea", "face") }, { anchor: "ba-jab1" }),
        act("jab", { at: at("bea", "face") }, { anchor: "ba-jab2" }),
        // The slip must finish before the cross over it can land.
        act("guard", { duration: 0.35, style: "boxing" }),
        act(
          "flinch",
          { target: at("bea", "handBackRight"), intensity: 0.6 },
          { anchor: "ba-hit" },
        ),
        // Cross, body hook, head hook: pulled, blocked on the elbow, rolled.
        act("cross", { at: at("bea", "chin") }, { anchor: "ba-cross" }),
        act("leadHook", { at: at("bea", "liver") }, { anchor: "ba-body" }),
        act("leadHook", { at: at("bea", "jawRight") }, { anchor: "ba-hook" }),
        // Bea's counters out of the roll land on the shell.
        act(
          "guard",
          { duration: 1.2, style: "boxing" },
          { anchor: "ba-shell" },
        ),
        act("jab", { at: at("bea", "abdomen") }, { anchor: "ba-jab3" }),
        // The overcommitted cross is pulled and countered.
        act("cross", { at: at("bea", "chin") }, { anchor: "ba-cross2" }),
        act(
          "guard",
          { duration: 1.2, style: "boxing" },
          { anchor: "ba-shell2" },
        ),
        // Bea comes in with a jab: the check hook meets her, and Ana pivots off
        // the line on the lead foot (Atlas: "pivot off of it").
        act(
          "leadHook",
          { at: at("bea", "jawRight") },
          { anchor: "ba-check" },
        ),
        act(
          "step",
          { direction: "left", steps: 1, length: 0, turn: 60, guard: "boxing" },
          { anchor: "ba-pivot" },
        ),
        act("guard", { duration: 1.5, style: "boxing" }),
      ]),
      person("bea", "f2", 0, 1.55, 180, [
        act("guard", {
          duration: 1.4,
          style: "boxing",
          facing: at("ana", "face"),
        }),
        act("handParry", { against: "ba-jab1" }),
        act("slip", { against: "ba-jab2" }),
        act(
          "cross",
          { at: at("ana", "chin") },
          { sync: { of: "ba-hit", event: "start", align: "impact" } },
        ),
        act("swayBack", { against: "ba-cross" }),
        act("elbowBlock", { against: "ba-body" }),
        act("rollUnder", { against: "ba-hook" }),
        act(
          "rearHook",
          { at: at("ana", "ribsLeft") },
          {
            sync: {
              of: "ba-shell",
              event: "set",
              offset: 0.2,
              align: "impact",
            },
          },
        ),
        act(
          "leadHook",
          { at: at("ana", "jawRight") },
          {
            sync: {
              of: "ba-shell",
              event: "set",
              offset: 0.6,
              align: "impact",
            },
          },
        ),
        act("elbowBlock", { against: "ba-jab3" }),
        act("swayBack", { against: "ba-cross2" }),
        act(
          "cross",
          { at: at("ana", "chin") },
          {
            sync: {
              of: "ba-shell2",
              event: "set",
              offset: 0.1,
              align: "impact",
            },
          },
        ),
        act(
          "jab",
          { at: at("ana", "face"), accuracy: "miss" },
          { sync: { of: "ba-check", event: "start", align: "impact" } },
        ),
        act(
          "flinch",
          { target: at("ana", "handBackLeft"), intensity: 0.5 },
          { sync: { of: "ba-check", event: "impact" } },
        ),
        act("guard", {
          duration: 1.5,
          style: "boxing",
          facing: at("ana", "face"),
        }),
      ]),
    ],
  ),
  scene(
    {
      id: "wrestling-scramble",
      title: "Wrestling scramble",
      summary:
        "Two freestyle wrestlers circle in their stances; one single leg is stopped, and the attacker re-shoots a double leg that takes the defender down.",
      setting: "combat",
      roles: { red: "wrestler", blue: "wrestler" },
      needs: [],
      skill: "novice",

      // The alternate cast cannot reach the staged grips at these marks.
      bodySwap: false,
    },
    "wrestling-scramble",
    [
      person("red", "m1", 0, -0.21, 0, [
        act("stand", { hold: 0.4, sway: 0 }),
        act("step", { direction: "left", steps: 1, length: 0.25 }),
        act("step", { direction: "right", steps: 1, length: 0.25 }),
        act("crouch", { depth: "partial", hold: 0.8 }),
        act("step", { direction: "forward", steps: 1, length: 0.2 }),
        act("step", { direction: "back", steps: 1, length: 0.2 }),
        act("step", { direction: "right", steps: 1, length: 0.25 }),
        act("step", { direction: "left", steps: 1, length: 0.25 }),
        act("step", { direction: "forward", steps: 1, length: 0.2 }),
        act("step", { direction: "back", steps: 1, length: 0.2 }),
        act("step", { direction: "left", steps: 1, length: 0.25 }),
        act("step", { direction: "right", steps: 1, length: 0.25 }),
        act("stand", { hold: 0.3, sway: 0 }),
      ]),
      person("blue", "m2", -0.46, 0.9, 165, [
        act("stand", { hold: 0.4, sway: 0 }),
        act("step", { direction: "right", steps: 1, length: 0.25 }),
        act("step", { direction: "left", steps: 1, length: 0.25 }),
        act("crouch", { depth: "partial", hold: 0.8 }),
        act("step", { direction: "back", steps: 1, length: 0.2 }),
        act("step", { direction: "forward", steps: 1, length: 0.2 }),
        act("step", { direction: "left", steps: 1, length: 0.25 }),
        act("step", { direction: "right", steps: 1, length: 0.25 }),
        act("step", { direction: "back", steps: 1, length: 0.2 }),
        act("step", { direction: "forward", steps: 1, length: 0.2 }),
        act("step", { direction: "right", steps: 1, length: 0.25 }),
        act("step", { direction: "left", steps: 1, length: 0.25 }),
        act("stand", { hold: 0.3, sway: 0 }),
      ]),
    ],
    [],
    [
      mutual(
        "grappling",
        { initiator: "red", receiver: "blue" },
        { kind: "singleLeg", outcome: "denied" },
      ),
      // The defender sprawls the single, so the attacker switches to a double
      // leg and drives through (Human Kinetics, takedown counter drills).
      mutual(
        "grappling",
        { initiator: "red", receiver: "blue" },
        { kind: "doubleLeg", outcome: "complete" },
      ),
    ],
  ),
  scene(
    {
      id: "sabre-bout",
      title: "Sabre bout",
      summary:
        "Two sabreurs fence two touches under the priority rules: a lunging cut to the head parried in quinte and riposted to the head, then a beat and a lunging cut to the flank on the opponent's advance.",
      setting: "combat",
      roles: { red: "fencer", blu: "fencer" },
      needs: [],
      view: "side",

      // The alternate cast cannot hold the head parry at these marks.
      bodySwap: false,
    },
    "sabre-bout",
    [
      person("red", "m1", 0, 0, 0, [
        act("pickUp", {
          prop: "sabreR",
          handle: "grip",
          use: SceneBuild.BLADE_USE,
        }),
        // Touch 1: the attack is the extending arm; it ends as the front
        // foot lands (FIE). Blu's parry gives him the riposte "without
        // indecision or delay".
        act("enGarde", { blade: "sabreR", duration: 0.8 }),
        act("advance", { length: STEP }),
        act(
          "swordCut",
          {
            blade: "sabreR",
            from: "above",
            target: at("blu", "crown"),
            outcome: "parried",
            advance: "lunge",
          },
          { anchor: "sb-head" },
        ),
        act("enGarde", { blade: "sabreR", duration: 0.3 }),
        act(
          "flinch",
          { target: at("blu", "palmRight"), intensity: 0.5 },
          { anchor: "sb-hit" },
        ),
        act("retreat", { length: STEP }),
        act("enGarde", { blade: "sabreR", duration: 1 }),
        // Touch 2: Red gives ground to draw Blu's advance, beats the blade
        // (a beat takes priority) and cuts to the outside flank.
        act("retreat", { length: STEP }),
        act(
          "beat",
          { blade: "sabreR", line: "highInside" },
          { anchor: "sb-beat" },
        ),
        act(
          "swordCut",
          {
            blade: "sabreR",
            from: "backhand",
            target: at("blu", "ribsRight"),
            advance: "lunge",
          },
          { anchor: "sb-flank" },
        ),
        act("enGarde", { blade: "sabreR", duration: 1.4 }),
      ]),
      person("blu", "m2", 0, 1.55, 180, [
        act("pickUp", {
          prop: "sabreB",
          handle: "grip",
          use: SceneBuild.BLADE_USE,
        }),
        act("enGarde", { blade: "sabreB", duration: 0.8 }),
        act(
          "parry",
          { blade: "sabreB", against: "sb-head" },
          { sync: { of: "sb-head", align: "stroke" } },
        ),
        act(
          "swordCut",
          { blade: "sabreB", from: "above", target: at("red", "crown") },
          { sync: { of: "sb-hit", event: "start", align: "impact" } },
        ),
        act("enGarde", { blade: "sabreB", duration: 0.8 }),
        act(
          "advance",
          { length: STEP },
          { sync: { of: "sb-beat", event: "start", offset: -0.4 } },
        ),
        act(
          "flinch",
          { target: at("red", "palmRight"), intensity: 0.5 },
          { sync: { of: "sb-flank", event: "impact" } },
        ),
        act("enGarde", { blade: "sabreB", duration: 1.4 }),
      ]),
    ],
    [
      sheathed("sabreR", "sabre", "red", "left"),
      sheathed("sabreB", "sabre", "blu", "left"),
    ],
  ),
  scene(
    {
      id: "stage-brawl",
      title: "Stage brawl",
      summary:
        "Two actors play a fist fight with stage-combat punches: a distracting jab, a haymaker sold over the shoulder, a duck under a hook, a no-contact punch to the stomach and an uppercut, then a haymaker that drops one.",
      setting: "combat",
      roles: { rex: "actor", ned: "actor" },
      needs: [],
      view: "side",
    },
    "stage-brawl",
    [
      // Every blow misses on purpose and the receiver sells it: a face blow
      // passes 6-8 in clear of its target, a swing over a duck 8-12 in above
      // the head (Liles, Stage Combat Terminology; BYU TEDB lessons 6 and 7).
      // Rex leads; Ned's two blows are synced onto Rex's own sells.
      person("rex", "m2", 0, 0, 0, [
        // The cue: fists up in the boxing position, eye contact.
        act("guard", { duration: 1, facing: at("ned", "face") }),
        act(
          "jab",
          { at: at("ned", "face"), accuracy: "miss" },
          { anchor: "sb-jab" },
        ),
        // The John Wayne: a swing at shoulder height across the face.
        act(
          "rearHook",
          { at: at("ned", "jawLeft"), accuracy: "miss" },
          { anchor: "sb-wayne" },
        ),
        act("guard", { duration: 0.6, facing: at("ned", "face") }),
        // The hook Ned ducks: down and away, never toward it.
        act(
          "leadHook",
          { at: at("ned", "jawRight"), accuracy: "miss" },
          { anchor: "sb-swing" },
        ),
        // The stomach punch stops short; Ned knaps and doubles over.
        act(
          "cross",
          { at: at("ned", "abdomen"), accuracy: "miss" },
          { anchor: "sb-gut" },
        ),
        act(
          "leadUppercut",
          { at: at("ned", "chin"), accuracy: "miss" },
          { anchor: "sb-up" },
        ),
        act("step", { direction: "forward", steps: 1, length: 0.25 }),
        // Ned's haymaker is sold over the shoulder, his second drops Rex.
        act(
          "slapped",
          { target: at("ned", "handBackRight") },
          { anchor: "sb-sold" },
        ),
        act("step", { direction: "back", steps: 1, length: 0.3 }),
        act(
          "knockdown",
          { target: at("ned", "handBackLeft"), hold: 2 },
          { anchor: "sb-drop" },
        ),
      ]),
      person("ned", "m1", 0, 0.9, 180, [
        act("guard", { duration: 1, facing: at("rex", "face") }),
        act(
          "flinch",
          { target: at("rex", "handBackLeft"), intensity: 0.4 },
          { sync: { of: "sb-jab", event: "impact" } },
        ),
        act(
          "slapped",
          { target: at("rex", "handBackRight") },
          { sync: { of: "sb-wayne", event: "impact" } },
        ),
        act(
          "duck",
          {},
          { sync: { of: "sb-swing", align: "lowest", offset: -0.1 } },
        ),
        act(
          "flinch",
          { target: at("rex", "handBackRight"), intensity: 1 },
          { sync: { of: "sb-gut", event: "impact" } },
        ),
        act(
          "flinch",
          { target: at("rex", "handBackLeft"), intensity: 0.7 },
          { sync: { of: "sb-up", event: "impact" } },
        ),
        act(
          "rearHook",
          { at: at("rex", "jawLeft"), accuracy: "miss" },
          { sync: { of: "sb-sold", event: "start", align: "impact" } },
        ),
        act(
          "leadHook",
          { at: at("rex", "jawRight"), accuracy: "miss" },
          { sync: { of: "sb-drop", event: "start", align: "impact" } },
        ),
        act("step", { direction: "back", steps: 1, length: 0.3 }),
        act("guard", { duration: 1.5, facing: at("rex", "face") }),
      ]),
    ],
  ),
];
