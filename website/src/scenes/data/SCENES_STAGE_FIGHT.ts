import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";

const { act, at, person, scene }: typeof SceneBuild = SceneBuild;

/**
 * The combat scenes of the lexicon's stage-fight family, staged as fight
 * directors teach them: every move begins with eye contact and a cue, a blow
 * passes out of distance and the receiver sells it, and in every contact
 * technique the victim makes the movement (SAFD glossary; BYU TEDB
 * hand-to-hand lessons).
 */
export const SCENES_STAGE_FIGHT: readonly IScene[] = [
  scene(
    {
      id: "stage-slap",
      title: "Stage slap",
      summary:
        "Two actors play a quarrel that escalates through slaps: a poke, a slap and a backhand sold by the head turn, a slap back, a swing leaned away from, and a last pair before the rehearsal ends.",
      setting: "combat",
      roles: { vic: "actor", wyn: "actor" },
      needs: [],
      view: "side",
    },
    "stage-slap",
    [
      // Vic leads; Wyn's slap back and swing are synced onto Vic's own sell
      // and lean. Each slap passes across in front of the face, and the head
      // turns with the hand's pass in its direction.
      person("vic", "m1", 0, 0, 0, [
        act(
          "poke",
          { target: at("wyn", "sternum"), count: 1 },
          { anchor: "ss-poke" },
        ),
        act("stand", { hold: 0.6 }),
        act(
          "stageSlap",
          { target: at("wyn", "cheekLeft") },
          { anchor: "ss-slap" },
        ),
        act(
          "backhand",
          { target: at("wyn", "cheekRight") },
          { anchor: "ss-back" },
        ),
        act("stand", { hold: 0.8 }),
        act(
          "slapped",
          { target: at("wyn", "palmRight") },
          { anchor: "ss-sold" },
        ),
        act(
          "leanBack",
          { target: at("wyn", "handBackRight") },
          { anchor: "ss-lean" },
        ),
        act(
          "stageSlap",
          { target: at("wyn", "cheekLeft") },
          { anchor: "ss-slap2" },
        ),
        act(
          "backhand",
          { target: at("wyn", "cheekRight") },
          { anchor: "ss-back2" },
        ),
        act("thumbsUp"),
      ]),
      person("wyn", "f1", 0, 0.6, 180, [
        act(
          "pushed",
          { target: at("vic", "indexTipRight") },
          { sync: { of: "ss-poke" } },
        ),
        act(
          "slapped",
          { target: at("vic", "palmRight") },
          { sync: { of: "ss-slap" } },
        ),
        act(
          "slapped",
          { target: at("vic", "handBackRight") },
          { sync: { of: "ss-back" } },
        ),
        act(
          "stageSlap",
          { target: at("vic", "cheekLeft") },
          { sync: { of: "ss-sold", event: "start", align: "stroke" } },
        ),
        act(
          "rearHook",
          { at: at("vic", "jawLeft"), accuracy: "miss" },
          { sync: { of: "ss-lean", event: "stroke", align: "impact" } },
        ),
        act(
          "slapped",
          { target: at("vic", "palmRight") },
          { sync: { of: "ss-slap2" } },
        ),
        act(
          "slapped",
          { target: at("vic", "handBackRight") },
          { sync: { of: "ss-back2" } },
        ),
        act("thumbsUp"),
      ]),
    ],
  ),
  scene(
    {
      id: "chokehold",
      title: "Stage strangle",
      summary:
        "An attacker grabs the victim by the shirt and closes a two-hand strangle; the victim, gripping the attacker's wrists, sells it, breaks free and shoves the attacker off.",
      setting: "combat",
      roles: { xia: "attacker", yan: "victim" },
      needs: [],
      view: "side",
    },
    "chokehold",
    [
      // The victim controls the strangle: both hands grip the attacker's
      // wrists and pull in while the attacker pulls away with slightly less
      // (BYU TEDB, Breaking Away and Choking).
      person("xia", "m2", 0, 0, 0, [
        act(
          "grab",
          { target: at("yan", "chestLeft"), other: at("yan", "chestRight") },
          { anchor: "ch-grab" },
        ),
        act(
          "choke",
          { target: at("yan", "neckLeft"), other: at("yan", "neckRight") },
          { anchor: "choke" },
        ),
        act("stand", { hold: 1.6 }),
        act("pushed", { target: at("yan", "palmRight") }, { anchor: "ch-off" }),
        act("shakeFist"),
      ]),
      person("yan", "m1", 0, 0.5, 180, [
        act(
          "grabbed",
          { target: at("xia", "palmRight") },
          { sync: { of: "ch-grab" } },
        ),
        act(
          "struggle",
          {
            target: at("xia", "wristLeft"),
            other: at("xia", "wristRight"),
          },
          { sync: { of: "choke", event: "strokeStart" } },
        ),
        act(
          "shove",
          { target: at("xia", "chestLeft"), hand: "right" },
          { sync: { of: "ch-off", event: "start", align: "stroke" } },
        ),
        act("guard", { duration: 1.5, facing: at("xia", "face") }),
      ]),
    ],
  ),
  scene(
    {
      id: "scuffle",
      title: "Stage hair pull",
      summary:
        "An attacker reaches for the victim's head; the victim clamps the hand to the crown and drags through the pull, throws free on the cue, is grabbed again and shoves the attacker off.",
      setting: "combat",
      roles: { zak: "attacker", abe: "victim" },
      needs: [],
      view: "side",
    },
    "scuffle",
    [
      // The attacker's hand rests on the crown; the victim holds it there and
      // makes all the movement. The attacker's small step back is the cue for
      // the push away (BYU TEDB, Breaking Away and Choking).
      person("zak", "m2", 0, 0, 0, [
        act("hairPull", { target: at("abe", "crown") }, { anchor: "sc-pull" }),
        act(
          "step",
          { direction: "back", steps: 1, length: 0.2 },
          { anchor: "sc-cue" },
        ),
        act(
          "grab",
          { target: at("abe", "upperArmRight") },
          { anchor: "sc-grab" },
        ),
        act("pushed", { target: at("abe", "palmRight") }, { anchor: "sc-off" }),
        act("shakeFist"),
        act("dontKnow"),
      ]),
      person("abe", "m1", 0, 0.6, 180, [
        act(
          "struggle",
          {
            target: at("zak", "handBackRight"),
            other: at("zak", "wristRight"),
          },
          { sync: { of: "sc-pull", event: "strokeStart" } },
        ),
        act("wince"),
        act(
          "pushed",
          { target: at("zak", "palmRight") },
          { sync: { of: "sc-cue", event: "start" } },
        ),
        act(
          "grabbed",
          { target: at("zak", "palmRight") },
          { sync: { of: "sc-grab" } },
        ),
        act(
          "shove",
          { target: at("zak", "chestLeft"), hand: "right" },
          { sync: { of: "sc-off", event: "start", align: "stroke" } },
        ),
        act("guard", { duration: 1.5, facing: at("zak", "face") }),
      ]),
    ],
  ),
];
