import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";

const { act, at, object, person, scene, seat, to }: typeof SceneBuild =
  SceneBuild;

/**
 * A work point the hands go to, world metres.
 *
 * @param x To the left of a person facing +Z.
 * @param y Height.
 * @param z Forward.
 * @returns The target.
 */
function point(x: number, y: number, z: number): SceneBuild.PointTarget {
  return {
    kind: "point",
    at: { x, y, z },
    frame: "world",
  };
}

/** Inside the stove counter's saucepan, where the cook's spoon stirs. */
const PAN: SceneBuild.PropTarget = {
  kind: "prop",
  subject: "pan",
  point: "inside",
};

/** A dining table's top above the floor, metres: the middle of its band. */
const DINING_TOP: number = 0.736;

/** The work scenes of the lexicon's labour rows: a kitchen and a yard, and table service. */
export const SCENES_LABOUR: readonly IScene[] = [
  scene(
    {
      id: "wine-service",
      title: "Wine service",
      summary:
        "A waiter takes a bottle of red by its body and pours a glass for a seated guest from her right, the bottle held over the rim without touching it; he sets the bottle down and she thanks him with a nod.",
      setting: "work",
      roles: { wai: "waiter", gue: "guest" },
      needs: [],
    },
    "wine-service",
    // Table service as restaurant trainers teach it: pour from the guest's
    // right, the bottle held low on its body, never by the neck, and kept off
    // the glass's rim while the glass stays on the table (WebstaurantStore;
    // Culinary Agents; The Globe and Mail). A 150 ml glass, inside the 125 to
    // 175 ml of house standards (Toast: about four glasses a bottle). The
    // finishing twist of the bottle waits on S3-G46.
    [
      person("gue", "f1", 0, -0.85, 0, [
        act("sit", { seat: seat("chair"), hold: 6 }),
        act("gestureNod", { count: 1 }),
      ]),
      person("wai", "m2", -0.6, -0.72, 0, [
        act("stand", { hold: 1 }),
        act("pickUp", { prop: "bottle", handle: "body", hand: "right" }),
        act("pour", {
          source: "bottle",
          target: "glass",
          hand: "right",
          tilt: 60,
          gap: 0.06,
          timing: { approach: 1, tip: 0.6, flow: 1.6, right: 0.5, retreat: 1 },
          sourceMl: 750,
          targetMl: 0,
          capacityMl: 350,
          transferMl: 150,
        }),
        act("putDown", {
          prop: "bottle",
          to: { x: -0.48, y: DINING_TOP, z: -0.38 },
        }),
        act("step", { direction: "back", steps: 1 }),
      ]),
    ],
    [
      object("table", "createTable", "dining", 0, 0),
      object("chair", "createSeat", "dining", 0, -0.6, 0),
      // The glass stays on the table through the pour: a fixed recipient.
      {
        ...object(
          "glass",
          "createDrinkware",
          "wineGlass",
          -0.25,
          -0.28,
          0,
          DINING_TOP,
        ),
        fixed: true,
      },
      object(
        "bottle",
        "createDrinkware",
        "wineBottle",
        -0.48,
        -0.38,
        0,
        DINING_TOP,
      ),
    ],
  ),
  scene(
    {
      id: "kitchen-and-yard",
      title: "Kitchen and yard",
      summary:
        "At an inn a cook stirs, a server wipes the bar, and a stable hand throws to a porter.",
      setting: "work",
      roles: { kat: "cook", lev: "server", mak: "porter", nel: "stable hand" },
      needs: [],
    },
    "kitchen-and-yard",
    [
      person("kat", "f1", -2, 0, 0, [
        act("pickUp", {
          prop: "spoon",
          handle: "grip",
          use: { tip: "face", line: "square" },
        }),
        act("stir", { prop: "spoon", on: PAN }),
        act("look", { target: at("lev", "face"), cue: "seen" }),
        act("gesture", { kind: "nod" }),
        act("stir", { prop: "spoon", on: PAN, count: 6 }),
        act("look", { target: at("mak", "face"), cue: "seen" }),
        act("stir", { prop: "spoon", on: PAN, count: 6 }),
      ]),
      person("lev", "m2", 0, 0.12, 0, [
        act("scrub", { on: point(0, SceneBuild.COUNTER_TOP, 0.45) }),
        act("gesture", { kind: "touchFace" }),
        act("wipe", {
          on: point(-0.1, SceneBuild.COUNTER_TOP, 0.42),
          count: 3,
        }),
        act("gesture", { kind: "squareShoulders" }),
        act("wipe", {
          on: point(-0.2, SceneBuild.COUNTER_TOP, 0.4),
          count: 1,
        }),
      ]),
      person("mak", "m2", 2, -1, 0, [
        act("carryBag", { to: to(2, 1) }),
        act("haul", { to: to(2, 2.5) }),
        act("gesture", { kind: "touchFace" }),
        act("gesture", { kind: "raiseHand" }, { anchor: "ky-ready" }),
        act("thumbsUp"),
        act("carryBag", { to: to(2, 4) }),
        act("gesture", { kind: "nod" }),
      ]),
      person("nel", "f2", 2, 6, 180, [
        act("checkWatch"),
        act("gesture", { kind: "rubHands" }),
        act("gesture", { kind: "raiseHand" }),
        act("stand", { hold: 1.5 }),
        act(
          "hurl",
          { target: at("mak", "sternum") },
          {
            sync: {
              of: "ky-ready",
              event: "strokeEnd",
              align: "release",
              offset: 0.2,
            },
          },
        ),
        act("gesture", { kind: "wave" }),
        act("gesture", { kind: "nod" }),
      ]),
    ],
    [
      object("stove", "createTable", "counter", -2, 0.6, 180),
      object(
        "pan",
        "createCookingPot",
        "saucepan",
        -1.95,
        0.5,
        0,
        SceneBuild.COUNTER_TOP,
      ),
      // The spoon lies level on the counter by the pan, its bowl toward the
      // far side: `createSpoon` stands the spoon along +Y from the butt of its
      // handle, so it is turned a quarter turn about +X.
      {
        ...object(
          "spoon",
          "createSpoon",
          undefined,
          -2.2,
          0.34,
          0,
          SceneBuild.COUNTER_TOP,
        ),
        rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
      },
      object("bar", "createTable", "counter", 0, 0.65, 180),
    ],
  ),
];
