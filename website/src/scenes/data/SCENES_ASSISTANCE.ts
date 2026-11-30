import type { IAutoMovieMotionHumanAidWalk } from "@automovie/interface";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";

const { act, at, mutual, object, person, scene, seat, to }: typeof SceneBuild =
  SceneBuild;

/**
 * One floor aid's stage: the aid, the body that fits its mark and where it
 * stands.
 */
interface IAidStage {
  /** The aid. */
  kind: IAutoMovieMotionHumanAidWalk["kind"];

  /** The scene body that walks with it. */
  body: string;

  /** The aid's floor position, metres. */
  x: number;

  /** The aid's floor position, metres. */
  z: number;

  /** The aid producer's height dimension, metres. */
  height: number;
}

/**
 * The three recorded floor-aid props and the body that fits each stage mark.
 * Each walker's right leg is the weak one, so a cane or a single forearm crutch
 * is held in the left hand (Physiopedia: "The cane must be on the opposite side
 * of the affected leg and in tandem with it"); the walker is held in both.
 */
const AIDS: readonly IAidStage[] = [
  { kind: "cane", body: "m1", x: 0.29, z: 0.16, height: 0.9 },
  { kind: "walker", body: "m1", x: 0, z: 0.13, height: 0.9 },
  { kind: "crutch", body: "f1", x: 0.24, z: 0.16, height: 0.9 },
];

/**
 * A route of whole aid cycles: `straight` cycles ahead, then two that turn the
 * walker twelve degrees each, the last ending in a grounded stop. Each cycle
 * advances the aid and both feet once.
 *
 * @param stride Floor metres a cycle advances.
 * @param seconds Film seconds a cycle takes.
 * @param straight Cycles before the turn.
 * @returns The stations.
 */
function route(
  stride: number,
  seconds: number,
  straight: number,
): IAutoMovieMotionHumanAidWalk.IStation[] {
  const ahead: IAutoMovieMotionHumanAidWalk.IStation[] = Array.from(
    { length: straight },
    (_: unknown, k: number) => ({ x: 0, z: (k + 1) * stride, seconds }),
  );
  const z: number = straight * stride;
  return [
    ...ahead,
    { x: 0.2 * stride, z: z + 0.95 * stride, turn: 12, seconds },
    { x: 0.6 * stride, z: z + 1.8 * stride, turn: 24, seconds: seconds * 1.2 },
  ];
}

/**
 * The cane's and the crutch's route: a slow assisted walk of about 0.3 m a
 * cycle, each cycle about a second.
 */
const ROUTE: readonly IAutoMovieMotionHumanAidWalk.IStation[] = route(
  0.3,
  1,
  6,
);

/**
 * The walker's route: a pick-up walker is set down an arm's length ahead and
 * stepped into, a slower, shorter cycle (Am Fam Physician 2003: "a slower,
 * controlled gait pattern").
 */
const WALKER_ROUTE: typeof ROUTE = route(0.2, 1.3, 5);

/**
 * Compressions in one cycle of adult CPR without an advanced airway: 30 to 2
 * breaths (AHA 2020).
 */
const COMPRESSIONS: number = 30;

/**
 * The casualty's standing mark before the collapse, world metres: lying on the
 * back from there facing +X, the chest lies a little to -X of it, beside the
 * rescuer's kneeling place on the casualty's right side.
 */
const CASUALTY: { x: number; z: number } = { x: 0, z: 0.9 };

/**
 * Aid travel and an interrupted room walk followed by a supported seat
 * transfer, and a bystander's CPR.
 */
