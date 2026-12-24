import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerLocation,
  IAutoMovieDirections,
  IAutoMovieFrameReference,
  IAutoMovieHumanInput,
  IAutoMovieModelDeclaration,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import {
  AutoMovieMotionPassage,
  type IAutoMovieMotionPlacing,
} from "@automovie/motions";

import { sdkBody } from "../../../fixtures/e2e-template-sdk/internal/sdkBody";
import { sdkFrames } from "../../../fixtures/e2e-template-sdk/internal/sdkFrames";
import { sdkStage } from "../../../fixtures/e2e-template-sdk/internal/sdkStage";
import type { IMotionStage } from "./IMotionStage";

/**
 * A person takes a level rope with both hands, hooks both feet over it and crosses 1.19 m of it
 * head first: the act `crosses`.
 *
 * Both hands and both feet go on in turn. While one of them is off the rope, the other three hold.
 * All places and seconds are chosen for a grown man under a rope that he reaches with bent arms.
 */
export function ropeTraverse(compiler: AutoMovieCompiler): IMotionStage {
  const human: IAutoMovieHumanInput = sdkBody("climber");
  const measured = compiler.model.product(human, { type: "measure" });
  if (!measured.success) throw new Error(JSON.stringify(measured.errors));
  const { shoulderHeight, upperArm, footLength } = measured.value;
  const line = { x: 0, y: shoulderHeight + upperArm, z: footLength };
  const rope: IAutoMovieModelDeclaration = {
    type: "model",
    id: "rope",
    name: "Level rope",
    location: LOCATION,
    draw: { family: "rope", units: {} },
    parts: [
      {
        id: "span",
        shape: {
          type: "strut",
          radius: RADIUS,
          from: { part: null, offset: { x: -1.9 } },
          to: { part: null, offset: { x: 1.9 } },
        },
      },
    ],
    sites: [
      {
        id: "line",
        kind: "bar",
        at: { part: "span", axes: "model" },
        length: 3.8,
      },
    ],
    physics: null,
  };

  const sole = (side: AutoMovieHumanSide): IContact =>
    ({
      a: on("floor", "top"),
      b: on(human.id, `${side}Sole`),
      hold: kept(moment("start")),
      from: "begin",
      to: "leaves",
      sets: null,
    });
  const grips = (
    limb: ILimb,
    moves: number,
  ): Pick<IContact, "a" | "b" | "hold" | "begin" | "end"> => ({
    // The palm comes to the rope from below, and the foot lies on it.
    a: along(limb.start + moves, limb.type === "hand" ? OVER : LEVEL),
    b: limb.type === "hand" ? beside(on(human.id, limb.frame), { y: RADIUS }) : on(human.id, limb.frame),
    hold: LINE, begin: { over: 0, clear: 0.06 }, end: { over: 0, clear: 0.06 },
  });
  const along = (
    x: number,
    rotation: IAutoMovieQuaternion,
  ): IAutoMovieFrameReference =>
    ({
      type: "offset",
      from: on("rope", "line"),
      by: { position: { x, y: 0, z: 0 }, rotation },
    });
  const hung = (x: number, below: number): readonly IAutoMovieMotionPlacing[] => [
    {
      frame: on(human.id),
      in: on("rope", "line"),
      place: { x, y: -below, z: 0 },
      spread: { distance: 0.06, angle: 20 },
    },
    {
      frame: on(human.id, "neck"),
      in: on("rope", "line"),
      place: { x: x + 0.5, z: 0 },
      spread: { distance: 0.08, angle: 30 },
    },
  ];

  // Move `n` ends with the moment `move<n>`, at which its hand or foot is one stride farther.
  const moves: readonly IMove[] = STRIDES.flatMap(
    (stride, cycle): readonly IMove[] => {
      const gone: number = STRIDES.slice(0, cycle).reduce(
        (sum, one) => sum + one,
        0,
      );
      return LIMBS.map((limb, index) => ({
        name: `move${cycle * LIMBS.length + index}`,
        limb,
        to: gone + stride,
        body: gone + (stride * (index + 1)) / LIMBS.length,
      }));
    },
  );
  const before = (move: IMove): string => {
    const index: number = moves.indexOf(move);
    return index === 0 ? "steady" : moves[index - 1]!.name;
  };
  return {
    declarations: [human, rope],
    staging: sdkStage(compiler, {
      id: "rope-traverse", location: LOCATION, end: moment("crosses/holds"),
      people: [{ human, at: { x: 0, z: 0 } }], things: [{ model: rope, at: line, fixed: true }],
      statements: [AutoMovieMotionPassage.course({
        id: "crosses", location: LOCATION, from: moment("start"),
        balanced: [{ bodies: [human.id], from: "begin", to: "grips" }],
        contacts: [
          sole("left"), sole("right"),
          ...LIMBS.flatMap((limb): readonly IContact[] => {
            const own: readonly IMove[] = moves.filter((move) => move.limb === limb);
            return [
              { ...grips(limb, 0), from: limb.type === "hand" ? "grips" : "hooks", to: before(own[0]!), sets: limb.type === "hand" ? "stands" : "leaves" },
              ...own.map((move, index): IContact => ({ ...grips(limb, move.to), from: move.name, to: own[index + 1] === undefined ? null : before(own[index + 1]!), sets: before(move) })),
            ];
          }),
        ],
        beats: [
          beat("stands", 0.35), beat("grips", 0.7), beat("leaves", 0.2),
          // The knees come up under the rope while the body turns along it.
          beat("hooks", 1.1, hung(HIPS, 0.55)), beat("steady", 0.3, hung(HIPS, 0.5)),
          ...moves.map(({ name, body }) => beat(name, 0.4, hung(HIPS + body, 0.5))),
          beat("holds", 0.35, hung(HIPS + moves.at(-1)!.to, 0.5)),
        ],
      })],
    }),
  };
}

