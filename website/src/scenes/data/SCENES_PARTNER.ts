import type { IAutoMovieMotionHumanGraspUse } from "@automovie/interface";

import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";

const { act, at, mutual, object, person, scene, seat, to }: typeof SceneBuild =
  SceneBuild;

/** One trooper's horse's place at the head of the squadron, metres. */
interface ITrooper {
  /** Lateral place. */
  x: number;

  /** Depth place, the front rank at 0. */
  z: number;
}

/**
 * Two ranks of three files, knee to knee: 1.8 m between files and 4 m between
 * ranks, an authored staging choice.
 */
const SQUADRON: readonly ITrooper[] = [0, 1].flatMap(
  (rank: number): ITrooper[] =>
    [-1, 0, 1].map(
      (file: number): ITrooper => ({ x: file * 1.8, z: -rank * 4 }),
    ),
);

/** Seconds the riding pupil takes to mount before the horse walks on. */
const LESSON_MOUNT: number = 5;

/**
 * The longest the lesson's ride can last before the horse's halt cuts it,
 * seconds: an upper bound the cut always falls inside.
 */
const LESSON_RIDE: number = 60;

/** Seconds the troopers take to mount before the squadron moves off. */
const CHARGE_MOUNT: number = 5;

/** Seconds each trooper rides: the course's walk, trot, canter and gallop. */
const CHARGE_RIDE: number = 30;

/**
 * The trumpet's charge, a film second inside the gallop leg, when each trooper
 * brings the sabre from the slope to the engage.
 */
const CHARGE_CUE: number = 31;
/**
 * A work point on a bench top, just behind its front edge.
 *
 * @param x Along the bench, metres.
 * @returns The target.
 */
function work(x: number): SceneBuild.PointTarget {
  return {
    kind: "point",
    at: { x, y: SceneBuild.COUNTER_TOP, z: 0.4 },
    frame: "world",
  };
}

/**
 * A one-hand tool lying level on the workshop's bench with its working end
 * toward the far side, where a pick-up takes it by its grip. Each tool stands
 * along +Y from the butt of its handle, so it is turned a quarter turn about
 * +X, its butt at the bench top.
 *
 * @param subject The tool's id.
 * @param producer The named tool producer.
 * @param x The butt's floor point, metres.
 * @param z The butt's floor point, metres.
 * @returns The tool.
 */
function tool(
  subject: string,
  producer: string,
  x: number,
  z: number,
): ReturnType<typeof object> {
  return {
    ...object(subject, producer, undefined, x, z, 0, SceneBuild.COUNTER_TOP),
    rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
  };
}

/**
 * How a one-hand tool is taken up for its work, as the package's tool cases
 * take it: its `face` the working point, a hammer's line square to the forearm,
 * a saw's and a screwdriver's along it.
 *
 * @param kind The tool's kind.
 * @returns The use.
 */
function use(kind: string): IAutoMovieMotionHumanGraspUse.IUse {
  return {
    tip: "face",
    line: kind === "hammer" ? "square" : "forearm",
  };
}

/**
 * Taking up a tool lying on the bench by its grip for its work.
 *
 * @param subject The tool's id.
 * @param kind The tool's kind.
 * @returns The pick-up.
 */
function taken(subject: string, kind: string): ReturnType<typeof act> {
  return act("pickUp", { prop: subject, handle: "grip", use: use(kind) });
}

/**
 * Where the first carpenter's hammer lies on the bench and is put back, floor
 * metres.
 */
const HAMMER_A: { x: number; z: number } = { x: -1.13, z: 0.42 };

/**
 * Where the first carpenter's saw lies on the bench and is put back, floor
 * metres.
 */
const SAW_A: { x: number; z: number } = { x: -1.03, z: 0.42 };

/**
 * Where the second carpenter's hammer lies on the bench and is put back, floor
 * metres.
 */
const HAMMER_B: { x: number; z: number } = { x: -0.23, z: 0.42 };

/**
 * A waltz beat, seconds: 29 bars a minute, the middle of the WDSF's 28–30, in
 * 3/4 time, so 87 beats a minute.
 */
const WALTZ_BEAT: number = 60 / 87;

/** A waltz bar, seconds: three beats. */
const WALTZ_BAR: number = 3 * WALTZ_BEAT;

