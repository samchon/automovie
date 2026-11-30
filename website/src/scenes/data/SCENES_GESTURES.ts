import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";

const { act, at, mutual, object, person, scene, seat, to }: typeof SceneBuild =
  SceneBuild;

/**
 * Where the friends' heads stand in the loud room, world metres. Their looks
 * target these fixed points rather than each other's live faces, because
 * Bob's and Cat's answers are timed from Amy's signs: a look that read a
 * partner's live pose would make each chain wait on the other.
 */
const HEAD: Readonly<Record<"amy" | "bob", SceneBuild.PointTarget>> = {
  amy: { kind: "point", at: { x: -2.5, y: 1.55, z: 0 }, frame: "world" },
  bob: { kind: "point", at: { x: 2.5, y: 1.7, z: 0.5 }, frame: "world" },
};

/**
 * The wait before an answering sign: a stand long enough for the sign's sync
 * to cut it. A synced action starts at its instant and cuts what its performer
 * is still doing, so the wait is a living stance.
 *
 * @returns The wait.
 */
function wait(): SceneBuild.Action {
  return act("stand", { hold: 12 });
}

/**
 * The instant an answering sign starts: the end of the sign it answers.
 *
 * @param of The anchor of the sign it answers.
 * @param offset Seconds after that sign's end.
 * @returns The sync.
 */
function after(
  of: string,
  offset: number = 0.2,
): { of: string; event: string; offset: number } {
  return { of, event: "end", offset };
}

