import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";
import { SceneTakes } from "./SceneTakes";

const { act, at, person, scene, to }: typeof SceneBuild = SceneBuild;

/**
 * A greeting in the order Kendon and Ferber (1973) describe it: sighting, a
 * distant salutation, the approach, a close salutation, then a step back to
 * personal distance (Hall's 0.46 to 1.2 m) for the talk. The handshake is the
 * greeting form of the `handshake` law (Tagne et al. 2016, two pumps), its
 * eye contact held throughout (Chaplin et al. 2000, J Pers Soc Psychol
 * 79:110). A third friend is sighted, waves from social distance and joins.
 */
const MEETING: IScene = scene(
  {
    id: "meeting",
    title: "Meeting in a square",
    summary:
      "Two friends spot each other across a square, wave, close the distance and shake hands; a third waves from the edge of the square and joins the talk.",
    setting: "everyday",
    roles: { ana: "friend", ben: "friend", cal: "friend" },
    needs: [],
    featured: 1,
  },
  "meeting",
  [
    person("ana", "f1", 0, -1.6, 0, [
      // Sighting and the distant salutation.
      act("stand", { hold: 1 }),
      act("look", { target: at("ben", "face"), cue: "seen", duration: 0.8 }),
      act("gesture", { kind: "wave" }, { anchor: "mt-wave" }),
      // The approach, then the close salutation.
      act("walk", { to: to(0, 1.25) }),
      act("stand", { hold: 0.4 }),
      act("handshake", { partner: "ben" }, { anchor: "mt-shake" }),
      // One step back, out of the handshake's reach to a talking distance.
      act("step", { direction: "back", steps: 1 }),
      act("gesture", { kind: "palmsUp" }),
      act(
        "look",
        { target: at("cal", "face"), cue: "signal", duration: 1 },
        { anchor: "mt-look" },
      ),
      act("gesture", { kind: "nod" }),
      act("stand", { hold: 0.6 }),
    ]),
    // Each synced action follows a stand long enough for the sync to cut it,
    // so the performer waits in a living stance rather than a frozen one.
    person("ben", "m1", 0, 2.2, 180, [
      act("look", { target: at("ana", "face"), cue: "seen", duration: 0.8 }),
      act("stand", { hold: 4 }),
      act(
        "gesture",
        { kind: "wave" },
        { sync: { of: "mt-wave", event: "start", offset: 0.4 } },
      ),
      act("stand", { hold: 5 }),
      act(
        "handshake",
        { partner: "ana" },
        { sync: { of: "mt-shake", event: "clasp", align: "clasp" } },
      ),
      act("gesture", { kind: "nod" }),
      act("look", { target: at("cal", "face"), cue: "signal", duration: 1 }),
      act("gesture", { kind: "raiseHand" }),
      act("gesture", { kind: "palmsUp" }),
      act("gesture", { kind: "nod" }),
    ]),
    person("cal", "m2", 2.4, -1.5, 0, [
      act("checkPhone", { hold: 1.5 }),
      act("approach", { target: at("ben", "face"), at: "social" }),
      act("stand", { hold: 7 }),
      act(
        "gesture",
        { kind: "wave" },
        {
          sync: {
            of: "mt-look",
            event: "start",
            align: "strokeStart",
            offset: -0.2,
          },
        },
      ),
      act("rest", { left: "pocket", right: "hip", hold: 1.4 }),
      act("gesture", { kind: "palmsUp" }),
      act("gesture", { kind: "nod" }),
    ]),
  ],
);

