import type * as Compiler from "@automovie/compiler";
import type {
  IAutoMoviePartModel,
  IAutoMoviePartPort,
  IAutoMoviePartScene,
  IAutoMoviePartSpace,
} from "@automovie/interface";
import assert from "node:assert/strict";

import type { IMotionWorkload } from "../IMotionWorkload.ts";
import { digest } from "../internal/digest.ts";
import { measure } from "../internal/measure.ts";
import { withCompiler } from "../internal/withCompiler.ts";

/** Seconds of the played scene, and turns of the ball in them. */
const DURATION = 2;
const TURNS = 10;

/** Metres between the ball and the wall at every second. */
const DISTANCE = 0.3;

/**
 * Metres that the asked gap leaves free. The finest proof may fall short by ten micrometres, so
 * `spent` leaves it a nanometre and uses up its poses, and `wide` is settled at once.
 */
const MARGINS: Readonly<Record<string, number>> = { wide: 0.01, spent: 1e-5 + 1e-9 };

const PATH = ["wing", "ground", "door"] as const;

/**
 * How long a question of the clearance at an opening takes over a short and a long time.
 *
 * A ball goes round an axis square to a wall, so its distance never changes and only the proof of
 * its movement costs. The scene is played before the clock starts.
 */
export const partClearance: IMotionWorkload<typeof Compiler> = {
  name: "part-clearance",
  inputs: [{ seconds: ["0.2", "2"], margin: Object.keys(MARGINS) }],
  load: (read: IMotionWorkload.IRead): typeof Compiler => read<typeof Compiler>("@automovie/compiler"),
  async run(
    source: typeof Compiler,
    { input, report, observe }: IMotionWorkload.ITrial,
  ): Promise<void> {
    withCompiler(source, (compiler: Compiler.AutoMovieCompiler): void => {
      const installed = compiler.parts.replace([DOOR, ROUND]);
      assert.ok(installed.success, JSON.stringify(installed));
      const prepared = measure(() => compiler.parts.scene(SCENE));
      const played = prepared.value;
      assert.ok(played.success, JSON.stringify(played));
      const question = {
        path: PATH, bodies: ["round"], from: 0, to: Number(input.seconds), gap: DISTANCE - MARGINS[input.margin!]!,
      };
      const first = measure(() => played.value.clearance(question));
      const again = measure(() => played.value.clearance(question));
      const answer = first.value;
      assert.deepEqual(again.value, answer);
      assert.ok(answer.value !== null, JSON.stringify(answer));
      assert.equal(answer.value.type, input.margin === "wide" ? "clear" : "undecided");
      played.value.close();
      report({
        outcome: "measured",
        inputHash: digest([DOOR, ROUND, SCENE, question]),
        outputHash: digest(answer),
        answer: answer.value,
        prepare: prepared.timing,
        first: first.timing,
        again: again.timing,
      });
    }, observe);
  },
  required: () => ["outputHash", "answer", "prepare", "first", "again"],
};

/** A leaf that closes the hole of the wall and rests. */
const DOOR: IAutoMoviePartModel = {
  type: "part-model",
  id: "door",
  root: {
    part: {
      type: "leaf",
      element: {
        shape: { type: "box", width: 0.9, height: 2, depth: 0.04 },
        material: "wood",
        weight: { type: "density", kgPerM3: 600 },
      },
      ports: { mount: { frame: { xyz: [0, -1, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" } },
    },
  },
};

/** A ball of 0.1 m whose middle goes round an axis along `+X`, 0.1 m beside it. */
const ROUND: IAutoMoviePartModel = {
  type: "part-model",
  id: "round",
  root: {
    part: {
      type: "assembly",
      base: "post",
      uses: {
        post: { part: { type: "frame", ports: { pivot: axis(0) } } },
        ball: {
          part: {
            type: "leaf",
            element: { shape: { type: "sphere", radius: 0.1 }, weight: { type: "measured", kg: 1 } },
            ports: { pivot: axis(-0.1) },
          },
        },
      },
      joins: {
        turn: {
          type: "hinge", from: { use: "post", name: "pivot" }, to: { use: "ball", name: "pivot" }, range: "endless",
        },
      },
      controls: { turn: { joint: "turn" } },
    },
  },
};

/** Two rooms of 4 m by 4 m with a wall of 0.2 m between them at `x = 4` and a door in its middle. */
const ROOMS: IAutoMoviePartSpace = {
  type: "space",
  id: "rooms",
  layout: {
    type: "environment",
    id: "rooms",
    entries: [
      {
        type: "place",
        id: PATH[0],
        content: {
          type: "building",
          wallThickness: 0.2,
          slabThickness: 0.1,
          finish: { color: "#ffffff" },
          levels: [
            {
              id: PATH[1],
              height: 2.8,
              rooms: [
                { id: "hall", outline: { type: "rectangle", x: 0, z: 0, width: 4, depth: 4 } },
                { id: "bar", outline: { type: "rectangle", x: 4, z: 0, width: 4, depth: 4 } },
              ],
              openings: [
                {
                  id: PATH[2],
                  kind: "door",
                  wall: { from: "hall", to: "bar" },
                  fill: { type: "void", width: 0.9, height: 2 },
                },
              ],
            },
          ],
        },
      },
    ],
  },
  places: [],
  openings: [
    {
      path: PATH,
      use: { part: { type: "reference", target: "part-model", id: "door" } },
      mount: "mount",
      cut: [[-0.45, 0], [0.45, 0], [0.45, 2], [-0.45, 2]],
      controls: [],
    },
  ],
};

/** The ball ends 0.1 m before its middle, and the wall begins at `x = 3.9`. */
const SCENE: IAutoMoviePartScene = {
  space: ROOMS,
  bodies: [
    {
      id: "round",
      rig: { type: "reference", target: "part-model", id: "round" },
      fixed: true,
      start: {
        in: { type: "world" },
        place: { position: { x: 3.8 - DISTANCE, y: 1, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
    },
  ],
  bindings: [],
  attachments: [],
  statements: [
    {
      type: "group",
      id: "go",
      statements: [
        { type: "instant", id: "begin", at: { type: "second", second: 0 } },
        { type: "instant", id: "last", at: { type: "second", second: DURATION } },
        {
          type: "keys",
          id: "turn",
          body: "round",
          pace: { type: "keyed" },
          keys: [
            { at: { type: "instant", id: "begin" }, values: [turned(0)] },
            { at: { type: "instant", id: "last" }, values: [turned(360 * TURNS)] },
          ],
        },
      ],
    },
  ],
  seconds: DURATION,
  body: "round",
  request: { ports: [], controls: ["turn"] },
};

/** The degrees at a key, passed at an even rate. */
function turned(value: number) {
  return { of: "turn", value, rate: 360 * TURNS / DURATION };
}

/** A port whose `+Y` lies along `+X`, so many metres above the middle. */
function axis(y: number): IAutoMoviePartPort {
  const half: number = Math.sqrt(0.5);
  return { frame: { xyz: [0, y, 0], xyzw: [0, 0, -half, half] }, accepts: "both" };
}
