import { AutoMovieArchetypeDrinkware } from "@automovie/archetypes";
import { PlaygroundBodies } from "@automovie/gallery/compute";
import type { IAutoMovieModel } from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanExchange,
  AutoMovieMotionHumanHandling,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import assert from "node:assert/strict";

/** Prepare the gallery's stock handover once for both container deliveries. */
export function prepareExportHandover(): { model: IAutoMovieModel; film: AutoMovieMotionHumanPerformance } {
  const body = PlaygroundBodies.get("m1").body;
  const built = AutoMovieArchetypeDrinkware.create({
    id: "bottle",
    kind: "waterBottle",
  });
  assert.ok(built.success && built.value !== null);
  const model = built.value;
  const bottle = AutoMovieMotionHumanObject.prop("bottle", model, {
    at: { x: -0.22, y: 0.9, z: 0.3 },
    yaw: 0,
  });
  const site = { prop: "bottle", handle: "body" };
  const stand = {
    name: "stand",
    template: AutoMovieMotionHumanEveryday.stand,
    params: { hold: 0.3 },
  };
  const prepared = AutoMovieMotionHumanPerformance.prepare({
    seed: "handOver",
    performers: (["a", "b"] as const).map((subject, i) => ({
      subject, body, at: { x: 0, y: 0, z: 0.85 * i }, yaw: 180 * i,
      proficiency: { type: "level", level: "trained" },
    })),
    props: [bottle],
    composition: AutoMovieMotionHumanChain.together([
      {
        chain: AutoMovieMotionHumanChain.subject("b").play(stand),
        playing: {
          name: "receive", template: AutoMovieMotionHumanExchange.receive,
          params: { ...site, partner: "a" },
        },
      },
      {
        chain: AutoMovieMotionHumanChain.subject("a").play(stand).play({
          name: "pickUp", template: AutoMovieMotionHumanHandling.pickUp,
          params: { ...site, hand: "right" },
        }),
        playing: {
          name: "handOver", template: AutoMovieMotionHumanExchange.handOver,
          params: { ...site, to: "b" },
        },
      },
    ] as const).node,
  });
  if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
  const film = prepared.value;
  const holds = film.play("bottle").events.filter(
    (event) => event.kind === "hold",
  );
  assert.deepEqual(
    holds.map(({ subject, hands }) => [subject, hands]),
    [
      ["a", ["right"]],
      ["b", ["right"]],
    ],
  );
  assert.ok(holds[0]!.start < holds[1]!.start && holds[1]!.end >= film.end);
  return { model, film };
}
