import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";

const {
  act,
  carrier,
  drawn,
  object,
  person,
  scene,
  seated,
  sheathe,
}: typeof SceneBuild = SceneBuild;

/** The range shooter's mark downrange: chest height at 7 yards (6.4 m), world. */
const DOWNRANGE: SceneBuild.PointTarget = {
  kind: "point",
  at: { x: 0, y: 1.4, z: 6.4 },
  frame: "world",
};

/**
 * Seitei Iai form 5, Kesa-giri, as one practitioner performs it (ZNKR; AKBAN;
 * AUSKF judging points): the walk in, the drawing cut rising from the
 * opponent's right side (nukitsuke as gyaku-kesa), the two-handed kesa cut down
 * from the left shoulder (kirioroshi), the step back into hasso, and the
 * sheathing (noto), then back to the start and the bow.
 *
 * @param subject The practitioner.
 * @param body The body.
 * @param x The floor mark across the line.
 * @param sword The katana's id.
 * @param saya The scabbard's id.
 * @returns The practitioner.
 */
function kesaGiri(
  subject: string,
  body: string,
  x: number,
  sword: string,
  saya: string,
): SceneBuild.Performer {
  return person(subject, body, x, 0, 0, [
    act("stand", { hold: 1 }),
    act("step", { direction: "forward", steps: 2, length: 0.4 }),
    ...drawn(sword, saya),
    act("draw", { blade: sword }),
    act("swordCut", { blade: sword, hands: 2, from: "aboveForehand" }),
    act("retreat", { length: 0.3 }),
    act("vomTag", { blade: sword, hands: 2, duration: 1 }),
    sheathe(sword, saya),
    act("step", { direction: "back", steps: 2, length: 0.4 }),
    act("gesture", { kind: "bow" }),
  ]);
}

/**
 * The combat scenes of the lexicon's blade and firearm-handling rows: an iaido
 * form, a knife drill, and a handgun shot and reloaded off the range counter.
 */
