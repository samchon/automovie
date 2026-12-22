import { AutoMovieArchetypeDrinkware } from "@automovie/archetypes";
import type { AutoMovieCompiler } from "@automovie/compiler";
import { PLAYGROUND_BODIES } from "@automovie/gallery/compute";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieHumanInput,
  IAutoMovieModel,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanExchange,
  AutoMovieMotionHumanHandling,
  AutoMovieMotionHumanMeeting,
  AutoMovieMotionHumanObject,
} from "@automovie/motions";
import assert from "node:assert/strict";

/** Share the same authored bottle between the performance and both deliveries. */
export function prepareExportHandover(
  compiler: AutoMovieCompiler,
): { model: IAutoMovieModel; film: IAutoMoviePerformanceReader } {
  const location: IAutoMovieCompilerLocation = {
    file: "prepareExportHandover.ts", line: 25, column: 3,
  };
  const person = PLAYGROUND_BODIES.m1!;
  const body: IAutoMovieHumanInput = {
    type: "human", id: "m1", location,
    parameters: person.parameters, massKg: person.mass,
  };
  const bottle = AutoMovieArchetypeDrinkware.create({
    id: "bottle", location, kind: "waterBottle",
    height: 0.197, diameter: 0.065, neckDiameter: 0.028, neckHeight: 0.0591,
    mass: 0.0225, wall: 0.0004, fill: 0,
  });
  const scene = compiler.model.product(bottle, { type: "scene" });
  if (!scene.success) assert.fail(JSON.stringify(scene.errors));
  const offer: AutoMovieMotionHumanExchange.IHandover = {
    giver: "a", receiver: "b", giverAction: "handOver", receiverAction: "receive",
    giverHand: "right", receiverHand: "right", prop: "bottle", handle: "body",
    outcome: "transfer", approach: 0.45, release: 0.45,
    meeting: AutoMovieMotionHumanMeeting.share({
      kind: "handover", prop: "bottle", width: 0.065, dwell: 0.5,
      roles: [
        { name: "giver", subject: "a", side: "right" },
        { name: "receiver", subject: "b", side: "right" },
      ],
    }),
  };
  const stand = { id: "wait", location, ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }) };
  const tracks = AutoMovieMotionHumanChain.together([
    {
      chain: AutoMovieMotionHumanChain.subject("b").play(stand),
      playing: { id: "receive", location, ...AutoMovieMotionHumanExchange.receive(offer) },
    },
    {
      chain: AutoMovieMotionHumanChain.subject("a").play(stand).play({
        id: "pickUp", location,
        ...AutoMovieMotionHumanHandling.pickUp({
          prop: "bottle", handle: "body", hand: "right", lift: 0.1, gripClosed: 0.15,
        }),
      }),
      playing: { id: "handOver", location, ...AutoMovieMotionHumanExchange.handOver(offer) },
    },
  ]);
  const prepared = compiler.motion.author.prepare({
    type: "performance", id: "handOver", location,
    performers: tracks.map(({ subject: id, actions }): IAutoMovieMotionPerformance.IPerformer => ({
      id, actions, location, seed: "handOver",
      source: {
        type: "spawn", subject: body,
        frame: id === "a"
          ? { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }
          : { position: { x: 0, y: 0, z: 0.85 }, rotation: { x: 0, y: 1, z: 0, w: 0 } },
      },
      profile: { proficiency: { type: "level", level: "trained" } },
    })),
    props: [AutoMovieMotionHumanObject.prop({
      id: "bottle", location, subject: bottle,
      frame: {
        position: { x: -0.22, y: 0.9, z: 0.3 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    })],
  });
  if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
  const film = prepared.value;
  const holds = film.custody.filter(({ prop }) => prop === "bottle");
  assert.deepEqual(
    holds.map(({ carrier, site }) => [carrier, site]),
    [["a", "gripRight"], ["b", "gripRight"]],
  );
  assert.ok(holds[0]!.interval.start < holds[1]!.interval.start);
  assert.ok(holds[1]!.interval.end >= film.interval.end);
  return { model: scene.value, film };
}
