import { AutoMovieEngineRandom } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanConversation,
  IAutoMovieMotionHumanGaze,
  IAutoMovieMotionTarget,
  IAutoMovieRandom,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanConversation,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { throwsError } from "../../internal/throwsError";
import { vclose } from "../../internal/vclose";

/**
 * `conversation`'s unit contract: its gaze and turn shares.
 *
 * Its parts, each documented with its own scenarios:
 *
 * - `conversation_gaze`: `AutoMovieMotionHumanConversation.gaze` looks at the
 *   partner more while listening than while speaking, at the shares Acarturk et
 *   al.
 * - `conversation_group_gaze`: `AutoMovieMotionHumanConversation.groupGaze` plans
 *   a participant's gaze over authored turns in a group:
 * - `anchored_turns`: either reader replays the isolated turn after earlier
 *   edits.
 * - Anchored turns derive each random channel as its first glance needs it.
 * - `conversation_share`: `AutoMovieMotionHumanConversation.share` is the share
 *   of a film span the gaze requests spend on a person's face:
 *
 * @evidence contracts/development/common.md#meaningful-documentation Turn spans, listener gaze, release requests, and time spent on another actor's face follow the authored conversation and seeded replay.
 * @evidence contracts/development/testing.md#behavioral-verification Calls gaze, group gaze, and span accounting on explicit spoken turns, participant identifiers, and gaze requests.
 * @evidence contracts/development/testing.md#independent-expectations Known event times, rejected participant lists, and hand-counted face durations fix ordering and clipped share independently of the gaze planner.
 */
export async function test_motions_everyday_conversation(): Promise<void> {
  part_conversation_gaze.verify();
  part_conversation_group_gaze.verify();
  verifyAnchoredTurns();
  verifyGlanceStreams();
  part_conversation_share.verify();
}

/* An anchored reply keeps its exact start and random draws with either reader. */
function verifyAnchoredTurns(): void {
  type Turn = IAutoMovieMotionHumanConversation.IGroupTurn;
  type Glance = IAutoMovieMotionHumanGaze.ILayer;
  const intro: Turn = { speaker: "b", addressee: "a", from: 0, to: 6 };
  const reply: Turn = {
    speaker: "a",
    addressee: "b",
    from: 6,
    to: 18,
    anchor: "reply",
  };
  const random: IAutoMovieRandom = AutoMovieEngineRandom.createRandom(
    AutoMovieEngineRandom.deriveSeed("anchored-conversation"),
  );
  for (const grouped of [false, true]) {
    function read(turns: readonly Turn[]): Glance[] {
      const shared = { subject: "a", turns, random, eyes: 1.6 };
      return grouped
        ? AutoMovieMotionHumanConversation.groupGaze({
            ...shared,
            participants: ["a", "b"],
          })
        : AutoMovieMotionHumanConversation.gaze({ ...shared, partner: "b" });
    }
    const isolated: Glance[] = read([reply]);
    const edited: Glance[] = read([intro, reply]).filter(
      (glance: Glance): boolean => glance.from >= reply.from,
    );
    const other: Glance[] = read([{ ...reply, anchor: "alternate-reply" }]);
    TestValidator.predicate(
      `the ${grouped ? "group" : "dyadic"} reply replays after an edit`,
      isolated.length > 1 &&
        other.length > 1 &&
        !nclose(isolated[1]!.from, other[1]!.from, 1e-12) &&
        isolated.length === edited.length &&
        isolated[0]!.from === reply.from &&
        (grouped
          ? isolated.at(-1)!.to === reply.to
          : isolated.at(-1)!.to === undefined) &&
        isolated.every((glance: Glance, i: number): boolean => {
          const changed: Glance = edited[i]!;
          const a: IAutoMovieMotionTarget = glance.target;
          const b: IAutoMovieMotionTarget = changed.target;
          return (
            nclose(glance.from, changed.from, 1e-12) &&
            glance.to === changed.to &&
            (a.kind === "person" && b.kind === "person"
              ? a.subject === b.subject
              : a.kind === "point" &&
                b.kind === "point" &&
                vclose(a.at, b.at, 1e-12))
          );
        }),
    );
    let axis: string | undefined;
    try {
      read([{ ...intro, anchor: reply.anchor! }, reply]);
    } catch (error: unknown) {
      if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
      axis = error.axis;
    }
    TestValidator.equals(
      "the turn anchor identifies one turn",
      axis,
      "turns.anchor",
    );
  }
}

