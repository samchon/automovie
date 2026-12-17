import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionPropMount,
  IAutoMovieMotionPropWear,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { followsDisplayedHand } from "../human-performance-reading/prepare-human-performance/followsDisplayedHand";
import { preparedMotion } from "../test/motions/preparedMotion";
import { standingPerformanceState } from "../test/motions/standingPerformanceState";
import { collectHumanGrips } from "./collectHumanGrips";
import { indexHumanGripSources } from "./indexHumanGripSources";

type Grip = IAutoMovieMotionHumanPerformanceState.IGrip;

const AT: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

describe("collectHumanGrips", () => {
  test("a rigid grip follows the displayed wrist at the named boundary only", async () => {
    const { state } = await standingPerformanceState([{ subject: "cup", frame: AT, points: {} }]);
    const time = 0.9;
    const duration = 1.2;
    const share = time / duration;
    assert.ok(share * duration < time);
    for (const [from, to] of [[share, 1], [0, share]] as const) {
      const segment = action(0, 0, duration, duration, {
        events: [{ name: "transfer", time }],
        contacts: [{
          part: "rightHand", kind: "grip", start: from, end: to,
          support: { kind: "prop", subject: "cup", followDisplayedHand: true },
        }],
      });
      const actor = { ...state.people[0]!, segments: [segment], entered: () => segment };
      const grips = collectHumanGrips({ people: [actor] }, "cup", undefined);
      const span = { ...grips[0]!, grips, props: [0] };
      assert.equal(followsDisplayedHand(state, actor, span), true);
      if (from === share)
        assert.equal(followsDisplayedHand(state, actor, { ...span, start: share * duration }), false);
      else
        assert.equal(followsDisplayedHand(state, actor, { ...span, end: time + Number.EPSILON }), false);
    }
  });

  test("the cup changes hands at the named second even if the duration cannot reproduce it", () => {
    const time: number = 0.9;
    const end: number = 1.2;
    const share: number = time / end;
    // Reconstructing the film second from the ratio ends the first grip early.
    assert.ok(share * end < time);
    const first = action(0, 0, end, end, {
      events: [{ name: "release", time }],
      contacts: [grip("rightHand", "cup", 0, share)],
    });
    const second = action(time, time, 2, 2 - time, {
      contacts: [grip("leftHand", "cup", 0, 1)],
    });
    const people = [person("ann", [first]), person("bob", [second])];
    const spans: Grip[] = collectHumanGrips({ people }, "cup", undefined);
    assert.equal(spans[0]!.end, time);
    assert.equal(spans[1]!.start, time);
    assert.equal(spans[1]!.end, 2);
  });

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
    const rock: IAutoMovieMotionHumanProp = {
      subject: "rock",
      frame: AT,
      points: {},
      fixed: true,
    };
    assert.deepEqual(collectHumanGrips({ people }, "rock", rock), []);
  });

  test("clips late entries, excludes non-carrying contacts and pre-entry wears, and transitions prop-declared worn and mounted spans", () => {
    const first: IAutoMovieMotionHumanSegment = action(0, 0, 2, 2, {
      contacts: [
        grip("rightHand", "cup", 0.25, 0.75),
        grip("leftHand", "cup", 0.9, 1),
        {
          part: "rightHand",
          kind: "grip",
          start: 0,
          end: 1,
          support: { kind: "prop", subject: "cup", carries: false },
        },
        {
          part: "leftFoot",
          kind: "plant",
          start: 0,
          end: 1,
          support: { kind: "prop", subject: "cup" },
        },
        grip("rightHand", "rack", 0, 1),
      ],
    });
    const segments: IAutoMovieMotionHumanSegment[] = [
      first,
      action(3, 3.5, 4, 2, { contacts: [grip("rightHand", "cup", 0, 1)] }),
      action(5, 5, 6, 1, { wears: [{ prop: "cup", bone: "head", start: 0.5 }] }),
      action(7, 7, 7.5, 1, {
        mounts: [
          { prop: "cup", onto: "rack", point: "peg", start: 0, offset: AT },
          { prop: "lid", onto: "rack", point: "peg", start: 0.25 },
        ],
      }),
      action(8, 8.5, 9, 1, { wears: [{ prop: "cup", bone: "head", start: 0 }] }),
    ];
    const actor: IAutoMovieMotionHumanSegment.IPerson = person("actor", segments);
    actor.holds = [
      {
        side: "left",
        prop: "cup",
        fingers: {},
        source: first,
        start: 6.5,
        end: 8,
      },
    ];
    const people: IAutoMovieMotionHumanSegment.IPerson[] = [actor];
    const summarize = (
      subject: string,
      definition?: IAutoMovieMotionHumanProp,
    ): [string, number, number, boolean, boolean][] =>
      collectHumanGrips({ people }, subject, definition).map(
        (g: Grip): [string, number, number, boolean, boolean] => [
          g.bone ?? g.mount?.point ?? g.side,
          g.start,
          g.end,
          g.mount?.seated === true,
          g.offset !== undefined,
        ],
      );

    assert.deepEqual(summarize("cup"), [
      ["right", 0.5, 1.5, false, false],
      ["left", 1.8, 2, false, false],
      ["right", 3.5, 4, false, false],
      ["head", 5.5, 6.5, false, false],
      ["left", 6.5, 7, false, false],
      ["peg", 7, Infinity, true, true],
    ]);
    assert.deepEqual(
      summarize("hat", {
        subject: "hat",
        frame: AT,
        points: {},
        worn: { subject: "actor", bone: "head", offset: AT },
      }),
      [["head", -Infinity, Infinity, false, true]],
    );
    assert.deepEqual(
      summarize("lid", {
        subject: "lid",
        frame: AT,
        points: {},
        mounted: { prop: "rack", point: "peg", offset: AT },
      }),
      [
        ["peg", -Infinity, 7.25, false, true],
        ["peg", 7.25, Infinity, false, false],
      ],
    );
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
  const open: IAutoMovieMotionHumanSegment = segment(reads, 0, 2, {});
  const ann: IAutoMovieMotionHumanSegment.IPerson = person("ann", [
    segment(reads, 0, 4, {
      contacts: [grip("rightHand", "cup", 0.25, 0.5)],
      wears: [{ prop: "cup", start: 0.375, bone: "spine" }],
      mounts: [{ prop: "box", onto: "cart", point: "bed", start: 0.5 }],
    }),
  ], [
    segment(reads, 0, 4, {
      contacts: [grip("leftHand", "pen", 0.5, 0.75)],
    }) as IAutoMovieMotionHumanSegment.IOverlay,
  ]);
  const bob: IAutoMovieMotionHumanSegment.IPerson = person("bob", [
    open,
    segment(reads, 2, 4, { contacts: [grip("leftHand", "cup", 0.5, 1)] }),
  ]);
  bob.holds = [
    {
      prop: "box",
      side: "right",
      fingers: {},
      source: open,
      start: 0,
      end: 2,
    },
  ];
  return { people: [ann, bob], reads };
}

/** A performer whose fields the grip collection reads. */
function person(
  subject: string,
  segments: IAutoMovieMotionHumanSegment[],
  overlays: IAutoMovieMotionHumanSegment.IOverlay[] = [],
): IAutoMovieMotionHumanSegment.IPerson {
  return {
    performer: { subject },
    segments,
    overlays,
    holds: [],
  } as unknown as IAutoMovieMotionHumanSegment.IPerson;
}

/** A placed action with explicit offset, entryTime, end and motion length. */
function action(
  offset: number,
  entryTime: number,
  end: number,
  length: number,
  motion: Partial<IAutoMovieMotionHumanPrepared>,
): IAutoMovieMotionHumanSegment {
  return {
    offset,
    entryTime,
    end,
    motion: { ...preparedMotion.of([]), end: length, ...motion },
  } as unknown as IAutoMovieMotionHumanSegment;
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
      ...preparedMotion.of([]),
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
  };
}
