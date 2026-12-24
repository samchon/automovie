import { AutoMovieArchetypeDrinkware } from "@automovie/archetypes";
import type { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieFrameReference,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionExchange,
  AutoMovieMotionHandling,
} from "@automovie/motions";
import assert from "node:assert/strict";

import { sdkBody } from "../../fixtures/e2e-template-sdk/internal/sdkBody";
import { sdkFrames } from "../../fixtures/e2e-template-sdk/internal/sdkFrames";
import { sdkGrasp } from "../../fixtures/e2e-template-sdk/internal/sdkGrasp";
import { sdkPlay } from "../../fixtures/e2e-template-sdk/internal/sdkPlay";
import { sdkStage } from "../../fixtures/e2e-template-sdk/internal/sdkStage";
import { sdkStand } from "../../fixtures/e2e-template-sdk/internal/sdkStand";
import { gripMiss } from "../../internal/export/gripMiss";
import { createExportProp } from "./createExportProp";

/**
 * A person takes a bottle by its lower part off a table and hands it to another one, who takes the
 * upper part. Both hold it for a while.
 *
 * All places and seconds are chosen.
 */
export function prepareExportHandover(
  compiler: AutoMovieCompiler,
): createExportProp.IExportProp {
  const human = sdkBody("person");
  const bottle = AutoMovieArchetypeDrinkware.create({
    id: "bottle",
    location,
    kind: "waterBottle",
    height: 0.197,
    diameter: 0.065,
    neckDiameter: 0.028,
    neckHeight: 0.0591,
    mass: 0.0225,
    wall: 0.0004,
    fill: 0,
  });
  const grasp = (person: string) => sdkGrasp({
    person,
    side: "right",
    on: bottle.id,
    digits: ["Thumb", "Index", "Middle", "Ring", "Little"],
    open: "cupped",
  });
  const played: sdkPlay.IPlayed = sdkPlay(
    "a bottle is handed over",
    compiler,
    sdkStage(compiler, {
      id: "export-handover",
      location,
      end: moment("hands/end", 0.3),
      people: [
        { id: "a", human, at: { x: 0, z: 0 } },
        { id: "b", human, at: { x: 0, z: 0.84, facing: 180 } },
      ],
      blocks: [
        {
          id: "table",
          half: { x: 0.12, y: 0.02, z: 0.08 },
          top: { position: SPOT, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        },
      ],
      things: [{ model: bottle, at: SPOT }],
      statements: [
        sdkStand("a", location, null),
        sdkStand("b", location, null),
        AutoMovieMotionHandling.pickUp({
          id: "picks",
          location,
          from: moment("start", 0.3),
          support: {
            a: on("table", "top"),
            b: facing(on(bottle.id)),
            clear: 0.05,
          },
          grip: {
            a: beside(on("a", "rightPalm"), { y: ROUND }),
            b: around(bottle.id, LOW, FROM_THE_RIGHT),
            hold: near(10),
          },
          arrives: 0.45,
          loads: 0.15,
          closes: grasp("a"),
          holds: moment("hands/leaves"),
          carry: null,
          stays: null,
          stance: UNSTATED,
        }),
        AutoMovieMotionExchange.handOver({
          id: "hands",
          location,
          from: moment("picks/lifts"),
          grip: null,
          receives: UNSTATED,
          dwell: 0.4,
          bearings: [],
          balanced: [],
          offers: {
            end: on(bottle.id),
            target: beside(on("floor", "top"), { x: -0.03, y: 0.98, z: 0.42 }),
            arrives: 0.7,
            hold: near(10),
            stance: UNSTATED,
          },
          answer: {
            type: "takes",
            grip: {
              a: beside(on("b", "rightPalm"), { y: ROUND }),
              b: around(bottle.id, HIGH, FROM_THE_LEFT),
              hold: near(10),
            },
            closes: grasp("b"),
            opens: { bends: grasp("a").opens, arrives: 0.25 },
            holds: null,
          },
          returns: [
            {
              end: on("a", "rightPalm"),
              target: stood(on("a", "rightPalm"), moment("start")),
              arrives: 0.6,
              stance: UNSTATED,
            },
          ],
        }),
      ],
    }),
  );
  assert.ok(played.second("picks/contact") < played.second("hands/offered"));
  for (
    const [person, height, from, to] of
    [["a", LOW, "picks/contact", "hands/offered"], ["b", HIGH, "hands/offered", "hands/end"]] as const
  )
    for (
      const second of
      [played.second(from), played.second(to), played.motion.interval.end].slice(0, person === "a" ? 2 : 3)
    ) {
      const miss: number = gripMiss(
        played,
        {
          person,
          side: "right",
          before: ROUND,
          thing: bottle.id,
          part: null,
          at: { x: 0, y: height, z: 0 },
        },
        second,
      );
      assert.ok(
        miss <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        `The hand of ${person} is ${miss} m beside the bottle at ${second} s.`,
      );
    }
  return createExportProp(compiler, bottle, played, { body: "body" });
}

const { on, beside, facing, moment, near, stood, UNSTATED } = sdkFrames;
const location: IAutoMovieCompilerLocation = {
  file: "prepareExportHandover.ts",
  line: 25,
  column: 3,
};

/** Where the bottle stands at first, metres. */
const SPOT: IAutoMovieVector3 = { x: -0.12, y: 0.9, z: 0.3 };

/** Metres up the bottle to each hand, and from a palm to the middle line of it. */
const LOW: number = 0.05;
const HIGH: number = 0.14;
const ROUND: number = 0.035;

/** A palm that lies on the bottle from its `-X` with the fingers along `+Z`, and one from `+X` with them along `-Z`. */
const FROM_THE_RIGHT: IAutoMovieQuaternion = {
  x: 0,
  y: 0,
  z: -Math.SQRT1_2,
  w: Math.SQRT1_2,
};
const FROM_THE_LEFT: IAutoMovieQuaternion = {
  x: Math.SQRT1_2,
  y: -Math.SQRT1_2,
  z: 0,
  w: 0,
};

/** A place on the middle line of a thing in the axes that a palm shall have there. */
function around(
  thing: string,
  y: number,
  rotation: IAutoMovieQuaternion,
): IAutoMovieFrameReference {
  return {
    type: "offset",
    from: on(thing),
    by: { position: { x: 0, y, z: 0 }, rotation },
  };
}