/* Fixed draws give the longer turns repeated aversions in each role. */
function verifyGlanceStreams(): void {
  const root: IAutoMovieRandom = AutoMovieEngineRandom.createRandom(
    AutoMovieEngineRandom.deriveSeed("glance-channels"),
  );
  const channels: string[] = [];
  const random: IAutoMovieRandom = {
    ...root,
    stream: (...ids) => {
      const turn: IAutoMovieRandom = root.stream(...ids);
      return {
        ...turn,
        stream: (...keys) => {
          channels.push(`${ids[2]}:${keys[0]}`);
          return { ...turn.stream(...keys), float: () => 0.5 };
        },
      };
    },
  };
  AutoMovieMotionHumanConversation.gaze({
    subject: "a",
    partner: "b",
    eyes: 1.6,
    random,
    turns: [
      { speaker: "b", from: 0, to: 1, anchor: "brief" },
      { speaker: "b", from: 1, to: 13, anchor: "listener" },
      { speaker: "a", from: 13, to: 25, anchor: "speaker" },
    ],
  });
  TestValidator.equals(
    "each sampled channel is derived once per turn",
    channels,
    [
      "brief:duration",
      "listener:duration",
      "listener:side",
      "speaker:duration",
      "speaker:direction",
      "speaker:side",
    ],
  );
}

namespace part_conversation_gaze {
  /**
   * `AutoMovieMotionHumanConversation.gaze` looks at the partner more while
   * listening than while speaking, at the shares Acarturk et al. 2021 measured,
   * and starts each turn looking at the partner.
   *
   * Scenarios, a speaker change between two 30-second turns:
   *
   * 1. Over 200 seeds the mean share of listening time on the partner's face is
   *    3.89 / (3.89 + 0.29) and of speaking time 1.82 / (1.82 + 0.83), each
   *    within 20 %.
   * 2. Every turn's first request looks at the partner.
   * 3. Requests are in time order; a listener's look away aims below the eyes, and
   *    every look away turns the gaze by 15 degrees.
   * 4. The same stream gives the same requests; a turn that ends before it starts
   *    is refused.
   */
  export function verify(): void {
    const turns: IAutoMovieMotionHumanConversation.ITurn[] = [
      { speaker: "a", from: 0, to: 30 },
      { speaker: "b", from: 30, to: 60 },
    ];
    function gaze(seed: string): IAutoMovieMotionHumanConversation.IGlances {
      return AutoMovieMotionHumanConversation.gaze({
        subject: "a",
        partner: "b",
        turns,
        random: AutoMovieEngineRandom.createRandom(
          AutoMovieEngineRandom.deriveSeed("talk", seed),
        ),
        eyes: EYES,
      });
    }
    let speaking: number = 0;
    let listening: number = 0;
    for (let seed: number = 0; seed < SEEDS; seed++) {
      const requests: IAutoMovieMotionHumanConversation.IGlances = gaze(
        String(seed),
      );
      for (const turn of turns) {
        const share: number = AutoMovieMotionHumanConversation.share({
          requests,
          from: turn.from,
          to: turn.to,
        });
        if (turn.speaker === "a") speaking += share;
        else listening += share;
      }
    }
    const listened: number = 3.89 / (3.89 + 0.29);
    const spoken: number = 1.82 / (1.82 + 0.83);
    TestValidator.predicate(
      `listening share ${listening / SEEDS}`,
      Math.abs(listening / SEEDS / listened - 1) < SHARE,
    );
    TestValidator.predicate(
      `speaking share ${speaking / SEEDS}`,
      Math.abs(speaking / SEEDS / spoken - 1) < SHARE,
    );

    const requests: IAutoMovieMotionHumanConversation.IGlances = gaze("0");
    TestValidator.predicate(
      "turns start on the partner",
      turns.every(
        (turn: IAutoMovieMotionHumanConversation.ITurn): boolean =>
          requests.find(
            (r: IAutoMovieMotionHumanGaze.ILayer): boolean =>
              r.from === turn.from,
          )?.target.kind === "person",
      ),
    );
    TestValidator.predicate(
      "requests ordered",
      requests.every(
        (r: IAutoMovieMotionHumanGaze.ILayer, i: number): boolean =>
          i === 0 || r.from >= requests[i - 1]!.from,
      ),
    );
    TestValidator.predicate(
      "a listener looks away below the eyes",
      requests.every(
        (r: IAutoMovieMotionHumanGaze.ILayer): boolean =>
          r.target.kind !== "point" ||
          turns.find(
            (turn: IAutoMovieMotionHumanConversation.ITurn): boolean =>
              turn.from <= r.from && r.from < turn.to,
          )!.speaker === "a" ||
          r.target.at.y < EYES,
      ),
    );
    TestValidator.predicate(
      "a look away turns the gaze by the eyes' share",
      requests.every((r: IAutoMovieMotionHumanGaze.ILayer): boolean => {
        if (r.target.kind !== "point") return true;
        const at: IAutoMovieVector3 = r.target.at;
        const angle: number =
          (Math.acos(at.z / Math.hypot(at.x, at.y - EYES, at.z)) * 180) /
          Math.PI;
        return Math.abs(angle - AWAY) < 1e-9;
      }),
    );
    TestValidator.equals("deterministic", gaze("0"), requests);
    TestValidator.predicate(
      "a backward turn is refused",
      throwsError((): unknown =>
        AutoMovieMotionHumanConversation.gaze({
          subject: "a",
          partner: "b",
          turns: [{ speaker: "a", from: 2, to: 1 }],
          random: AutoMovieEngineRandom.createRandom(
            AutoMovieEngineRandom.deriveSeed("x"),
          ),
          eyes: EYES,
        }),
      ),
    );
  }

