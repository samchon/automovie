import type { ITake } from "@automovie/gallery";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bakeLeadIn } from "./bakeLeadIn";

type ISpan = ITake["timeline"]["tracks"][number]["spans"][number];

/** An invented act on the film clock. */
function span(name: string, from: number, to: number, overlay: boolean = false): ISpan {
  return { name, id: name, from, to, overlay, events: [] };
}

/** A take whose performer leads in for 1.3 seconds under an overlay. */
const take: Pick<ITake, "timeline"> = {
  timeline: {
    duration: 4,
    tracks: [
      { subject: "b", spans: [span("wait", 0, 4)] },
      { subject: "a", spans: [span("drift", 0, 1.3), span("hum", 0.2, 1), span("whirl", 1.3, 4)] },
    ],
  },
};

void test("a trial opens where its shown act starts, whatever leads in to it", (): void => {
  const overlaid: Pick<ITake, "timeline"> = {
    timeline: {
      ...take.timeline,
      tracks: take.timeline.tracks.map((track) => ({
        ...track,
        spans: track.spans.map((one) => ({ ...one, overlay: one.name === "hum" })),
      })),
    },
  };
  assert.equal(bakeLeadIn({ id: "whirl", act: { subject: "a", index: 1 } }, overlaid), 1.3);
  assert.equal(bakeLeadIn({ id: "drift", act: { subject: "a", index: 0 } }, overlaid), 0);
  assert.equal(bakeLeadIn({ id: "a scene", act: null }, overlaid), 0);
});

void test("a take that tells why it leaves the act out opens at its start", (): void => {
  const lost = { id: "lost", act: { subject: "a", index: 7 } };
  const errors: ITake["errors"] = [{
    domain: "constraint", kind: "type", severity: "error", path: "action.name", value: "lost",
    expected: "a published action", reason: "The composition needs lost", fix: "Use a published action.",
  }];
  assert.equal(bakeLeadIn(lost, { ...take, errors }), 0);
  assert.equal(bakeLeadIn({ id: "whirl", act: { subject: "a", index: 2 } }, { ...take, errors }), 1.3);
  assert.throws((): number => bakeLeadIn(lost, { ...take, errors: [] }), /lost/u);
});

void test("an act the take does not place is an error, not a start at zero", (): void => {
  assert.throws((): number => bakeLeadIn({ id: "lost", act: { subject: "a", index: 7 } }, take), /lost/u);
  assert.throws((): number => bakeLeadIn({ id: "lost", act: { subject: "nobody", index: 0 } }, take), /nobody/u);
});