/** The everyday scenes of the lexicon's emblems, habits and resting poses, and of its social mutual actions: hands that talk, care for the face, a photograph, sitting low without a seat, games of the hands and toasts. */
export const SCENES_GESTURES: readonly IScene[] = [
  scene(
    {
      id: "talking-hands",
      title: "Talking hands",
      summary:
        "Three friends across a loud room talk only in hand signs: one asks for seats, one doesn't know and holds up five minutes, one points at the speakers and hushes, and they wave her over.",
      setting: "everyday",
      roles: { amy: "friend", bob: "friend", cat: "friend" },
      needs: [],
    },
    "talking-hands",
    // Emblems carry a direct verbal meaning and stand in for speech when the
    // voice cannot carry (Ekman and Friesen 1969), so each sign here answers
    // the one before it, timed from that sign's end. A sync names an anchor
    // of a performer composed earlier, so Amy leads on pauses long enough for
    // the answers, Cat answers her, and Bob, composed last, answers both.
    [
      person("amy", "f1", -2.5, 0, 84, [
        act("look", { target: HEAD.bob, cue: "seen", duration: 0.8 }),
        act("gesture", { kind: "raiseHand" }, { anchor: "th-hello" }),
        // Bob's thumbs up.
        act("stand", { hold: 1.8 }),
        act("palmsTogether"),
        act("crossedFingers", {}, { anchor: "th-ask" }),
        // Bob doesn't know; Cat covers his ears and points at the speakers;
        // Bob holds up five minutes.
        act("stand", { hold: 8.5 }),
        act("okSign", {}, { anchor: "th-ok" }),
        // Cat hushes her; Bob waves her over.
        act("stand", { hold: 4.6 }),
        act("blownKissSend"),
        act("walk", { to: to(1.4, 0.4) }),
      ]),
      person("cat", "m2", 0, 4, 180, [
        act("stand", { hold: 0.6 }),
        act("look", { target: HEAD.amy, cue: "seen", duration: 0.8 }),
        // Cat comes in once Bob has answered Amy's question.
        wait(),
        act("coverEars", {}, { sync: after("th-ask", 1.9) }),
        // The speakers hang high on the wall ahead of him, toward Bob.
        act(
          "pointAt",
          {
            target: {
              kind: "point",
              at: { x: 1.8, y: 2.2, z: 1.4 },
              frame: "world",
              normal: { x: -0.66, y: 0, z: 0.75 },
            },
            // Facing -Z, his right hand is on the +X side.
            hand: "right",
          },
          { anchor: "th-loud" },
        ),
        // After Amy's okay, a hush toward her before Bob waves her over.
        wait(),
        act("hush", {}, { anchor: "th-hush", sync: after("th-ok") }),
      ]),
      // Bob looks up a moment after Amy.
      person("bob", "m1", 2.5, 0.5, 264, [
        act("stand", { hold: 0.4 }),
        act("look", { target: HEAD.amy, cue: "seen", duration: 0.8 }),
        wait(),
        act("thumbsUp", {}, { sync: after("th-hello") }),
        wait(),
        act("dontKnow", {}, { sync: after("th-ask") }),
        wait(),
        act("countFour", {}, { sync: after("th-loud") }),
        act("countFive"),
        wait(),
        act("comeHere", {}, { sync: after("th-hush") }),
        act("victorySign"),
      ]),
    ],
  ),
  scene(
    {
      id: "powder-room",
      title: "Powder room",
      summary:
        "Two guests freshen up side by side at a counter: she takes up a lipstick and draws it across her lips, then rubs in cream; he blows his nose into a tissue and rubs his eyes, and they exchange a look.",
      setting: "everyday",
      roles: { dot: "guest", eli: "guest" },
      needs: [],
    },
    "powder-room",
    // The lipstick and the tissue are held props whose own `face` meets the
    // lips and the nose, so nothing is mimed.
    [
      person("dot", "f2", -0.5, 0, 0, [
        act("pickUp", { prop: "lipstick", handle: "grip" }),
        act("applyLipstick", { prop: "lipstick", point: "face" }),
        act("putDown", {
          prop: "lipstick",
          to: { x: -0.68, y: SceneBuild.COUNTER_TOP, z: 0.3 },
        }),
        act("gesture", { kind: "touchFace" }),
        act("look", { target: at("eli", "face"), cue: "seen" }),
        act("gesture", { kind: "shakeHead" }),
        act("applyCream"),
        act("checkWatch"),
      ]),
      person("eli", "m1", 0.5, 0, 0, [
        act("pickUp", { prop: "tissue", handle: "grip" }),
        act("blowNose", { prop: "tissue", point: "face" }),
        act("putDown", {
          prop: "tissue",
          to: { x: 0.32, y: SceneBuild.COUNTER_TOP, z: 0.3 },
        }),
        act("rubEyes"),
        act("scratchNape", { hand: "left" }),
        act("look", { target: at("dot", "face"), cue: "seen" }),
        act("gesture", { kind: "shrug" }),
        act("fanSelf"),
      ]),
    ],
    [
      object("counter", "createTable", "counter", 0, 0.53, 180),
      object(
        "lipstick",
        "createLipstick",
        undefined,
        -0.68,
        0.3,
        0,
        SceneBuild.COUNTER_TOP,
      ),
      object(
        "tissue",
        "createTissue",
        undefined,
        0.32,
        0.3,
        0,
        SceneBuild.COUNTER_TOP,
      ),
    ],
  ),
  scene(
    {
      id: "snapshot",
      title: "Snapshot",
      summary:
        "A tourist photographs a friend twice as she poses, then waves her over and lowers the camera to show her the shot.",
      setting: "everyday",
      roles: { fay: "photographer", gil: "subject" },
      needs: [],
    },
    "snapshot",
    [
      person("fay", "m2", 0, 0.12, 0, [
        act("pickUp", {
          prop: "camera",
          handle: "grip",
          use: { tip: "screen", line: "across", at: { region: "noseBridge" } },
        }),
        act("photograph", { prop: "camera" }, { anchor: "sn-shot1" }),
        // Keep the camera steady as Fay silently asks for a different pose.
        act(
          "stand",
          { hold: 2.05, sway: 0 },
          { anchor: "sn-no", over: [act("gesture", { kind: "shakeHead" })] },
        ),
        act("photograph", { prop: "camera" }, { anchor: "sn-shot2" }),
        act("comeHere", { hand: "left" }, { anchor: "sn-come" }),
        act("look", { target: at("gil", "face"), duration: 1 }),
        // The camera lowered to chest height, its screen turned to show her
        // the shot.
        act("workHeld", {
          type: "place",
          prop: "camera",
          at: { out: 0.1, up: 1.15, forward: 0.35 },
          duration: 1,
        }),
      ]),
      person("gil", "f1", 0, 2.5, 180, [
        act("stand", { hold: 3 }),
        act(
          "crossedFingers",
          {},
          { sync: { of: "sn-shot1", event: "stroke", align: "strokeEnd" } },
        ),
        act("stand", { hold: 3 }),
        act(
          "gesture",
          { kind: "shrug" },
          { sync: { of: "sn-no", event: "start", offset: 0.3 } },
        ),
        act("stand", { hold: 3 }),
        act(
          "victorySign",
          {},
          { sync: { of: "sn-shot2", event: "stroke", align: "strokeEnd" } },
        ),
        act("thumbsUp"),
        act("stand", { hold: 3 }),
        act(
          "walk",
          { to: to(0.2, 1.8) },
          { sync: { of: "sn-come", event: "strokeStart" } },
        ),
        act("look", { target: at("fay", "face"), duration: 0.6 }),
      ]),
    ],
    [
      object("counter", "createTable", "counter", 0, 0.65, 180),
      object("camera", "createCamera", undefined, -0.18, 0.42, 0, 0.914),
    ],
  ),
  scene(
    {
      id: "park-rest",
      title: "Resting in the park",
      summary:
        "Three walkers stop on the grass to kneel, sit and squat; she stays and the two men walk on.",
      setting: "everyday",
      roles: { hal: "walker", ida: "walker", jon: "walker" },
      needs: [],
    },
    "park-rest",
    [
      person("hal", "m1", -1.2, -2, 0, [
        act("walk", { to: to(-1.2, 0) }),
        act("kneel", { kind: "one", hold: 2, rise: true }),
        act("neckRoll", { count: 1 }),
        act("look", { target: at("ida", "face"), cue: "seen" }),
        act("gesture", { kind: "nod" }),
        act("walk", { to: to(-1.2, 2) }),
      ]),
      person("ida", "f1", 0, 2.6, 180, [
        act("walk", { to: to(0, 0.6) }),
        act("fanSelf"),
        act("look", { target: at("hal", "face"), cue: "seen" }),
        act("gesture", { kind: "nod" }),
        act("sitSideways"),
      ]),
      person("jon", "m2", 2.8, -1.7, 330, [
        act("walk", { to: to(1.8, 0) }),
        act("crouch", { depth: "full", heels: "up", hold: 2 }),
        act("gesture", { kind: "touchFace" }),
        act("checkWatch"),
        act("walk", { to: to(1.8, 2) }),
      ]),
    ],
  ),
  scene(
    {
      id: "schoolyard-games",
      title: "Schoolyard games",
      summary:
        "Two pairs at break, one game after the other: first one pair plays rock, paper, scissors on a shared count, then the other clasps hands for a thumb war.",
      setting: "everyday",
      roles: { kas: "player", lin: "player", mia: "player", ned: "player" },
      needs: [],
    },
    "schoolyard-games",
    [
      person("kas", "f1", -1, 0, 0, [act("stand", { hold: 0.5 })]),
      person("lin", "m1", -1, 0.8, 180, [act("stand", { hold: 0.5 })]),
      person("mia", "f2", 1, 0, 0, [act("stand", { hold: 0.5 })]),
      person("ned", "m2", 1, 0.95, 180, [act("stand", { hold: 0.5 })]),
    ],
    [],
    [
      mutual("rockPaperScissors", { one: "kas", other: "lin" }),
      mutual("thumbWrestle", { one: "mia", other: "ned" }),
    ],
  ),
  scene(
    {
      id: "toasts",
      title: "Toasts",
      summary:
        "Four friends standing in a circle raise their fists as glasses: two clink first, then all four meet at one point.",
      setting: "everyday",
      roles: { ora: "host", pia: "guest", raf: "friend", sia: "friend" },
      needs: [],
    },
    "toasts",
    [
      person("ora", "f1", 0, -0.45, 0, [act("stand", { hold: 0.5 })]),
      person("pia", "m1", 0, 0.45, 180, [act("stand", { hold: 0.5 })]),
      person("raf", "m2", -0.45, 0, 90, [act("stand", { hold: 0.5 })]),
      person("sia", "f2", 0.45, 0, 270, [act("stand", { hold: 0.5 })]),
    ],
    [],
    [
      mutual("toast", { host: "ora", guest: "pia" }),
      mutual(
        "toastOfFour",
        { host: "ora", guest: "pia", third: "raf", fourth: "sia" },
        { at: { x: 0, y: 1.25, z: 0 } },
      ),
    ],
  ),
  scene(
    {
      id: "wine-toast",
      title: "Wine toast",
      summary:
        "Four friends take up wine glasses from a table; two clink first, then all four bring their glasses together over it.",
      setting: "everyday",
      roles: { val: "host", wes: "guest", xio: "friend", yeo: "friend" },
      needs: [],
      refusedUntil: 3528,
    },
    "wine-toast",
    [
      person("val", "f1", -0.35, -0.75, 0, [
        act("pickUp", { prop: "g1", handle: "stem" }),
      ]),
      person("wes", "m1", 0.35, -0.75, 0, [
        act("pickUp", { prop: "g2", handle: "stem" }),
      ]),
      person("xio", "m2", -0.35, 0.75, 180, [
        act("pickUp", { prop: "g3", handle: "stem" }),
      ]),
      person("yeo", "f2", 0.35, 0.75, 180, [
        act("pickUp", { prop: "g4", handle: "stem" }),
      ]),
    ],
    [
      object("table", "createTable", "dining", 0, 0),
      object("g1", "createDrinkware", "wineGlass", -0.45, -0.3, 0, 0.736),
      object("g2", "createDrinkware", "wineGlass", 0.25, -0.3, 0, 0.736),
      object("g3", "createDrinkware", "wineGlass", -0.25, 0.3, 180, 0.736),
      object("g4", "createDrinkware", "wineGlass", 0.45, 0.3, 180, 0.736),
    ],
    [
      mutual(
        "toast",
        { host: "val", guest: "wes" },
        { glasses: { host: "g1", guest: "g2" } },
      ),
      mutual(
        "toastOfFour",
        { host: "val", guest: "wes", third: "xio", fourth: "yeo" },
        {
          glasses: { host: "g1", guest: "g2", third: "g3", fourth: "g4" },
          at: { x: 0, y: 1.15, z: 0 },
        },
      ),
    ],
  ),
  scene(
    {
      id: "arm-wrestle",
      title: "Arm wrestle",
      summary:
        "A challenger and a champion size each other up and sit; a referee steps to the table, checks both men and raises her hand for the start, and the champion wins the arm wrestle.",
      setting: "everyday",
      roles: { tad: "challenger", uri: "champion", ref: "referee" },
      needs: [],
    },
    "arm-wrestle",
    // The referee owns the start: she checks both pullers, then calls
    // "Ready, Go" (CAWF rules; CPAF wrist-wrestling rules). The match is a
    // mutual that begins when every performer's own actions end, so her
    // raised hand coming down is the go. Her hands on the grip wait on
    // S3-G42.
    [
      person("ref", "f1", 1.8, -1.2, 300, [
        act("stand", { hold: 1.5 }),
        // At the table's end, clear of a dining table's length.
        act("walk", { to: to(1.2, 0), face: 270 }),
        act("look", { target: at("tad", "face"), cue: "seen", duration: 0.8 }),
        act("look", { target: at("uri", "face"), cue: "seen", duration: 0.8 }),
        act("gesture", { kind: "raiseHand" }),
      ]),
      person("tad", "m1", 0, -0.45, 0, [
        act("gesture", { kind: "rubHands" }),
        act("shakeFist"),
        act("gesture", { kind: "squareShoulders" }),
        act("sit", { seat: seat("chairT"), hold: 1 }),
      ]),
      person("uri", "m2", 0, 0.45, 180, [
        act("armsCrossed", { hold: 1.5 }),
        act("gesture", { kind: "chinLift" }),
        act("gesture", { kind: "beckon" }),
        act("sit", { seat: seat("chairU"), hold: 1 }),
      ]),
    ],
    [
      object("table", "createTable", "dining", 0, 0),
      object("chairT", "createSeat", "dining", 0, -0.6, 0),
      object("chairU", "createSeat", "dining", 0, 0.6, 180),
    ],
    [
      mutual(
        "armWrestle",
        { one: "tad", other: "uri" },
        { table: { x: 0, y: 0.736, z: 0 }, winner: "other", pin: 30 },
      ),
    ],
  ),
];