  /** The eyes' height the looks away are read from, metres. */
  const EYES: number = 1.6;

  /** The seeds the shares are averaged over. */
  const SEEDS: number = 200;

  /** The distribution tolerance on a mean share. */
  const SHARE: number = 0.2;

  /** How far a look away turns the gaze, degrees: the eyes' share of a shift. */
  const AWAY: number = 15;
}

namespace part_conversation_group_gaze {
  /**
   * `AutoMovieMotionHumanConversation.groupGaze` plans a participant's gaze
   * over authored turns in a group: a speaker looks at the stated addressee, a
   * listener at the current speaker, each span's last request releasing at its
   * end; the dyadic `AutoMovieMotionHumanConversation.gaze` keeps one partner
   * and leaves its requests open.
   *
   * Scenarios, A addressing B over 1 to 2 s, then C over 2 to 3 s, and B
   * addressing A over 4 to 5 s:
   *
   * 1. A faces B, C, then B; B faces A throughout; silent C faces A, A, then B.
   * 2. C's last request in each span releases at the span's end, the others are
   *    open.
   * 3. On a stream whose first draws exceed the one-second listener cutoff, three
   *    of the four film seconds from 1 to 5 s target a face.
   * 4. The same stream replays the same requests; the dyad keeps B and leaves its
   *    requests open.
   * 5. An unknown viewer, a duplicate participant, an unknown or self addressee,
   *    an overlapping span and an unending span are refused, the dyad refusing
   *    the unending span too.
   */
  export function verify(): void {
    const participants: readonly string[] = ["a", "b", "c"];
    const turns: readonly IAutoMovieMotionHumanConversation.IGroupTurn[] = [
      { speaker: "a", addressee: "b", from: 1, to: 2 },
      { speaker: "a", addressee: "c", from: 2, to: 3 },
      { speaker: "b", addressee: "a", from: 4, to: 5 },
    ];
    const random: IAutoMovieRandom = AutoMovieEngineRandom.createRandom(
      AutoMovieEngineRandom.deriveSeed("group-conversation", "gaze"),
    );
    function requests(id: string): IAutoMovieMotionHumanGaze.ILayer[] {
      return AutoMovieMotionHumanConversation.groupGaze({
        subject: id,
        participants,
        turns,
        random: random.stream(id),
        eyes: EYES,
      });
    }
    function faces(
      track: readonly IAutoMovieMotionHumanGaze.ILayer[],
    ): string[] {
      return turns.map(
        (turn: IAutoMovieMotionHumanConversation.IGroupTurn): string => {
          const target: IAutoMovieMotionTarget | undefined = track.find(
            (request: IAutoMovieMotionHumanGaze.ILayer): boolean =>
              nclose(request.from, turn.from, 1e-12),
          )?.target;
          return target?.kind === "person" && target.region === "face"
            ? target.subject
            : "";
        },
      );
    }
    const listener: IAutoMovieMotionHumanGaze.ILayer[] = requests("c");
    TestValidator.equals(
      "who faces whom",
      [faces(requests("a")), faces(requests("b")), faces(listener)],
      [
        ["b", "c", "b"],
        ["a", "a", "a"],
        ["a", "a", "b"],
      ],
    );
    TestValidator.predicate(
      "each span's last request releases at its end",
      turns.every(
        (turn: IAutoMovieMotionHumanConversation.IGroupTurn): boolean => {
          const active: IAutoMovieMotionHumanGaze.ILayer[] = listener.filter(
            (request: IAutoMovieMotionHumanGaze.ILayer): boolean =>
              request.from >= turn.from && request.from < turn.to,
          );
          return (
            nclose(active.at(-1)?.to ?? NaN, turn.to, 1e-12) &&
            active
              .slice(0, -1)
              .every(
                (request: IAutoMovieMotionHumanGaze.ILayer): boolean =>
                  request.to === undefined,
              )
          );
        },
      ),
    );
    const held: IAutoMovieRandom =
      AutoMovieEngineRandom.createRandom("000000000000000a");
    TestValidator.predicate(
      "three of four seconds on a face",
      nclose(
        AutoMovieMotionHumanConversation.share({
          requests: AutoMovieMotionHumanConversation.groupGaze({
            subject: "c",
            participants,
            turns,
            random: held,
            eyes: EYES,
          }),
          from: 1,
          to: 5,
        }),
        0.75,
        1e-12,
      ),
    );
    TestValidator.equals("replayed", requests("c"), listener);
    const dyad: IAutoMovieMotionHumanGaze.ILayer[] =
      AutoMovieMotionHumanConversation.gaze({
        subject: "a",
        partner: "b",
        turns,
        random: held,
        eyes: EYES,
      });
    TestValidator.predicate(
      "the dyad",
      faces(dyad).every((face: string): boolean => face === "b") &&
        dyad.every(
          (request: IAutoMovieMotionHumanGaze.ILayer): boolean =>
            request.to === undefined,
        ),
    );
    TestValidator.error("an unending dyad", (): void => {
      AutoMovieMotionHumanConversation.gaze({
        subject: "a",
        partner: "b",
        turns: [{ speaker: "a", from: 1, to: Infinity }],
        random: held,
        eyes: EYES,
      });
    });
    TestValidator.error("an unknown viewer", (): void => {
      requests("absent");
    });
    TestValidator.error("a duplicate participant", (): void => {
      AutoMovieMotionHumanConversation.groupGaze({
        subject: "a",
        participants: ["a", "b", "a"],
        turns,
        random,
        eyes: EYES,
      });
    });
    for (const turn of [
      { speaker: "a", addressee: "absent", from: 3, to: 4 },
      { speaker: "a", addressee: "a", from: 3, to: 4 },
      { speaker: "b", addressee: "c", from: 1.5, to: 3 },
      { speaker: "b", addressee: "c", from: 3, to: Infinity },
    ] satisfies IAutoMovieMotionHumanConversation.IGroupTurn[])
      TestValidator.error(`refuses ${JSON.stringify(turn)}`, (): void => {
        AutoMovieMotionHumanConversation.groupGaze({
          subject: "c",
          participants,
          turns: [turns[0]!, turn],
          random,
          eyes: EYES,
        });
      });
  }