export const SCENES_ASSISTANCE: readonly IScene[] = [
  ...AIDS.map(({ kind, body, x, z, height }: IAidStage): IScene => {
    const walker: boolean = kind === "walker";
    const aid: IPlaygroundComposition.IObject = {
      ...object(
        "aid",
        kind === "crutch" ? "createCrutch" : "createMobilityAid",
        kind === "crutch" ? undefined : kind,
        x,
        z,
        0,
        0,
        { height },
      ),
      aidWalk: { subject: "walker" },
    };
    return scene(
      {
        id: `walking-with-${kind}`,
        title:
          kind === "crutch"
            ? "Walking with a forearm crutch"
            : `Walking with a ${kind}`,
        summary: walker
          ? "A walker with a weak right leg sets the frame down ahead, steps into it, turns and stops with the frame planted."
          : "A walker with a weak right leg advances the aid in the left hand with the right foot, walks two metres, turns and stops with the aid planted.",
        setting: "everyday",
        roles: { walker: "walker" },
        needs: [],
        view: "three-quarter",
        bodySwap: false,
      },
      `walking-with-${kind}`,
      [
        person("walker", body, 0, 0, 0, [
          act("aidWalk", {
            kind,
            prop: "aid",
            ...(walker ? {} : { hand: "left" as const }),
            stations: walker ? WALKER_ROUTE : ROUTE,
            // The route turns, so its stations turn about the entry point.
            origin: { x: 0, y: 0, z: 0 },
          }),
        ]),
      ],
      [aid],
    );
  }),
  scene(
    {
      id: "supported-chair-to-bed",
      title: "From the chair to the bed",
      summary:
        "One person steadies another as they rise from a chair, move beside the bed, and sit down before their hands separate.",
      setting: "everyday",
      roles: { helper: "helper", recipient: "recipient" },
      needs: [],
      view: "three-quarter",
      bodySwap: false,
    },
    "chair-to-bed",
    [
      person("helper", "m1", -0.14, -0.36, 160, [act("stand", { hold: 0.25 })]),
      person("recipient", "f1", -0.2, -0.72, -90, [
        act("sit", { seat: seat("chair"), hold: 0.25 }),
      ]),
    ],
    [
      object("chair", "createSeat", "dining", 0.22, -0.72, -90),
      object("bed", "createBed", "single", 0.45, 0.5, 0, 0, { height: 0.49 }),
    ],
    [
      mutual(
        "assistedTransfer",
        { helper: "helper", helped: "recipient" },
        {
          from: { prop: "chair", point: "seat" },
          to: { prop: "bed", point: "rightSide", along: -0.66 },
          clasp: { x: -0.2, y: 0.88, z: -0.43 },
          seconds: 0.55,
        },
      ),
    ],
  ),
  scene(
    {
      id: "cpr",
      title: "Bystander CPR",
      summary:
        "A man collapses; a bystander checks him, sends another to call for help, checks his breathing and gives thirty chest compressions with straight arms on the lower half of the breastbone.",
      setting: "everyday",
      roles: { cas: "casualty", res: "rescuer", by: "bystander" },
      needs: [],
      view: "side",
      bodySwap: false,
    },
    "cpr",
    [
      person("cas", "m2", CASUALTY.x, CASUALTY.z, 90, [
        act("lieDown", { kind: "supine", hold: 40 }, { anchor: "cpr-down" }),
      ]),
      person("res", "f1", -0.4, -3, 0, [
        act(
          "look",
          { target: at("cas", "face"), recruit: "trunk", cue: "seen" },
          { sync: { of: "cpr-down", event: "start", latency: "reaction" } },
        ),
        act("hurry", { to: to(-0.4, 0.15), face: 0 }),
        // Both knees down where she stops at the chest's side: a named knee
        // point this close to the front foot folds the knee ahead of it.
        act("kneel", { kind: "both", hold: 0, rise: false }),
        // Responsiveness: tap both shoulders firmly.
        act("touch", {
          target: at("cas", "shoulderLeft"),
          other: at("cas", "shoulderRight"),
          kind: "tap",
          effector: "palm",
          count: 2,
        }),
        act(
          "gesture",
          { kind: "point", target: at("by", "face"), hold: 1 },
          {
            anchor: "cpr-call",
          },
        ),
        // Breathing: look along the chest for up to ten seconds (AHA 2020).
        act("look", { target: at("cas", "sternum"), duration: 4 }),
        // Both palms on the lower half of the sternum, arms straight.
        act("touch", {
          target: at("cas", "sternum"),
          other: at("cas", "sternum"),
          kind: "press",
          effector: "palm",
          arms: "straight",
          count: COMPRESSIONS,
          hold: 0,
        }),
      ]),
      person("by", "m1", 2.4, -1.2, 270, [
        act(
          "look",
          { target: at("res", "face"), cue: "seen", duration: 1 },
          {
            sync: { of: "cpr-call", event: "strokeStart", latency: "reaction" },
          },
        ),
        act("gesture", { kind: "nod" }),
        act("handToFace", { kind: "phone", hold: 2 }),
        act("hurry", { to: to(5, -2.5) }),
      ]),
    ],
  ),
];
