import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";

import type { IHumanGripSource } from "./IHumanGripSource";
import { readHumanGripSources } from "./readHumanGripSources";

/** A segment whose motion wears, mounts and contacts the given props. */
function segment(
  id: string,
  motion: {
    wears?: string[];
    mounts?: string[];
    contacts?: { part: string; subject: string; kind?: string; carries?: boolean; support?: string }[];
  },
): IAutoMovieMotionHumanSegment {
  return {
    entry: { id },
    motion: {
      wears: (motion.wears ?? []).map((prop) => ({ prop })),
      mounts: (motion.mounts ?? []).map((prop) => ({ prop })),
      contacts: (motion.contacts ?? []).map(({ part, subject, kind, carries, support }) => ({
        part,
        kind: kind ?? "grip",
        support: {
          kind: support ?? "prop",
          subject,
          ...(carries === undefined ? {} : { carries }),
        },
      })),
    },
  } as unknown as IAutoMovieMotionHumanSegment;
}

function person(
  segments: IAutoMovieMotionHumanSegment[],
  overlays: IAutoMovieMotionHumanSegment[] = [],
  holds: string[] = [],
): IAutoMovieMotionHumanSegment.IPerson {
  return {
    performer: { subject: "ana" },
    segments,
    overlays,
    holds: holds.map((prop) => ({ prop, side: "left" })),
  } as unknown as IAutoMovieMotionHumanSegment.IPerson;
}

function summary(sources: Iterable<IHumanGripSource>): string[] {
  return [...sources].map((source) =>
    source.type === "contact"
      ? `contact ${source.subject} ${source.side} ${(source.segment.entry as { id: string }).id}#${source.index}`
      : source.type === "hold"
        ? `hold ${source.subject}`
        : `${source.type} ${source.subject} ${(source.segment.entry as { id: string }).id}`,
  );
}

describe("readHumanGripSources", () => {
  test("lists wears, then mounts, then holds, then hand grips, segments before overlays", () => {
    const ana = person(
      [
        segment("walk", { wears: ["hat"], contacts: [{ part: "rightHand", subject: "cup" }] }),
        segment("sit", { mounts: ["lamp"] }),
      ],
      [segment("wave", { wears: ["glove"], contacts: [{ part: "leftHand", subject: "flag" }] })],
      ["bag"],
    );
    assert.deepEqual(summary(readHumanGripSources(ana, () => true)), [
      "wear hat walk",
      "wear glove wave",
      "mount lamp sit",
      "hold bag",
      "contact cup right walk#0",
      "contact flag left wave#0",
    ]);
  });

  test("keeps only carrying prop grips by a hand, at their contact index", () => {
    const ana = person([
      segment("work", {
        contacts: [
          { part: "leftFoot", subject: "pedal" },
          { part: "rightHand", subject: "rail", carries: false },
          { part: "rightHand", subject: "table", kind: "press" },
          { part: "leftHand", subject: "wall", support: "environment" },
          { part: "leftHand", subject: "saw" },
        ],
      }),
    ]);
    assert.deepEqual(summary(readHumanGripSources(ana, () => true)), ["contact saw left work#4"]);
  });

  test("asks about each subject once per record and yields only included ones", () => {
    const asked: string[] = [];
    const ana = person(
      [segment("walk", { wears: ["hat"], mounts: ["lamp"], contacts: [{ part: "rightHand", subject: "cup" }] })],
      [],
      ["bag"],
    );
    const sources = readHumanGripSources(ana, (subject) => {
      asked.push(subject);
      return subject === "cup" || subject === "bag";
    });
    assert.deepEqual(summary(sources), ["hold bag", "contact cup right walk#0"]);
    assert.deepEqual(asked, ["hat", "lamp", "bag", "cup"]);
  });
});