  /** The eyes' height the looks away are read from, metres. */
  const EYES: number = 1.6;
}

namespace part_conversation_share {
  /**
   * `AutoMovieMotionHumanConversation.share` is the share of a film span the
   * gaze requests spend on a person's face: each request runs from its start to
   * its release or the next request, whichever is first, clipped to the span.
   *
   * Over the span 0 to 10 s: a face from 1 s released at 3 s, a point from 4 s,
   * a face from 6 s with no release, and a face from 8 s.
   *
   * Scenarios:
   *
   * 1. The faces hold 2 + 2 + 2 = 6 of the 10 s: 0.6. The point's 2 s do not
   *    count, and the face from 6 s ends where the next request begins.
   * 2. Clipped to 2 to 7 s: the first face's 1 s and the third's 1 s, 2 of 5 s.
   */
  export function verify(): void {
    const face: IAutoMovieMotionTarget = {
      kind: "person",
      subject: "b",
      region: "forehead",
    };
    const point: IAutoMovieMotionTarget = {
      kind: "point",
      at: { x: 0, y: 1.6, z: 3 },
      frame: "world",
    };
    const requests: IAutoMovieMotionHumanGaze.ILayer[] = [
      { target: face, from: 1, to: 3 },
      { target: point, from: 4 },
      { target: face, from: 6 },
      { target: face, from: 8 },
    ];
    TestValidator.predicate(
      "the faces' share of the span",
      nclose(
        AutoMovieMotionHumanConversation.share({ requests, from: 0, to: 10 }),
        0.6,
        ROUNDING,
      ),
    );
    TestValidator.predicate(
      "clipped to a part of the span",
      nclose(
        AutoMovieMotionHumanConversation.share({ requests, from: 2, to: 7 }),
        0.4,
        ROUNDING,
      ),
    );
  }

  /** Rounding of a few sums of film seconds and one quotient, unitless. */
  const ROUNDING: number = 1e-12;
}