/** The couple's shared pivot, world metres: midway between the partners. */
const WALTZ_PIVOT: { x: number; y: number; z: number } = {
  x: 0,
  y: 0,
  z: 0.225,
};

/**
 * Seconds the couple holds the closed hold before the first step: off the
 * beat grid, so the first box's beat one falls after its start.
 */
const WALTZ_HOLD: number = 0.5;

/**
 * The band's beats, the cue track every box locks its footfalls to: one instant
 * a beat from the first beat on, long enough for the whole dance.
 */
const WALTZ_BEATS: { name: string; seconds: number }[] = Array.from(
  { length: 48 },
  (_: unknown, k: number) => ({ name: "beat", seconds: (k + 1) * WALTZ_BEAT }),
);

/**
 * Left box turns of the waltz on the band's beat about the couple's pivot, two
 * bars a box: the lead steps forward on the left foot, the follower back on the
 * right. Boxes danced back to back are one action, since a locked step that
 * starts exactly on a beat finds that beat behind its start.
 *
 * @param side The foot that steps first.
 * @param reverse Whether the dancer steps back on beat one.
 * @param boxes How many boxes, each six beats.
 * @param turn The turn to the left over the boxes, degrees.
 * @returns The boxes.
 */
function waltzBox(
  side: "left" | "right",
  reverse: boolean,
  boxes: number,
  turn: number,
): ReturnType<typeof act> {
  return act("dance", {
    kind: "boxStep",
    count: 6 * boxes,
    side,
    lock: { of: "waltz" },
    waltz: { turn, pivot: WALTZ_PIVOT, ...(reverse ? { reverse } : {}) },
  });
}

