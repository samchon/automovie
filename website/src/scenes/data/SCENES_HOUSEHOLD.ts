import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";

const { act, object, person, scene, to }: typeof SceneBuild = SceneBuild;

/** Height of the fixed kitchen and laundry worktops, metres. */
const TOP: number = SceneBuild.COUNTER_TOP;

/** A high chair's seat above the floor, metres (`createHighChair`). */
const CHAIR_SEAT: number = 0.54;

/** A held infant's gentle rocking: 3 cm either way, 50 times a minute. */
const ROCK: { amplitude: number; frequency: number } = {
  amplitude: 0.03,
  frequency: 50 / 60,
};

/** Refer to a placed object's own contact site. */
function site(subject: string, point: string): SceneBuild.PropTarget {
  return { kind: "prop", subject, point };
}

/** A fixture keeps its authored frame while hands use its contacts. */
function fixture(
  subject: string,
  producer: string,
  kind: string,
  x: number,
  z: number,
  yaw: number = 0,
  y: number = 0,
): IPlaygroundComposition.IObject {
  return { ...object(subject, producer, kind, x, z, yaw, y), fixed: true };
}

/** Move the same hinge's riding handle by a relative swing in degrees. */
function washerDoor(
  hand: AutoMovieHumanSide,
  swing: number,
): SceneBuild.Action {
  return act("operate", {
    hand,
    kind: { kind: "hinge", at: site("washer", "doorHandle"), swing },
  });
}

/**
 * The played household sequences, with real object handoffs.
 *
 * Charades supplies the everyday task taxonomy and ParaHome shows connected
 * stages and operated household fixtures. The floor pass is a straight
 * two-handed push, one documented mopping pattern.
 *
 * https://arxiv.org/abs/1604.01753 https://jlogkim.github.io/parahome/
 * https://pubmed.ncbi.nlm.nih.gov/2753016/
 * https://pubmed.ncbi.nlm.nih.gov/11733124/
 */
