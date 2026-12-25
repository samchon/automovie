import type { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieRigidTransform, IAutoMovieStagingMeeting } from "@automovie/interface";

import type { sdkStand } from "../../../fixtures/e2e-template-sdk/internal/sdkStand.ts";
import type { IMotionStage } from "../stages/IMotionStage.ts";
import type { loadCast } from "./loadCast.ts";

/** Something that comes to a block which stands still, by the name of the case. */
const CASES = {
  /** The open right hand of a standing person goes forward into a pad in front of the shoulder. */
  strike: (compiler, { motions, person, sdkFrames, sdkStage, sdkStand }) => {
    const { beside, moment, on } = sdkFrames;
    const pad = { bodies: ["pad"] };
    return {
      subject: person.id,
      counterpart: "pad",
      declarations: [person],
      staging: sdkStage(compiler, {
        id: "strike",
        people: [{ human: person, at: { x: 0, z: 0 } }],
        blocks: [{ id: "pad", half: { x: 0.3, y: 0.3, z: 0.1 }, top: standing(-0.15, 1.6, 0.6) }],
        end: moment("strikes/end"),
        statements: [
          sdkStand(person.id, null),
          motions.AutoMovieMotionStrike.strike({
            id: "strikes",
            from: moment("start"),
            end: on(person.id, "rightPalm"),
            // Behind the front of the pad, so the hand goes into it.
            target: beside(on("pad", "top"), { y: -0.3, z: -0.05 }),
            speed: null,
            windup: { type: "place", turn: { z: -0.3 } },
            between: { a: { bodies: [person.id] }, b: pad },
            law: { type: "pass" },
            preparation: 0.6,
            delivery: 0.3,
            finish: 0.2,
            bearings: [],
            balanced: [],
            root: null,
            named: [],
            free: [],
          }),
        ],
      }),
    };
  },
  /** A ball flies evenly through a wall. */
  ball: (compiler, { archetypes, sdkCruise, sdkFrames, sdkStage }) => {
    const model = archetypes.AutoMovieArchetypeBall.create({ id: "ball", diameter: 0.22, mass: 0.43 });
    const seconds = 0.5;
    return {
      subject: "ball",
      counterpart: "wall",
      declarations: [model],
      staging: sdkCruise(
        sdkStage(compiler, {
          id: "ball",
          things: [{ model, at: { x: 0, y: 1, z: 0 } }],
          blocks: [{ id: "wall", half: { x: 1, y: 1, z: 0.1 }, top: standing(0, 2, 2.1) }],
          end: sdkFrames.moment("start", seconds),
          statements: [passing("ball", "wall")],
        }),
        [{ body: "ball", speed: 8, seconds }],
      ),
    };
  },
  /** The leaf of a door swings through a low block that stands in its way. */
  door: (compiler, { archetypes, motions, sdkFrames, sdkStage }) => {
    const model = archetypes.AutoMovieArchetypeDoor.create({
      id: "door", hinge: "right", hardware: "plate", backset: 0.07,
      nominalWidth: "3ft0in", nominalHeight: "6ft8in", nominalThickness: "1-3/4in",
    }, 1);
    return {
      subject: "door",
      counterpart: "block",
      declarations: [model],
      staging: sdkStage(compiler, {
        id: "door",
        things: [{ model, at: { x: 0, y: 0, z: 0 }, fixed: true }],
        blocks: [{ id: "block", half: { x: 0.1, y: 0.25, z: 0.1 }, top: standing(-0.2, 0.5, 0.4) }],
        end: sdkFrames.moment("swings/end"),
        statements: [
          passing("door", "block"),
          motions.AutoMovieMotionPosture.play({
            id: "swings",
            from: sdkFrames.moment("start"),
            body: "door",
            pace: { type: "eased" },
            keys: [
              { when: 0, values: [{ of: "hinge", value: 0 }] },
              { when: 0.9, values: [{ of: "hinge", value: 80 }] },
            ],
          }),
        ],
      }),
    };
  },
} as const satisfies Readonly<Record<string, (
  compiler: AutoMovieCompiler,
  modules: createTouchStage.IModules,
) => createTouchStage.IStage>>;

/** Every case of {@link createTouchStage}. */
export const TOUCH_CASES: readonly string[] = Object.keys(CASES);

/**
 * Declare one staging in which a subject comes to a block that stands still, and submit what
 * it names to the session.
 *
 * The staging states that both go through each other, so that nothing leads the subject around
 * the block or stops it there. When it touches is the question of the case.
 *
 * @param name One of {@link TOUCH_CASES}.
 * @throws {Error} When there is no such case.
 */
export function createTouchStage(
  compiler: AutoMovieCompiler,
  modules: createTouchStage.IModules,
  name: string,
): createTouchStage.IStage {
  if (!Object.hasOwn(CASES, name)) throw new Error(`No case ${name}. There are ${TOUCH_CASES.join(", ")}.`);
  return CASES[name as keyof typeof CASES](compiler, modules);
}

/** What {@link createTouchStage} takes and gives. */
export declare namespace createTouchStage {
  /** The packages, helpers and bodies of the version under test. */
  export interface IModules extends loadCast.ISource {
    /** Lets a person stand on both feet. */
    readonly sdkStand: typeof sdkStand;
  }

  /** A staging with the ids of the two that come together. */
  export interface IStage extends IMotionStage {
    /** The body that comes. */
    readonly subject: string;

    /** The body that it comes to. */
    readonly counterpart: string;
  }
}

/** What two bodies do to each other when they go through each other. */
function passing(a: string, b: string): IAutoMovieStagingMeeting {
  return {
    type: "meeting",
    id: `${a} passes ${b}`,
    during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
    a: { bodies: [a] },
    b: { bodies: [b] },
    law: { type: "pass" },
  };
}

/** The upper face of a block, whose middle lies at a place in the world. */
function standing(x: number, y: number, z: number): IAutoMovieRigidTransform {
  return { position: { x, y, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}