export const SCENES_BLADES: readonly IScene[] = [
  scene(
    {
      id: "sword-drill",
      title: "Iaido: Kesa-giri",
      summary:
        "Two iaidoka perform Seitei Iai form 5 side by side: the drawing cut rising diagonally, the two-handed kesa cut down, the step back into hasso, and the katana sheathed again.",
      setting: "combat",
      roles: { ari: "iaidoka", ben: "iaidoka" },
      needs: [],

      // A katana's curve takes its point off the straight slide a sheath
      // accepts today; the draw and the noto wait on an arc-following slide.
      refusedUntil: 4329,
    },
    "sword-drill",
    [
      kesaGiri("ari", "m1", -0.8, "swordA", "scabbardA"),
      kesaGiri("ben", "f1", 0.8, "swordB", "scabbardB"),
    ],
    [
      carrier("scabbardA", "scabbard", "katana", "ari", "left", 15),
      seated("swordA", "katana", "scabbardA"),
      carrier("scabbardB", "scabbard", "katana", "ben", "left", 15),
      seated("swordB", "katana", "scabbardB"),
    ],
  ),
  scene(
    {
      id: "knife-drill",
      title: "Kali knife drill",
      summary:
        "Two Kali trainees draw and drill the angles of attack in the air, one in forward grip and one in reverse grip: the forehand and backhand slashes as a figure eight and the thrust, stepping in and out on the triangle, and sheathe.",
      setting: "combat",
      roles: { cal: "trainee", dee: "trainee" },
      needs: [],
    },
    "knife-drill",
    [
      // Angles 1 and 2 (forehand, backhand) and 5 (the thrust), the
      // Inosanto-lineage numbering (JKD-concepts Eskrima handout).
      person("cal", "m2", -0.8, 0, 0, [
        ...drawn("knife", "sheathC"),
        act("enGarde", { blade: "knife", duration: 0.6 }),
        act("knifeSlash", { blade: "knife" }),
        act("knifeBackslash", { blade: "knife" }),
        act("knifeStab", { blade: "knife" }),
        act("advance"),
        act("knifeSlash", { blade: "knife" }),
        act("knifeBackslash", { blade: "knife" }),
        act("knifeStab", { blade: "knife" }),
        act("retreat"),
        act("knifeSlash", { blade: "knife" }),
        act("knifeBackslash", { blade: "knife" }),
        act("knifeSlash", { blade: "knife" }),
        act("knifeBackslash", { blade: "knife" }),
        act("enGarde", { blade: "knife", duration: 1 }),
        sheathe("knife", "sheathC"),
      ]),
      person("dee", "f2", 0.8, 0, 0, [
        ...drawn("dagger", "sheathD", "reverseGrip"),
        act("enGarde", { blade: "dagger", duration: 0.6 }),
        act("knifeSlash", { blade: "dagger" }),
        act("knifeBackslash", { blade: "dagger" }),
        act("stabOverhand", { blade: "dagger" }),
        act("advance"),
        act("knifeSlash", { blade: "dagger" }),
        act("knifeBackslash", { blade: "dagger" }),
        act("stabOverhand", { blade: "dagger" }),
        act("retreat"),
        act("knifeSlash", { blade: "dagger" }),
        act("knifeBackslash", { blade: "dagger" }),
        act("knifeSlash", { blade: "dagger" }),
        act("knifeBackslash", { blade: "dagger" }),
        act("enGarde", { blade: "dagger", duration: 1 }),
        sheathe("dagger", "sheathD"),
      ]),
    ],
    [
      carrier("sheathC", "sheath", "knife", "cal", "right", 0),
      seated("knife", "knife", "sheathC"),
      carrier("sheathD", "sheath", "dagger", "dee", "right", 0),
      seated("dagger", "dagger", "sheathD"),
    ],
  ),
  scene(
    {
      id: "range-counter",
      title: "Bill Drill",
      summary:
        "A shooter runs a Bill Drill from a table start: hands up, then the handgun taken off the counter and six shots fired at seven yards with even splits, and the gun laid back down.",
      setting: "combat",
      roles: { eve: "shooter" },
      needs: [],
    },
    "range-counter",
    [
      // The table start: wrists above the shoulders, the loaded pistol flat
      // on the table (NROI); six A-zone hits at 7 yards, two seconds par
      // (Shooting Illustrated).
      person("eve", "m2", 0, 0.12, 0, [
        act("surrender"),
        act("drawFirearm", { prop: "gun" }),
        act("takeAim", { gun: "gun", target: DOWNRANGE }),
        act("recoil", { gun: "gun" }),
        act("recoil", { gun: "gun" }),
        act("recoil", { gun: "gun" }),
        act("recoil", { gun: "gun" }),
        act("recoil", { gun: "gun" }),
        act("recoil", { gun: "gun" }),
        act("lowReady", { gun: "gun" }),
        act("holsterFirearm", {
          prop: "gun",
          to: { x: -0.18, y: SceneBuild.COUNTER_TOP, z: 0.42 },
        }),
      ]),
    ],
    [
      object("counter", "createTable", "counter", 0, 0.65, 180),
      object(
        "gun",
        "createHandgun",
        "compact",
        -0.18,
        0.42,
        0,
        SceneBuild.COUNTER_TOP,
      ),
    ],
  ),
  scene(
    {
      id: "reload-drill",
      title: "Reload drill",
      summary:
        "A shooter fires one round, runs a slide-lock reload at the magazine well and fires one more, then lays the handgun back on the range counter.",
      setting: "combat",
      roles: { fil: "shooter" },
      needs: [],
      refusedUntil: 3528,
    },
    "reload-drill",
    [
      person("fil", "m2", 0, 0.12, 0, [
        act("drawFirearm", { prop: "gun" }),
        act("lowReady", { gun: "gun" }),
        act("takeAim", { gun: "gun", target: DOWNRANGE }),
        act("recoil", { gun: "gun" }),
        act("reloadFirearm", {
          target: { kind: "prop", subject: "gun", point: "magazine" },
        }),
        act("takeAim", { gun: "gun", target: DOWNRANGE }),
        act("recoil", { gun: "gun" }),
        act("lowReady", { gun: "gun" }),
        act("holsterFirearm", {
          prop: "gun",
          to: { x: -0.18, y: SceneBuild.COUNTER_TOP, z: 0.42 },
        }),
      ]),
    ],
    [
      object("counter", "createTable", "counter", 0, 0.65, 180),
      object(
        "gun",
        "createHandgun",
        "compact",
        -0.18,
        0.42,
        0,
        SceneBuild.COUNTER_TOP,
      ),
    ],
  ),
];