export const SCENES_HOUSEHOLD: readonly IScene[] = [
  scene(
    {
      id: "kitchen-prep-and-clear",
      title: "Kitchen prep and cleanup",
      summary:
        "A cook stirs a saucepan, sets the spoon in a cleanup tray, and clears the counter.",
      setting: "work",
      roles: { cook: "cook" },
      needs: [],
    },
    "kitchen-prep-and-clear",
    [
      person("cook", "f1", 0, 0, 0, [
        act("pickUp", {
          prop: "spoon",
          handle: "grip",
          use: { tip: "face", line: "square" },
        }),
        act("useTool", {
          tool: "stir",
          prop: "spoon",
          on: site("pan", "inside"),
          count: 2,
        }),
        act("putDown", {
          prop: "spoon",
          to: { x: -0.31, y: TOP + 0.017, z: 0.345 },
          yaw: 0,
        }),
        act("wipe", {
          hand: "left",
          on: {
            kind: "point",
            at: { x: 0.28, y: TOP, z: 0.35 },
            frame: "world",
          },
          count: 1,
        }),
        act("stand", { hold: 0.3 }),
      ]),
    ],
    [
      fixture("counter", "createTable", "counter", 0, 0.6, 180),
      fixture("pan", "createVessel", "saucepan", 0.02, 0.39, 0, TOP),
      fixture("tray", "createTray", "tray", -0.31, 0.42, 0, TOP),
      {
        ...object("spoon", "createTool", "spoon", -0.18, 0.27, 0, TOP + 0.005, {
          length: 0.15,
          gripDiameter: 0.01,
        }),
        rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
      },
    ],
  ),
  scene(
    {
      id: "load-the-washer",
      title: "Load the washer",
      summary:
        "A folded cloth goes from a basket through the open washer door and stays in the drum after the door closes.",
      setting: "everyday",
      roles: { resident: "resident" },
      needs: [],
    },
    "load-the-washer",
    [
      person("resident", "f1", 0, 0, 0, [
        washerDoor("left", 94),
        act("pickUp", {
          prop: "cloth",
          handle: "grip",
          hand: "right",
          lift: 0.29,
        }),
        // Far enough back that the cloth's crossing to the port clears every
        // stock body's chest; a shorter arm stoops to the drum floor.
        act("walk", { to: to(0.02, -0.08), facing: { yaw: 0 }, pace: "slow" }),
        act("stand", { hold: 0.2 }),
        act("putDownAperture", {
          prop: "cloth",
          onto: {
            prop: "washer",
            aperture: "loadOpening",
            point: "drumSeat",
            insertion: ["drumEntry"],
          },
        }),
        act("walk", { to: to(0.12, -0.13), facing: { yaw: 0 }, pace: "slow" }),
        act("stand", { hold: 0.2 }),
        washerDoor("right", -94),
        act("stand", { hold: 0.3 }),
      ]),
    ],
    [
      fixture("stand", "createTable", "counter", -0.04, 0.56, 180),
      fixture("washer", "createAppliance", "washingMachine", 0, 0.77, 180, TOP),
      {
        ...fixture("basket", "createTray", "basket", -0.54, 0.38, 90, TOP),
        seed: 1,
      },
      object("cloth", "createCleaning", "cloth", -0.535, 0.28, 90, TOP + 0.012),
    ],
  ),
  scene(
    {
      id: "feeding-the-baby",
      title: "Feeding the baby",
      summary:
        "A parent takes a bottle from the counter, lifts the baby from the high chair and feeds it in the cradle hold, rocking gently, then burps it at her shoulder with steady pats and rocks it before settling it back in the chair.",
      setting: "everyday",
      roles: { par: "parent" },
      needs: [],
    },
    "feeding-the-baby",
    // Bottle-feeding as the American Academy of Pediatrics advises it: the
    // bottle held at the baby's mouth, never propped, then a burp at the
    // shoulder with gentle repeated pats (HealthyChildren.org; KidsHealth).
    // The rocking runs 50 times a minute, the faster of the rates a rocking
    // study found more calming, 3 cm either way.
    [
      person("par", "f1", 0, 0.55, 180, [
        act("pickUp", { prop: "bottle", handle: "grip", hand: "left" }),
        act("pickUp", { prop: "baby", handle: "seat", hand: "right" }),
        act("feedInfant", {
          prop: "baby",
          bottle: "bottle",
          hold: 6,
          rock: ROCK,
        }),
        act("putDown", {
          prop: "bottle",
          hand: "left",
          to: { x: -0.4, y: TOP, z: 0.55 },
        }),
        act("burpInfant", { prop: "baby", hold: 5, pats: 1.5 }),
        act("cradleInfant", { prop: "baby", hold: 4, rock: ROCK }),
        act("putDown", { prop: "baby", to: { x: 0, y: CHAIR_SEAT, z: 0.02 } }),
      ]),
    ],
    [
      object("chair", "createHighChair", undefined, 0, 0, 0),
      object("baby", "createInfant", undefined, 0, 0.02, 0, CHAIR_SEAT),
      // The counter at her left, its front toward her.
      fixture("counter", "createTable", "counter", -0.66, 0.55, 90),
      object("bottle", "createFeedingBottle", undefined, -0.4, 0.55, 0, TOP),
    ],
  ),
  scene(
    {
      id: "mop-the-floor",
      title: "Mop the floor",
      summary:
        "A resident takes the mop by its shaft, pushes it ahead across the floor in one long pass, and parks it at the end.",
      setting: "everyday",
      roles: { resident: "resident" },
      needs: [],
    },
    "mop-the-floor",
    // The push method: the mop driven ahead in straight passes, the lighter of
    // the two methods cleaners were measured with (less perceived exertion
    // and local muscle load than the figure-of-eight; Hagner and Hagberg
    // 1989, Ergonomics 32:401). The figure-of-eight stroke stepping backward
    // waits on a two-handed floor-tool law (S3-G6).
    [
      person("resident", "f1", 0, 0, 0, [
        act("pushPull", {
          prop: "mop",
          way: "push",
          left: "upperGrip",
          right: "lowerGrip",
          load: "light",
          to: to(0, 1.2),
        }),
        act("stand", { hold: 0.35 }),
      ]),
    ],
    [object("mop", "createLongTool", "mop", 0, 0.41)],
  ),
];