/** The partner, riding and work scenes composed from the lexicon of #3392. */
export const SCENES_PARTNER: readonly IScene[] = [
  scene(
    {
      id: "shoulder-greeting",
      title: "Meeting a friend",
      summary:
        "Two friends wave across a square, shake hands, hug for three seconds and part with a hand on each other's shoulder.",
      setting: "partner",
      roles: { a: "friend", b: "friend" },
      needs: [],
    },
    "shoulder-greeting",
    [
      // Seen from public distance, 6 m off (Hall), the approach ends at the
      // 0.9 m of a handshake inside the personal zone.
      person("a", "m1", 0, -6, 0, [
        act(
          "look",
          {
            target: {
              kind: "point",
              frame: "world",
              at: { x: 0, y: 1.7, z: 0.45 },
            },
            recruit: "trunk",
            cue: "seen",
            duration: 0.8,
          },
          { anchor: "greet-seen" },
        ),
        act("gesture", { kind: "wave", count: 3 }, { anchor: "greet-wave" }),
        act("walk", { to: to(0, -0.45), face: 0 }),
        act("handshake", { partner: "b" }, { anchor: "greet-shake" }),
        // In from the handshake's reach to the hug's, chest to chest.
        act("approach", { target: at("b", "sternum"), at: 0.3 }),
      ]),
      person("b", "m1", 0, 0.45, 180, [
        act("look", { target: at("a", "face"), cue: "seen", duration: 0.6 }),
        act(
          "gesture",
          { kind: "wave", hand: "left", count: 3 },
          { sync: { of: "greet-wave", event: "strokeStart", offset: 0.25 } },
        ),
        act("handshake", { partner: "a" }, { sync: { of: "greet-shake" } }),
      ]),
    ],
    [],
    // A greeting hug lasts about three seconds (Nagy 2011, 188 Olympic hugs).
    [
      mutual("hug", { one: "a", other: "b" }, { hold: 3 }),
      mutual("shoulderClasp", { one: "a", other: "b" }, { hold: 1 }),
    ],
  ),
  scene(
    {
      id: "partner-dance",
      title: "A social waltz",
      summary:
        "A couple in closed hold dances two left box turns, she turns under his raised arm, and they dance one more box before she curtsies and he bows.",
      setting: "partner",
      roles: { lea: "lead", fol: "follower" },
      needs: [],
      featured: 9,
    },
    "dance",
    [
      person("lea", "m1", 0, 0, 0, [
        act("closedHold", { hold: WALTZ_HOLD }),
        waltzBox("left", false, 2, 90),
        act(
          "gesture",
          { kind: "raiseHand", hand: "left", hold: 2 * WALTZ_BAR },
          { anchor: "dance-arch" },
        ),
        waltzBox("left", false, 1, 90),
        act("gesture", { kind: "bow", depth: 15 }),
      ]),
      person("fol", "f1", 0, WALTZ_PIVOT.z * 2, 180, [
        act("closedHold", { hold: WALTZ_HOLD }),
        waltzBox("right", true, 2, 90),
        act(
          "underarmTurn",
          {},
          { sync: { of: "dance-arch", event: "strokeStart" } },
        ),
        waltzBox("right", true, 1, 90),
        act("curtsy", { side: "right" }),
      ]),
    ],
    [],
    [],
    [],
    { waltz: WALTZ_BEATS },
  ),
  scene(
    {
      id: "goodnight",
      title: "Goodnight",
      summary:
        "A parent walks up the path to his grown child at her door, kisses her forehead and they hug goodnight.",
      setting: "partner",
      roles: { par: "parent", kid: "grown child" },
      needs: [],
    },
    "goodnight",
    [
      person("par", "m1", 0, -3.4, 0, [
        // Up the path to her at the door, within the hug's reach.
        act("walk", { to: to(0, 0.45), face: 0 }, { anchor: "goodnight-walk" }),
        act("foreheadKiss", { partner: "kid" }),
      ]),
      person("kid", "f2", 0, 0.9, 180, [
        act("look", { target: at("par", "face"), cue: "seen", duration: 1 }),
        act(
          "gesture",
          { kind: "wave" },
          // After her one-second look at him coming up the path.
          { sync: { of: "goodnight-walk", event: "start", offset: 1.2 } },
        ),
        act("stand", { hold: 2.5, sway: 0 }),
      ]),
    ],
    [object("door", "createDoor", "hinged", 0, 1.25)],
    // A goodnight hug of about three seconds (Nagy 2011).
    [mutual("hug", { one: "par", other: "kid" }, { hold: 3 })],
  ),
  scene(
    {
      id: "faint-in-the-heat",
      title: "Feeling faint",
      summary:
        "A guest feels faint in the heat and lies down; a helper kneels beside her until she comes round and then helps her up.",
      setting: "partner",
      roles: { hlp: "helper", gst: "guest" },
      needs: [],
    },
    "faint-in-the-heat",
    [
      person("hlp", "m2", 0, -4.5, 0, [
        act(
          "look",
          {
            target: {
              kind: "point",
              frame: "world",
              at: { x: 0, y: 1.3, z: 0.35 },
            },
            recruit: "trunk",
            cue: "seen",
          },
          { anchor: "faint-seen" },
        ),
        act("hurry", { to: to(0.45, -0.1), face: 0 }),
        // First aid checks breathing by looking along the chest for up to
        // ten seconds (NHS), shortened to the beat the picture needs.
        act("kneel", { kind: "both", hold: 0, rise: false }),
        act("look", { target: at("gst", "sternum"), duration: 3 }),
        act("look", { target: at("gst", "face"), duration: 2 }),
      ]),
      person("gst", "f1", 0, 0.35, 180, [
        act("fanSelf"),
        act("gesture", { kind: "touchFace", region: "forehead" }),
        // A person who feels faint is laid on the back (British Red Cross).
        act("lieDown", { kind: "supine", hold: 5 }),
        act("look", { target: at("hlp", "face"), duration: 2 }),
      ]),
    ],
    [],
    [mutual("helpUp", { helper: "hlp", helped: "gst" }, { hand: "right" })],
  ),
  scene(
    {
      id: "judo-randori",
      title: "Judo randori",
      summary:
        "Two judoka make the standing bow face to face, take their grips, and one throws the other with a shoulder throw.",
      setting: "partner",
      roles: { tor: "tori", uke: "uke" },
      needs: [],

      // The alternate cast cannot maintain the sleeve contact at these marks.
      bodySwap: false,
    },
    "judo",
    [
      // The standing bow (ritsurei) at about 30°, on the exact marks the
      // staged grip needs: a walk in from the contest marks ends whole steps
      // off them, beyond the sleeve's reach.
      person("tor", "m2", 0, -0.27, 8, [
        act("gesture", { kind: "bow", depth: 30 }, { anchor: "judo-rei" }),
        act("stand", { hold: 0.6, sway: 0 }),
      ]),
      person("uke", "m1", 0.09, 0.27, 188, [
        act(
          "gesture",
          { kind: "bow", depth: 30 },
          { sync: { of: "judo-rei" } },
        ),
        act("stand", { hold: 0.6, sway: 0 }),
      ]),
    ],
    // The tiles' tops are flush with the exchange's ground support plane.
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
          {
            length: 1.87,
            width: 0.6096,
          },
        ),
        fixed: true,
      })),
    ),
    [
      mutual(
        "grappling",
        { initiator: "tor", receiver: "uke" },
        { kind: "seoiNage", outcome: "complete", side: "right" },
      ),
    ],
  ),
  scene(
    {
      id: "wrestling-reset",
      title: "Wrestling reset",
      summary:
        "One wrestler walks up to the other at the centre, they shake hands and drop into their stance; one shoots a single leg and is stopped.",
      setting: "partner",
      roles: { red: "initiator", blue: "defender" },
      needs: [],

      // The alternate cast cannot reach the staged grip at these marks.
      bodySwap: false,
    },
    "exercise-grapple-singleLeg",
    [
      person("red", "m1", 0, -2, 0, [
        act("walk", { to: to(0, -0.21), face: 0 }),
        act("handshake", { partner: "blue" }, { anchor: "wr-shake" }),
        act("crouch", { hold: 0.6 }),
        act("stand", { hold: 0.3, sway: 0 }),
      ]),
      // On the exact mark the staged single leg needs.
      person("blue", "m2", -0.46, 0.82, 165, [
        act("handshake", { partner: "red" }, { sync: { of: "wr-shake" } }),
        act("crouch", { hold: 0.6 }),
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
    ],
  ),
  scene(
    {
      id: "rescue",
      title: "Rescue",
      summary:
        "A hurt woman waves for help; a rescuer hurries over, kneels and carries her off.",
      setting: "partner",
      roles: { res: "rescuer", hur: "the hurt" },
      needs: [],
    },
    "rescue",
    [
      person("res", "m2", 0, -3.5, 0, [
        act(
          "look",
          {
            target: {
              kind: "point",
              frame: "world",
              at: { x: 0, y: 1.2, z: 1.6 },
            },
            recruit: "trunk",
            cue: "seen",
          },
          { anchor: "rescue-seen" },
        ),
        act("hurry", { to: to(0, 1) }),
        act("kneelBriefly"),
        act(
          "walk",
          { to: to(0, -4.3) },
          {
            anchor: "carry",
            over: [
              act("bearing", { of: "hur", carry: "overShoulder", hold: 5.8 }),
            ],
          },
        ),
      ]),
      person("hur", "f1", 0, 1.6, 180, [
        act("wince"),
        act("touch", {
          target: { kind: "self", region: "hipRight" },
          kind: "hold",
          hold: 1,
        }),
        // Three waves leave the hurt time to let go of her hip before the
        // fastest rescuer the takes cast reaches her: `borne` starts on the
        // rescuer's clock, and a hold cannot be cut into it.
        act("gesture", { kind: "wave", count: 3 }),
        act("wince"),
        act("touch", {
          target: { kind: "self", region: "hipRight" },
          kind: "hold",
          hold: 0.3,
        }),
        act(
          "borne",
          { partner: "res", carry: "overShoulder", hold: 5.8, lift: 1 },
          { sync: { of: "carry" } },
        ),
      ]),
    ],
  ),
  scene(
    {
      id: "riding-lesson",
      title: "Walk, trot and canter",
      summary:
        "A rider mounts from the near side, rides the horse on at the walk, the trot and the canter down the arena, comes back to the walk and halt, and dismounts.",
      setting: "ride",
      roles: { rid: "rider" },
      needs: [],
      view: "side",
    },
    "riding-lesson",
    [
      // At the horse's near (left) side, where a horse is mounted from.
      person("rid", "f1", 0, -0.6, 90, [
        act("sit", { seat: seat("horse") }),
        act(
          "ride",
          {
            on: "horse",
            duration: LESSON_RIDE,
            seat: "saddle",
            feet: { left: "leftStirrup", right: "rightStirrup" },
            hands: { left: "leftRein", right: "rightRein" },
          },
          {
            until: { type: "anchor-event", of: "horse:course", event: "stop" },
          },
        ),
        act("rise"),
      ]),
    ],
    [
      {
        ...object("horse", "createHorse", undefined, 0, 0, 90),
        course: {
          at: LESSON_MOUNT,
          // Each leg ends at its gait's speed: walk, trot, canter, trot, walk,
          // halt. The horse takes the gait its speed calls for.
          legs: [
            { kind: "straight", length: 10 },
            { kind: "straight", length: 22 },
            { kind: "straight", length: 28 },
            { kind: "straight", length: 10 },
            { kind: "straight", length: 8 },
            { kind: "straight", length: 3 },
          ],
          cruise: 5,
          speeds: [1.6, 3.4, 5, 3.4, 1.6, 0],
          acceleration: 1.2,
          deceleration: 1.2,
        },
      },
    ],
  ),
  scene(
    {
      id: "cavalry-charge",
      title: "Cavalry squadron, walk to charge",
      summary:
        "A squadron of two ranks advances knee to knee from the walk through the trot and canter to the gallop, each horse taking its gait on the course's marks.",
      setting: "ride",
      roles: Object.fromEntries(
        SQUADRON.map((_: ITrooper, k: number): [string, string] => [
          `r${k}`,
          `trooper ${k + 1}`,
        ]),
      ),
      needs: [3913],
      view: "side",
    },
    "ride",
    SQUADRON.map((trooper: ITrooper, k: number) =>
      person(
        `r${k}`,
        k % 2 === 0 ? "m1" : "f1",
        // On the near side, the horse's left, where a horse is mounted from.
        trooper.x + 0.6,
        trooper.z - 0.2,
        0,
        [
          act("pickUp", { prop: `s${k}`, handle: "grip", hand: "right" }),
          act("sit", { seat: seat(`h${k}`) }),
          act("ride", {
            on: `h${k}`,
            duration: 1,
            hands: { left: "leftRein" },
          }),
          // The sabre law carries the seat itself, at the slope until the charge.
          act("sabre", {
            on: `h${k}`,
            prop: `s${k}`,
            carry: "slope",
            cue: "charge",
            gaits: `h${k}:gaits`,
            transition: 0.4,
            duration: CHARGE_RIDE,
          }),
        ],
      ),
    ),
    [
      ...SQUADRON.map((trooper: ITrooper, k: number) =>
        // Within a clear reach ahead of the standing trooper's right hand.
        object(
          `s${k}`,
          "createSword",
          "sabre",
          trooper.x + 0.35,
          trooper.z + 0.1,
          0,
          0.9,
        ),
      ),
      ...SQUADRON.map((trooper: ITrooper, k: number) => ({
        ...object(`h${k}`, "createHorse", undefined, trooper.x, trooper.z, 0),
        course: {
          at: CHARGE_MOUNT,
          legs: [
            { kind: "straight" as const, length: 12, gait: "walk" },
            { kind: "straight" as const, length: 16, gait: "trot" },
            { kind: "straight" as const, length: 30, gait: "canter" },
            { kind: "straight" as const, length: 40, gait: "gallop" },
          ],
          cruise: 8,
          speeds: [1.6, 3.4, 5.5, 8],
          acceleration: 1.2,
          deceleration: 1.2,
          startFromStanding: true as const,
        },
      })),
    ],
    [],
    [],
    { charge: [{ name: "charge", seconds: CHARGE_CUE }] },
  ),
  scene(
    {
      id: "into-a-car",
      title: "Into a car",
      summary:
        "A driver and a passenger open the front doors, duck in to sit and nod.",
      setting: "ride",
      roles: { drv: "driver", pas: "passenger" },
      needs: [],
    },
    "into-a-car",
    [
      person("drv", "m1", 1.6, -3.4, 0, [
        act("checkWatch"),
        act("walk", { to: to(1.15, -0.2), face: 270 }),
        act("openDoor", {
          door: "car",
          handle: "driverDoorHandle",
          duration: 0.9,
        }),
        act("walk", { to: to(0.75, -0.2), face: 90 }),
        act("getIn", {
          seat: seat("car", "driverSeat"),
          through: { $aperture: "car", id: "driverAperture" },
        }),
        act("gesture", { kind: "nod" }),
      ]),
      person("pas", "f1", -1.6, -3.4, 0, [
        act("checkPhone", { hold: 2 }),
        act("walk", { to: to(-1.15, -0.2), face: 90 }),
        act("openDoor", {
          door: "car",
          handle: "passengerDoorHandle",
          duration: 0.9,
        }),
        act("walk", { to: to(-0.75, -0.2), face: 270 }),
        act("getIn", {
          seat: seat("car", "passengerSeat"),
          through: { $aperture: "car", id: "passengerAperture" },
        }),
        act("gesture", { kind: "nod" }),
      ]),
    ],
    [object("car", "createCar", "sedan", 0, 0)],
  ),
  scene(
    {
      id: "workshop",
      title: "Workshop",
      summary:
        "Two carpenters hammer and saw at a bench while two porters carry and haul loads.",
      setting: "work",
      roles: { w1: "carpenter", w2: "carpenter", w3: "porter", w4: "porter" },
      needs: [],
    },
    "workshop",
    [
      // A step back from the bench's front edge: at 0.12 m the hips stood at
      // it, and a hand opening on a tool it lays back there swept a finger
      // into them.
      person("w1", "m2", -0.95, 0, 0, [
        taken("hammerA", "hammer"),
        act("hammer", { prop: "hammerA", on: work(-1.05) }),
        act("putDown", {
          prop: "hammerA",
          to: { ...HAMMER_A, y: SceneBuild.COUNTER_TOP },
        }),
        taken("sawA", "saw"),
        act("saw", { prop: "sawA", on: work(-1.05), count: 5 }),
        act("putDown", {
          prop: "sawA",
          to: { ...SAW_A, y: SceneBuild.COUNTER_TOP },
        }),
        taken("hammerA", "hammer"),
        act("hammer", { prop: "hammerA", on: work(-1.05) }),
        act("putDown", {
          prop: "hammerA",
          to: { ...HAMMER_A, y: SceneBuild.COUNTER_TOP },
        }),
      ]),
      person("w2", "f1", -0.05, 0.12, 0, [
        taken("hammerB", "hammer"),
        act("useTool", { tool: "hammer", prop: "hammerB", on: work(-0.15) }),
        act("putDown", {
          prop: "hammerB",
          to: { ...HAMMER_B, y: SceneBuild.COUNTER_TOP },
        }),
        act("wipe", { on: work(-0.05), count: 4 }),
        act("gesture", { kind: "touchFace", region: "forehead" }),
        taken("hammerB", "hammer"),
        act("useTool", { tool: "hammer", prop: "hammerB", on: work(-0.15) }),
      ]),
      person("w3", "m2", 1.5, -1, 0, [
        act("carryBox", { to: to(1.5, 2) }),
        act("pushCart", { to: to(1.5, -1) }),
        act("haul", { to: to(1.5, 1.2) }),
        act("gesture", { kind: "nod" }),
      ]),
      person("w4", "f2", -2.5, 1, 0, [
        act("carry", { to: to(-2.5, 1.8), kind: "twoHands" }),
        act("carryOnHip", { to: to(-2.5, 2.5) }),
        act("walk", { to: to(-2.5, 1.3) }),
        act("haul", { to: to(-2.5, 2.2) }),
        act("gesture", { kind: "touchFace", region: "forehead" }),
      ]),
    ],
    [
      object("bench", "createTable", "counter", -0.5, 0.65, 180),
      tool("hammerA", "createHammer", HAMMER_A.x, HAMMER_A.z),
      tool("sawA", "createHandSaw", SAW_A.x, SAW_A.z),
      tool("hammerB", "createHammer", HAMMER_B.x, HAMMER_B.z),
    ],
  ),
  scene(
    {
      id: "driving-a-screw",
      title: "Driving a screw",
      summary:
        "A carpenter takes a screwdriver up from the bench in line with the forearm and drives a screw into the bench top.",
      setting: "work",
      roles: { w5: "carpenter" },
      needs: [],
    },
    "driving-a-screw",
    [
      person("w5", "f1", 0, 0, 0, [
        taken("driver", "screwdriver"),
        act("screw", {
          prop: "driver",
          on: { kind: "prop", subject: "bench", point: "top" },
        }),
      ]),
    ],
    [
      object("bench", "createTable", "workbench", -0.1, 0.52, 180, 0, {
        height: 0.9,
      }),
      { ...tool("driver", "createScrewdriver", -0.18, 0.4), y: 0.9 },
    ],
  ),
];