type IContact = AutoMovieMotionPassage.ICourse.IContact;

/** A hand or a foot, the frame of it that is on the rope, and where on the rope it begins. */
interface ILimb {
  readonly type: "hand" | "foot";
  readonly frame: string;
  readonly start: number;
}

/** One limb goes on along the rope. */
interface IMove {
  readonly name: string;
  readonly limb: ILimb;

  /** Metres from where the limb began to where it lands. */
  readonly to: number;

  /** How far the body has come at its end. */
  readonly body: number;
}

const { on, beside, kept, moment } = sdkFrames;
const LOCATION: IAutoMovieCompilerLocation = {
  file: "test/src/benchmarks/motion/stages/ropeTraverse.ts",
  line: 1,
  column: 1,
};
const RADIUS: number = 0.015;

/** Metres of each stride. The leading hand comes from 0.24 m to 0.75 m and then on to 1.19 m. */
const STRIDES: readonly number[] = [0.17, 0.17, 0.17, 0.147, 0.147, 0.146];

/** In the order in which they go on. The left hand leads, and the head points along `+X`. */
const LIMBS: readonly ILimb[] = [
  { type: "hand", frame: "leftPalm", start: 0.24 },
  { type: "foot", frame: "rightToes", start: -0.86 },
  { type: "hand", frame: "rightPalm", start: 0 },
  { type: "foot", frame: "leftToes", start: -0.7 },
];

/** Where the hips hang at first along the rope. */
const HIPS: number = -0.38;

const LEVEL: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
/** Half a turn about the rope. */
const OVER: IAutoMovieQuaternion = { x: 1, y: 0, z: 0, w: 0 };

/** It stays at its place on the line and turns there as the body moves. */
const LINE: IAutoMovieDirections = {
  x: { type: "held", value: 0 },
  y: { type: "held", value: 0 },
  z: { type: "held", value: 0 },
  turnX: { type: "open" },
  turnY: { type: "open" },
  turnZ: { type: "open" },
};

function beat(
  name: string,
  arrives: number,
  named: readonly IAutoMovieMotionPlacing[] = [],
): AutoMovieMotionPassage.ICourse.IBeat {
  return {
    name,
    arrives,
    sets: null,
    turns: null,
    root: null,
    named,
    joints: [],
    free: [],
  };
}
