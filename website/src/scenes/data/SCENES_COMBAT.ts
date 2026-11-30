import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";

const { act, at, mutual, object, person, scene }: typeof SceneBuild =
  SceneBuild;

/** The combat scenes the master's vocabulary plays. */
export const SCENES_COMBAT: readonly IScene[] = [
  scene(
    {
      id: "sparring",
      title: "Muay Thai sparring",
      summary:
        "Two Muay Thai fighters spar: a teep for range, a body kick checked and returned, jab and cross, then the plum clinch with three knees and a horizontal elbow, until a teep breaks them apart.",
      setting: "combat",
      roles: { red: "nak muay", blue: "nak muay" },
      needs: [],
      view: "side",
      featured: 2,
    },
    "sparring",
    [
      // Red leads; Blue's defences answer Red's strikes by their anchors, and
      // Blue's own kick and teep are synced onto Red's shell and Red being
      // pushed. The plum holds the head with both hands, elbows squeezed
      // together, and the knees pull the head down into them (Evolve MMA).
      person("red", "m1", 0, 0, 0, [
        act("martialArt", { kind: "muayThaiStanceReset", hold: 0.6 }),
        act("guard", {
          duration: 0.6,
          style: "kickboxing",
          facing: at("blue", "face"),
        }),
        // The teep: knee up first, the ball of the foot, hips forward.
        act(
          "kick",
          { technique: "push", leg: "lead", at: at("blue", "abdomen") },
          { anchor: "mt-teep" },
        ),
        act(
          "kick",
          { technique: "round", leg: "rear", at: at("blue", "ribsLeft") },
          { anchor: "mt-body" },
        ),
        act(
          "guard",
          { duration: 1, style: "kickboxing", facing: at("blue", "face") },
          { anchor: "mt-shell" },
        ),
        act(
          "punch",
          { technique: "straight", hand: "lead", at: at("blue", "face") },
          { anchor: "mt-jab" },
        ),
        act(
          "punch",
          { technique: "straight", hand: "rear", at: at("blue", "chin") },
          { anchor: "mt-cross" },
        ),
        act("step", { direction: "forward", steps: 1, guard: "kickboxing" }),
        act(
          "punch",
          { technique: "hook", hand: "lead", at: at("blue", "jawRight") },
          { anchor: "mt-hook" },
        ),
        act("clinch", { partner: "blue", grip: "plum", hold: 0.3 }),
        act(
          "knee",
          { at: at("blue", "abdomen"), leg: "rear" },
          { anchor: "mt-knee1" },
        ),
        act(
          "knee",
          { at: at("blue", "abdomen"), leg: "lead" },
          { anchor: "mt-knee2" },
        ),
        act(
          "knee",
          { at: at("blue", "abdomen"), leg: "rear" },
          { anchor: "mt-knee3" },
        ),
        act(
          "closeStrike",
          {
            technique: "horizontalElbow",
            arm: "rear",
            at: at("blue", "templeLeft"),
          },
          { anchor: "mt-elbow" },
        ),
        act(
          "pushed",
          { target: at("blue", "soleRight") },
          { anchor: "mt-teeped" },
        ),
        act("step", { direction: "back", steps: 1, guard: "kickboxing" }),
        act("step", { direction: "right", steps: 2, guard: "kickboxing" }),
        act("guard", {
          duration: 1,
          style: "kickboxing",
          facing: at("blue", "face"),
        }),
      ]),
      person("blue", "m2", 0, 1.9, 180, [
        act("martialArt", { kind: "muayThaiStanceReset", hold: 0.6 }),
        act("guard", {
          duration: 0.6,
          style: "kickboxing",
          facing: at("red", "face"),
        }),
        act(
          "pushed",
          { target: at("red", "soleLeft") },
          { sync: { of: "mt-teep", event: "impact" } },
        ),
        act("defend", { kind: "check", against: "mt-body" }),
        act(
          "kick",
          { technique: "round", leg: "rear", at: at("red", "ribsLeft") },
          {
            sync: {
              of: "mt-shell",
              event: "set",
              offset: 0.25,
              align: "impact",
            },
          },
        ),
        act("defend", { kind: "parry", against: "mt-jab" }),
        act("defend", { kind: "slip", against: "mt-cross" }),
        act("defend", { kind: "cover", against: "mt-hook" }),
        act("defend", { kind: "check", against: "mt-knee1" }),
        act("defend", { kind: "elbowBlock", against: "mt-knee2" }),
        act("defend", { kind: "check", against: "mt-knee3" }),
        act("defend", { kind: "cover", against: "mt-elbow" }),
        act(
          "kick",
          { technique: "push", leg: "rear", at: at("red", "abdomen") },
          { sync: { of: "mt-teeped", event: "start", align: "impact" } },
        ),
        act("step", { direction: "left", steps: 2, guard: "kickboxing" }),
        act("guard", {
          duration: 1,
          style: "kickboxing",
          facing: at("red", "face"),
        }),
      ]),
    ],
  ),
  scene(
    {
      id: "dojo",
      title: "Wing Chun chi sau",
      summary:
        "Two Wing Chun students set their stance and roll chi sau, forearms in contact through bong sau, taan sau and fook sau, until one breaks out with three chain punches that the other slaps aside with pak sau.",
      setting: "combat",
      roles: { kit: "student", lam: "student" },
      needs: [],
      view: "side",
    },
    "dojo",
    [
      // The rolling form (poon sau): shoulders free of tension, a constant
      // forward intention, the elbow kept on the centre (wslwingchun; Ho Kam
      // Ming on yee jee kim yeung ma). Kit breaks out of the roll with chain
      // punches; Lam answers each with a slapping parry.
      person("kit", "m1", 0, 0, 0, [
        act("martialArt", { kind: "wingChunStance", hold: 1 }),
        act("chiSau", { partner: "lam", count: 6 }),
        act("chainPunch", { at: at("lam", "sternum") }, { anchor: "cs-p1" }),
        act("rearChainPunch", { at: at("lam", "sternum") }, { anchor: "cs-p2" }),
        act("chainPunch", { at: at("lam", "sternum") }, { anchor: "cs-p3" }),
        act("martialArt", { kind: "wingChunStance", hold: 1 }),
      ]),
      person("lam", "f1", 0, 0.75, 180, [
        act("martialArt", { kind: "wingChunStance", hold: 1 }),
        act("chiSau", { partner: "kit", count: 6 }),
        act("handParry", { against: "cs-p1" }),
        act("handParry", { against: "cs-p2" }),
        act("handParry", { against: "cs-p3" }),
        act("martialArt", { kind: "wingChunStance", hold: 1 }),
      ]),
    ],
  ),
  scene(
    {
      id: "taekwondo-kyorugi",
      title: "Taekwondo sparring",
      summary:
        "Two taekwondo athletes spar under World Taekwondo scoring: a turning kick to the trunk blocked and answered by a back kick, an axe kick to the face, and a spinning hook kick to the head.",
      setting: "combat",
      roles: { hong: "athlete", chung: "athlete" },
      needs: [],
      view: "side",
    },
    "taekwondo-kyorugi",
    [
      // Hong leads; Chung's kicks are synced onto Hong's own reactions. A
      // turning kick scores more than a plain one: four to the trunk, five to
      // the head (World Taekwondo, via olympics.com).
      person("hong", "m1", 0, 0, 0, [
        act("martialArt", { kind: "taekwondoStanceReset", hold: 0.8 }),
        act("step", { direction: "forward", steps: 1 }),
        act(
          "roundKick",
          { at: at("chung", "ribsLeft") },
          { anchor: "tk-round" },
        ),
        act(
          "pushed",
          { target: at("chung", "heelRight") },
          { anchor: "tk-back" },
        ),
        act("step", { direction: "back", steps: 1 }),
        act(
          "flinch",
          { target: at("chung", "heelLeft"), intensity: 0.6 },
          { anchor: "tk-axe" },
        ),
        act("step", { direction: "forward", steps: 1 }),
        act(
          "spinningHookKick",
          { at: at("chung", "templeLeft") },
          { anchor: "tk-spin" },
        ),
        act("martialArt", { kind: "taekwondoStanceReset", hold: 1 }),
      ]),
      person("chung", "m2", 0, 2.4, 180, [
        act("martialArt", { kind: "taekwondoStanceReset", hold: 0.8 }),
        act("elbowBlock", { against: "tk-round" }),
        act(
          "backKick",
          { at: at("hong", "abdomen") },
          { sync: { of: "tk-back", event: "start", align: "impact" } },
        ),
        act(
          "axeKick",
          { at: at("hong", "face") },
          { sync: { of: "tk-axe", event: "start", align: "impact" } },
        ),
        act(
          "flinch",
          { target: at("hong", "heelRight"), intensity: 0.8 },
          { sync: { of: "tk-spin", event: "impact" } },
        ),
        act("martialArt", { kind: "taekwondoStanceReset", hold: 1 }),
      ]),
    ],
  ),
  scene(
    {
      id: "capoeira-roda",
      title: "Capoeira game",
      summary:
        "Two capoeiristas play in the roda: both ginga, one sweeps a meia lua de frente over the other's esquiva, and the other answers with an armada that passes over an esquiva in turn.",
      setting: "combat",
      roles: { ze: "capoeirista", rui: "capoeirista" },
      needs: [],
      view: "side",
    },
    "capoeira-roda",
    [
      // The game avoids a direct clash: each kick sweeps the height of the
      // partner's head and the partner goes under it (meia lua de frente as an
      // extended leg's arc at the opponent's height, Wikipedia; esquiva baixa).
      // Ze leads; Rui's armada is synced onto Ze's own esquiva.
      person("ze", "m1", 0, 0, 0, [
        act("martialArt", { kind: "capoeiraGinga", lead: "left" }),
        act("martialArt", { kind: "capoeiraGinga", lead: "right" }),
        act("meiaLuaDeFrente", { at: at("rui", "face") }, { anchor: "cp-meia" }),
        act("martialArt", { kind: "capoeiraGinga", lead: "left" }),
        act("esquiva", {}, { anchor: "cp-esq" }),
        act("martialArt", { kind: "capoeiraGinga", lead: "right" }),
      ]),
      person("rui", "m2", 0, 1.8, 180, [
        act("martialArt", { kind: "capoeiraGinga", lead: "left" }),
        act("martialArt", { kind: "capoeiraGinga", lead: "right" }),
        act(
          "esquiva",
          {},
          { sync: { of: "cp-meia", align: "lowest", offset: -0.1 } },
        ),
        act(
          "armada",
          { at: at("ze", "face") },
          { sync: { of: "cp-esq", event: "start", offset: 0.35, align: "impact" } },
        ),
        act("martialArt", { kind: "capoeiraGinga", lead: "left" }),
      ]),
    ],
  ),
  scene(
    {
      id: "judo-ashi-waza",
      title: "Judo foot sweep and outer reap",
      summary:
        "Two judoka bow and take their grips; tori's forward foot sweep comes too early and uke steps over it, then tori breaks uke back and reaps him with o-soto-gari.",
      setting: "combat",
      roles: { tor: "tori", uke: "uke" },
      needs: [],
      view: "side",

      // The alternate cast cannot keep the sleeve contact at these marks.
      bodySwap: false,
    },
    "judo-ashi-waza",
    [
      // De-ashi-harai sweeps the stepping foot "on the verge of placing his
      // weight" on it (IJF); swept before the weight comes, uke steps over
      // it. O-soto-gari then reaps the leg uke's weight is on.
      person("tor", "m2", 0, -0.27, 8, [
        act("gesture", { kind: "bow", depth: 30 }),
        act("gesture", { kind: "squareShoulders" }),
        act("stand", { hold: 1, sway: 0 }),
      ]),
      person("uke", "m1", 0.09, 0.27, 188, [
        act("gesture", { kind: "bow", depth: 30 }),
        act("gesture", { kind: "squareShoulders" }),
        act("stand", { hold: 1, sway: 0 }),
      ]),
    ],
    [-0.6096, 0, 0.6096].flatMap((x: number, column: number) =>
      [-0.65, 1.22].map((z: number, row: number) => ({
        ...object(
          `mat-${column}-${row}`,
          "createExerciseMat",
          "gym",
          x,
          z,
          0,
          -0.0127,
          { length: 1.87, width: 0.6096 },
        ),
        fixed: true,
      })),
    ),
    [
      mutual(
        "grappling",
        { initiator: "tor", receiver: "uke" },
        { kind: "deAshiHarai", outcome: "denied", side: "right" },
      ),
      mutual(
        "grappling",
        { initiator: "tor", receiver: "uke" },
        { kind: "oSotoGari", outcome: "complete", side: "right" },
      ),
    ],
  ),
];