const FALL: SceneBuild.Composition = {
  version: 1,
  seed: "fall",
  performers: [
    {
      subject: "dee",
      body: "m1",
      x: 0,
      z: 0,
      yaw: 0,
      proficiency: "trained",
      actions: [
        { name: "walk", params: { to: to(0, 1) } },
        // The swapped body's recovery limit on this approach is 0.85 m/s.
        { name: "stagger", params: { speed: 0.8 } },
        { name: "knockdown", params: { hold: 1 } },
        { name: "getUp", params: {} },
      ],
    },
    {
      subject: "eve",
      body: "f2",
      x: 1.6,
      z: 1.2,
      yaw: 270,
      proficiency: "trained",
      actions: [
        { name: "stand", params: { hold: 1.2 } },
        { name: "brace", params: { kind: "impact", hold: 0.6 } },
        { name: "crouch", params: { hold: 1 } },
        { name: "kneel", params: { kind: "one", hold: 1.2 } },
        {
          name: "touch",
          params: {
            target: { kind: "self", region: "hipRight" },
            // A lower aim lets the palm close against the hip on both bodies.
            site: { up: -0.035 },
            hand: "right",
            kind: "hold",
          },
        },
        {
          name: "wipe",
          params: {
            on: {
              kind: "point",
              at: { x: -0.15, y: 0.85, z: 0.3 },
              frame: "performer",
            },
            count: 2,
          },
        },
      ],
    },
  ],
  mutuals: [],
};

/** Every site body standing side by side, for the Human page's lineup. */
const LINEUP: SceneBuild.Composition = {
  version: 1,
  seed: "lineup",
  performers: ["f1", "f2", "m1", "m2"].map(
    (body: string, index: number): SceneBuild.Performer => ({
      subject: body,
      body,
      x: (index - 1.5) * 0.9,
      z: 0,
      yaw: 0,
      proficiency: "trained",
      actions: [{ name: "stand", params: { hold: 2 } }],
    }),
  ),
  mutuals: [],
};

/**
 * A pedestrian reading her phone as she walks, after Schabrun et al. 2014
 * ("Texting and walking", PLoS One 9:e84312): slower, the head flexed over
 * the screen and the steps less straight. She looks up late at a man coming
 * the other way, stops short, steps aside with a raised hand for sorry and
 * walks on; he has slowed and holds his line.
 */
const TEXTING_WALK: IScene = scene(
  {
    id: "texting-walk",
    title: "Walking and reading",
    summary:
      "A woman walks along reading her phone, head down and slow, looks up at the last moment at a man coming the other way, stops short, steps aside with a raised hand for sorry, and walks on.",
    setting: "everyday",
    roles: { tex: "pedestrian on her phone", pas: "passer-by" },
    needs: [],
  },
  "texting-walk",
  [
    person("tex", "f2", 0, -2.4, 0, [
      act("readingWalk", { to: to(0, 1.1) }),
      act("look", {
        target: { kind: "point", at: { x: 0.1, y: 1.6, z: 2.4 }, frame: "world" },
        cue: "seen",
        duration: 0.6,
      }),
      act("wince"),
      act("step", { direction: "left", steps: 1 }),
      act("gesture", { kind: "raiseHand" }),
      act("readingWalk", { to: to(0.5, 4.2) }),
    ]),
    person("pas", "m1", -0.05, 4.4, 180, [
      act("walk", { to: to(-0.05, 2.4), pace: "slow" }),
      act("stand", { hold: 2.6 }),
      act("gesture", { kind: "nod" }),
      act("walk", { to: to(-0.05, -2.2) }),
    ]),
  ],
);

/** The everyday scenes master's vocabulary plays. */
export const SCENES_EVERYDAY: readonly IScene[] = [
  MEETING,
  TEXTING_WALK,
  {
    id: "fall-and-rise",
    title: "A fall",
    summary:
      "One person staggers, goes down and gets back up; another braces, crouches and kneels, then rises, rests a hand on her hip and wipes down an imagined counter.",
    setting: "everyday",
    cast: [
      { subject: "dee", role: "the one who falls" },
      { subject: "eve", role: "bystander" },
    ],
    composition: FALL,
    takes: SceneTakes.of(FALL),
    camera: { view: "three-quarter" },
    needs: [],
  },
  {
    id: "lineup",
    title: "The site's bodies",
    summary: "Every body the site performs with, standing side by side.",
    setting: "everyday",
    cast: LINEUP.performers.map(
      (performer: SceneBuild.Performer): IScene.ICast => ({
        subject: performer.subject,
        role: performer.body,
      }),
    ),
    composition: LINEUP,
    takes: [{ label: "Standing" }],
    camera: { view: "front" },
    needs: [],
    hidden: true,
  },
];
