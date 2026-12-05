import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionPropMount,
  IAutoMovieMotionPropWear,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { collectHumanGrips } from "./collectHumanGrips";
import { indexHumanGripSources } from "./indexHumanGripSources";

type Grip = IAutoMovieMotionHumanPerformanceState.IGrip;

describe("collectHumanGrips", () => {
  test("orders hand grips, holds, wears and mounts and lets later carriers end earlier ones", () => {
    const { people } = cast();
    assert.deepEqual(collectHumanGrips({ people }, "cup", undefined), [
      { subject: "ann", side: "right", start: 1, end: 1.5 },
      { subject: "ann", side: "right", bone: "spine", start: 1.5, end: 3 },
      { subject: "bob", side: "left", start: 3, end: 4 },
    ] satisfies Grip[]);
    assert.deepEqual(collectHumanGrips({ people }, "box", undefined), [
      { subject: "bob", side: "right", retained: true, start: 0, end: 2 },
      {
        subject: "ann",
        side: "right",
        mount: { prop: "cart", point: "bed" },
        start: 2,
        end: Infinity,
      },
    ] satisfies Grip[]);
    assert.deepEqual(collectHumanGrips({ people }, "rock", { subject: "rock", fixed: true } as never), []);
  });

  test("reads the indexed declarations exactly as the live ones for every prop", () => {
    const { people } = cast();
    const subjects: ReadonlySet<string> = new Set(["cup", "box", "pen", "unused"]);
    const indexed = indexHumanGripSources(people, subjects);
    for (const subject of ["pen", "cup", "unused", "box", "cup"])
      assert.deepEqual(
        collectHumanGrips({ people }, subject, undefined, undefined, indexed),
        collectHumanGrips({ people }, subject, undefined),
        subject,
      );
  });

  test("scans each action's declarations once for the whole cast", () => {
    const { people, reads } = cast();
    const subjects: readonly string[] = ["cup", "box", "pen", "unused"];
    const segments: number = 4;

    // Without an index every prop scans every placed action again.
    for (const subject of subjects) collectHumanGrips({ people }, subject, undefined);
    assert.equal(reads.contacts, subjects.length * segments);

    reads.contacts = 0;
    const indexed = indexHumanGripSources(people, new Set(subjects));
    assert.equal(reads.contacts, segments);
    for (const subject of [...subjects, ...[...subjects].reverse(), "box", "cup"])
      collectHumanGrips({ people }, subject, undefined, undefined, indexed);
    assert.equal(reads.contacts, segments);
  });
});

interface ICast {
  people: IAutoMovieMotionHumanSegment.IPerson[];
  reads: { contacts: number };
}

/**
 * Two performers. Ann grips the cup from 1 s to 2 s and wears it from 1.5 s,
 * then mounts the box on the cart at 2 s and grips the pen in an overlay;
 * Bob holds the box until 2 s and grips the cup with his left hand from 3 s.
 * Each action's contact list counts its reads.
 */
function cast(): ICast {
  const reads = { contacts: 0 };
  const ann: IAutoMovieMotionHumanSegment.IPerson = person("ann", [
    segment(reads, 0, 4, {
      contacts: [grip("rightHand", "cup", 0.25, 0.5)],
      wears: [{ prop: "cup", start: 0.375, bone: "spine" } as IAutoMovieMotionPropWear],
      mounts: [{ prop: "box", onto: "cart", point: "bed", start: 0.5 } as IAutoMovieMotionPropMount],
    }),
  ], [
    segment(reads, 0, 4, { contacts: [grip("leftHand", "pen", 0.5, 0.75)] }),
  ]);
  const bob: IAutoMovieMotionHumanSegment.IPerson = person("bob", [
    segment(reads, 0, 2, {}),
    segment(reads, 2, 4, { contacts: [grip("leftHand", "cup", 0.5, 1)] }),
  ]);
  bob.holds = [{ prop: "box", side: "right", start: 0, end: 2 } as IAutoMovieMotionHumanSegment.IHeld];
  return { people: [ann, bob], reads };
}

/** A performer whose fields the grip collection reads. */
function person(
  subject: string,
  segments: IAutoMovieMotionHumanSegment[],
  overlays: IAutoMovieMotionHumanSegment[] = [],
): IAutoMovieMotionHumanSegment.IPerson {
  return {
    performer: { subject },
    segments,
    overlays,
    holds: [],
  } as unknown as IAutoMovieMotionHumanSegment.IPerson;
}

/** An action placed from `start` to `end` whose contact list counts reads. */
function segment(
  reads: { contacts: number },
  start: number,
  end: number,
  declared: {
    contacts?: IAutoMovieMotionHumanPreparedContact[];
    wears?: IAutoMovieMotionPropWear[];
    mounts?: IAutoMovieMotionPropMount[];
  },
): IAutoMovieMotionHumanSegment {
  const contacts: IAutoMovieMotionHumanPreparedContact[] = declared.contacts ?? [];
  return {
    offset: start,
    entryTime: start,
    end,
    motion: {
      end: end - start,
      wears: declared.wears ?? [],
      mounts: declared.mounts ?? [],
      get contacts(): IAutoMovieMotionHumanPreparedContact[] {
        ++reads.contacts;
        return contacts;
      },
    },
  } as unknown as IAutoMovieMotionHumanSegment;
}

/** A carrying hand grip over a share of its action. */
function grip(
  part: "leftHand" | "rightHand",
  subject: string,
  start: number,
  end: number,
): IAutoMovieMotionHumanPreparedContact {
  return {
    kind: "grip",
    part,
    start,
    end,
    support: { kind: "prop", subject },
  } as IAutoMovieMotionHumanPreparedContact;
}
