import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import { AutoMovieGeometryBoneIndex } from "@automovie/geometry";
import type {
  IAutoMovieComposition,
  IAutoMovieMotionHumanAssistedTransfer,
  IAutoMovieMotionHumanCarried,
  IAutoMovieMotionHumanCueTrack,
  IAutoMovieMotionHumanEnsemble,
  IAutoMovieMotionHumanFormation,
  IAutoMovieMotionHumanFormationMember,
  IAutoMovieMotionHumanObstacle,
  IAutoMovieScheduleCue,
  IAutoMovieSteerCrowd,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import type { IMotionFeatureCase } from "../../../../executable/cases/feature/IMotionFeatureCase";
import { playMotionFeatureCase } from "../../../../executable/cases/feature/playMotionFeatureCase";
import { readMotionFeatureInstant } from "../../../../executable/cases/feature/readMotionFeatureInstant";
import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../../internal/test/motions/motionActionContext";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";
import { readMotionFinding } from "../../../../internal/test/motions/readMotionFinding";
import { requireMotionValue } from "../../../../internal/test/motions/requireMotionValue";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanGroup,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanVariation,
} from "../../../../index";
import { AutoMovieMotionHumanGait } from "../../../../templates/locomotion/walking/AutoMovieMotionHumanGait";
import { AutoMovieMotionHumanCue } from "../../perform/AutoMovieMotionHumanCue";

let body: Awaited<ReturnType<typeof humanFixtureBody>>;

beforeAll(async (): Promise<void> => {
  body = await humanFixtureBody("m-average");
});

/** The metres between the two files of {@link FORMATION}. */
const LATERAL: number = 1;

const FORMATION: IAutoMovieMotionHumanFormation = {
  blocks: [{
    layout: {
      kind: "line",
      ranks: 1,
      files: 2,
      spacing: { lateral: LATERAL, depth: 1 },
    },
    count: 2,
  }],
  frame: { kind: "fixed", at: { x: 0, y: 0, z: 0 }, heading: 0 },
};

/** The end of the film. */
const END: IMotionFeatureCase.Span = { type: "at", instants: [{ type: "film", bound: "end" }] };

/** A member's played walk. */
interface IWalked {
  /** The film second of its first toe-off. */
  departs: number;

  /** The film second of its last footfall. */
  arrives: number;

  /** The floor metres its hips go from the film's start to its end. */
  distance: number;
}

/** A member's played walk, or why the case did not play it. */
function walked(feature: IMotionFeatureCase, subject: string): IWalked | string {
  const film = playMotionFeatureCase(feature);
  if (!film.success) return film.errors.map(({ axis, reason }) => `${axis}: ${reason}`).join("; ");
  const at = (event: string): number | string =>
    readMotionFeatureInstant(film.value, { type: "event", subject, event, action: "walk" });
  const offs: readonly number[] = [at("leftToeOff1"), at("rightToeOff1")].filter(
    (time): time is number => typeof time === "number",
  );
  const arrives: number | string = at("lastFootfall");
  if (offs.length === 0) return `${subject} takes no step`;
  if (typeof arrives === "string") return arrives;
  const hips = (time: number): IAutoMovieVector3 =>
    film.value.bones(subject)(time)[AutoMovieGeometryBoneIndex.hips]!.worldPosition;
  const [from, to] = [hips(0), hips(film.value.end)];
  return { departs: Math.min(...offs), arrives, distance: Math.hypot(to.x - from.x, to.z - from.z) };
}

/**
 * A member's walk keeping the one slot that stands on a group frame. The walk
 * reads its end and its way from the station, so `to` only names the mark.
 */
function keep(frame: IAutoMovieMotionHumanFormationMember, to: IAutoMovieVector3): IAutoMovieComposition {
  return AutoMovieMotionHumanChain.subject(frame.subject).play({
    name: "walk",
    template: AutoMovieMotionHumanGait.walk,
    params: {
      to,
      station: {
        formation: {
          blocks: [{ layout: { kind: "line", ranks: 1, files: 1, spacing: { lateral: LATERAL, depth: 1 } }, count: 1 }],
          frame,
        },
        slot: 0,
      },
    },
  }).node;
}

function ensemble(count: number = 2, seed: string = "group"): IAutoMovieMotionHumanEnsemble.IInput {
  return { id: "team", seed, count, bodies: [body], formation: FORMATION };
}

function standPerformance(
  subjects: readonly string[],
  entries: Readonly<Record<string, readonly IAutoMovieMotionHumanCueTrack[]>>,
): AutoMovieMotionHumanPerformance {
  const cues: Record<
    string,
    readonly IAutoMovieScheduleCue[] | IAutoMovieMotionHumanCueTrack
  > = {};
  for (const [name, tracks] of Object.entries(entries))
    tracks.forEach((track, index) => {
      cues[`${name}.${index}`] = track;
    });
  return new AutoMovieMotionHumanPerformance({
    seed: "standing-ensemble",
    performers: subjects.map((subject, index) => ({
      subject,
      body,
      at: { x: index, y: 0, z: 0 },
      yaw: 0,
      proficiency: { type: "level", level: "trained" } as const,
    })),
    cues,
    composition: {
      type: "parallel",
      parts: subjects.map((subject) =>
        AutoMovieMotionHumanChain.subject(subject).play({
          name: "stand",
          template: AutoMovieMotionHumanEveryday.stand,
          params: { hold: 3, sway: 0 },
        }).node,
      ),
    },
  });
}

function cueTime(
  performance: AutoMovieMotionHumanPerformance,
  track: string,
  event: string,
  index: number,
): number {
  return requireMotionValue(
    performance.time({ type: "reference", of: track, event, index }),
  );
}

describe("AutoMovieMotionHumanGroup", () => {
  test("names a member's station or refuses a group with no formation", () => {
    const noFormation = AutoMovieMotionHumanGroup.station({
      ensemble: { id: "team", seed: "s", count: 1, bodies: [body] },
      member: 0,
    });
    assert.ok(!noFormation.success);
    assert.equal(readMotionFinding(noFormation).path, "formation");
    assert.equal(noFormation.value, null);
    const station = requireMotionValue(AutoMovieMotionHumanGroup.station({
      ensemble: ensemble(),
      member: 1,
      end: 4,
    }));
    assert.equal(station.formation, FORMATION);
    assert.equal(station.slot, 1);
    assert.equal(station.end, 4);
    const dressBound = station.dress?.bound;
    assert.ok(dressBound !== undefined && typeof dressBound === "object");
    if (typeof dressBound === "object") {
      assert.equal(dressBound.type, "range");
      const bound = dressBound.range;
      assert.ok(bound.novice > bound.elite && bound.elite > 0);
      assert.equal(bound.unit, "m");
    }
    const override: IAutoMovieMotionHumanFormation = {
      blocks: [{
        layout: { kind: "line", ranks: 2, files: 1, spacing: { lateral: 1, depth: 1 } },
        count: 2,
      }],
      frame: { kind: "fixed", at: { x: 1, y: 0, z: 0 }, heading: 0 },
    };
    const selected = requireMotionValue(AutoMovieMotionHumanGroup.station({
      ensemble: ensemble(),
      member: 0,
      formation: override,
    }));
    assert.equal(selected.formation, override);
    assert.equal(selected.end, undefined);
  });

  test("queue walks the head out to the exit and steps the follower up into the head's place, and is refused when released on a cue track the film lacks", () => {
    const exit: IAutoMovieVector3 = { x: 0, y: 0, z: 2 };
    const head: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const queued = (
      name: string,
      time: Parameters<typeof AutoMovieMotionHumanGroup.queue>[0]["time"],
      promises: IMotionFeatureCase["promises"],
      delay?: number,
    ): IMotionFeatureCase => ({
      name,
      performers: [
        { subject: "team.0", body: "m-average", at: head },
        { subject: "team.1", body: "m-average", at: { x: 0, y: 0, z: -1 } },
      ],
      composition: {
        type: "parallel",
        parts: AutoMovieMotionHumanGroup.queue({
          ensemble: { id: "team", seed: "group", count: 2, bodies: [body] },
          exit,
          time,
          ...(delay === undefined ? {} : { delay }),
        }).map((frame, member) => keep(frame, member === 0 ? exit : head)),
      },
      promises,
    });
    const advanced: IMotionFeatureCase["promises"] = [
      { type: "meet", a: { type: "root", subject: "team.0" }, b: { type: "world", point: exit }, during: END, on: "floor" },
      { type: "meet", a: { type: "root", subject: "team.1" }, b: { type: "world", point: head }, during: END, on: "floor" },
    ];
    const DELAY: number = 2;
    const delayed: IMotionFeatureCase = queued("group-queue-delay", 1, advanced, DELAY);
    const [leader, waiter, prompt] = [walked(delayed, "team.0"), walked(delayed, "team.1"), walked(queued("group-queue-prompt", 1, advanced), "team.1")];
    playHumanOperand.keeps(
      [
        queued("group-queue-advance", 1, advanced),
        delayed,
        queued("group-queue-no-track", { of: "desk", event: "release", index: 0 }, [
          { type: "refuse", axis: "group.spacing.start.of", value: "desk" },
        ]),
      ],
      {
        "the follower waits the delay out after the head sets off": [
          typeof leader === "string" || typeof waiter === "string" ? [leader, waiter] : waiter.departs >= leader.departs + DELAY,
          true,
        ],
        "the delay sets the follower off later than none does": [
          typeof prompt === "string" || typeof waiter === "string" ? [prompt, waiter] : waiter.departs > prompt.departs,
          true,
        ],
      },
    );
  });

  test("crowd walks members past one another and round an obstacle to their goals, keeps a set together, sets out by its latency, hurries in a panic and refuses a set that overlaps", () => {
    type Crowd = Parameters<typeof AutoMovieMotionHumanGroup.crowd>[0];
    const crowded = (
      name: string,
      at: readonly IAutoMovieVector3[],
      goals: readonly IAutoMovieVector3[],
      promises: IMotionFeatureCase["promises"],
      options: Partial<Omit<Crowd, "ensemble" | "goals" | "start" | "end">> = {},
    ): IMotionFeatureCase => ({
      name,
      performers: at.map((place, member) => {
        const goal: IAutoMovieVector3 = goals[member]!;
        return { subject: `team.${member}`, body: "m-average", at: place, yaw: (Math.atan2(goal.x - place.x, goal.z - place.z) * 180) / Math.PI };
      }),
      composition: {
        type: "parallel",
        parts: AutoMovieMotionHumanGroup.crowd({
          ensemble: { id: "team", seed: "group", count: at.length, bodies: [body] },
          goals: goals.map((goal) => [goal]),
          gait: "walk",
          start: 0,
          end: 8,
          ...options,
        }).map((frame, member) => keep(frame, goals[member]!)),
      },
      promises,
    });
    const reached = (goals: readonly IAutoMovieVector3[]): IMotionFeatureCase["promises"] =>
      goals.map((goal, member) => ({
        type: "meet" as const,
        a: { type: "root" as const, subject: `team.${member}` },
        b: { type: "world" as const, point: goal },
        during: END,
        on: "floor" as const,
      }));
    const starts: readonly IAutoMovieVector3[] = [{ x: 0, y: 0, z: 0 }, { x: 0.2, y: 0, z: 4 }];
    const goals: readonly IAutoMovieVector3[] = [{ x: 0, y: 0, z: 4 }, { x: 0.2, y: 0, z: 0 }];
    // A post 0.4 m square on the straight way.
    const post: IAutoMovieMotionHumanObstacle = {
      subject: "post",
      footprint: [
        { x: -0.2, y: 0, z: 1.8 },
        { x: 0.2, y: 0, z: 1.8 },
        { x: 0.2, y: 0, z: 2.2 },
        { x: -0.2, y: 0, z: 2.2 },
      ],
      bottom: 0,
      top: 2,
    };
    // Two side by side, the second keeping its offset to the first one's goal.
    const pair: readonly IAutoMovieVector3[] = [{ x: 0, y: 0, z: 0 }, { x: 0.8, y: 0, z: 0 }];
    // Helbing, Farkas and Vicsek 2000 (Nature 407:487): k = 1.2e5 kg/s^2 and
    // kappa = 2.4e5 kg/(m s) over m = 80 kg, a desired speed of 5 m/s.
    const panic: IAutoMovieSteerCrowd.IPanic = { body: 1.2e5 / 80, friction: 2.4e5 / 80, speed: 5 };
    const [prompt, late, calm, hurried] = [
      walked(crowded("group-crowd-prompt", starts, goals, reached(goals), { latency: { mean: 0.2, spread: 0.05 } }), "team.0"),
      walked(crowded("group-crowd-late", starts, goals, reached(goals), { latency: { mean: 1.5, spread: 0.05 } }), "team.0"),
      walked(crowded("group-crowd-calm", starts, goals, reached(goals), { gait: "run" }), "team.0"),
      walked(crowded("group-crowd-panic", starts, goals, reached(goals), { gait: "run", panic }), "team.0"),
    ];
    playHumanOperand.keeps(
      [
        crowded("group-crowd-pass", starts, goals, reached(goals)),
        crowded("group-crowd-post", [starts[0]!], [goals[0]!], [
          ...reached([goals[0]!]),
          {
            type: "apart",
            a: { type: "root", subject: "team.0" },
            b: { type: "world", point: { x: 0, y: 0, z: 2 } },
            during: { type: "between", from: { type: "film", bound: "start" }, to: { type: "film", bound: "end" } },
            on: "floor",
            minimum: 0.2,
          },
        ], { obstacles: [post] }),
        // The second's own goal lies elsewhere; the set follows the first's.
        crowded("group-crowd-together", pair, [{ x: 0, y: 0, z: 4 }, { x: 3, y: 0, z: 0 }], [
          ...reached([{ x: 0, y: 0, z: 4 }, { x: 0.8, y: 0, z: 4 }]),
        ], { groups: [{ index: 0, members: [0, 1] }] }),
        crowded("group-crowd-overlap", [starts[0]!, { x: 0.1, y: 0, z: 0 }], goals, [
          { type: "refuse", axis: "group.spacing.together", value: "team.0" },
        ], { groups: [{ index: 0, members: [0, 1] }] }),
      ],
      {
        "a longer latency sets a member out later": [
          typeof prompt === "string" || typeof late === "string" ? [prompt, late] : late.departs > prompt.departs,
          true,
        ],
        "a panic arrives no later than a calm crowd": [
          typeof calm === "string" || typeof hurried === "string" ? [calm, hurried] : hurried.arrives <= calm.arrives,
          true,
        ],
      },
    );
  });

  // No service plays a reforming group yet (#5436).
  test("manoeuvre re-forms a two-file line after the word: opens it, kneels the rank its drill or arrival names, wheels it about the named flank and runs it at a run", () => {
    type Manoeuvre = Parameters<typeof AutoMovieMotionHumanGroup.manoeuvre>[1];
    const open: number = 2 * LATERAL;
    const wide: IAutoMovieMotionHumanFormation = {
      ...FORMATION,
      blocks: [{ ...FORMATION.blocks[0]!, layout: { kind: "line", ranks: 1, files: 2, spacing: { lateral: open, depth: 1 } } }],
    };
    // Two ranks of one file: member 0 in the front rank, member 1 in the rear.
    const column: IAutoMovieMotionHumanFormation = {
      ...FORMATION,
      blocks: [{ ...FORMATION.blocks[0]!, layout: { kind: "line", ranks: 2, files: 1, spacing: { lateral: LATERAL, depth: 1 } } }],
    };
    // The same line wheeled a quarter turn toward a flank about that flank's member,
    // which keeps its place: left turns the facing from +Z to +X, right to -X.
    const wheeled = (pivot: "left" | "right"): IAutoMovieMotionHumanFormation => {
      const heading: number = pivot === "left" ? 90 : -90;
      const radians: number = (heading * Math.PI) / 180;
      // The frame's left after the turn, +X before it.
      const left = { x: Math.cos(radians), z: -Math.sin(radians) };
      // File 0 on the left flank, file 1 on the right.
      const flank: number = pivot === "left" ? 1 : -1;
      return {
        ...FORMATION,
        frame: {
          kind: "fixed",
          at: { x: (flank * LATERAL) / 2 - (flank * left.x * LATERAL) / 2, y: 0, z: -(flank * left.z * LATERAL) / 2 },
          heading,
        },
      };
    };
    const reformed = (
      name: string,
      props: Pick<Manoeuvre, "to" | "rule"> & Partial<Pick<Manoeuvre, "gait" | "pivot">>,
      promises: IMotionFeatureCase["promises"],
    ): IMotionFeatureCase => ({
      name,
      // A line block is centred on its files, file 0 on the frame's left (+X facing +Z).
      performers: [
        { subject: "team.0", body: "m-average", at: { x: LATERAL / 2, y: 0, z: 0 } },
        { subject: "team.1", body: "m-average", at: { x: -LATERAL / 2, y: 0, z: 0 } },
      ],
      cues: { word: AutoMovieMotionHumanCue.instants({ instants: [{ label: "march", time: 1 }] }) },
      composition: {
        type: "parallel",
        parts: AutoMovieMotionHumanGroup.manoeuvre(ensemble(2), {
          from: FORMATION,
          on: { of: "word", event: "march" },
          time: 1,
          gait: "walk",
          ...props,
        }).map(({ frame }) => keep(frame, { x: 0, y: 0, z: 0 })),
      },
      promises,
    });
    const spaced = (metres: number, during: IMotionFeatureCase.Span): IMotionFeatureCase["promises"][number] => ({
      type: "apart",
      a: { type: "root", subject: "team.0" },
      b: { type: "root", subject: "team.1" },
      during,
      on: "floor",
      minimum: metres - AutoMovieCoreFilmTolerance.SITE,
      maximum: metres + AutoMovieCoreFilmTolerance.SITE,
    });
    const opened: IMotionFeatureCase["promises"] = [
      spaced(LATERAL, { type: "at", instants: [{ type: "film", bound: "start" }] }),
      spaced(open, END),
    ];
    const ends = (front: "kneeling" | "standing", rear: "kneeling" | "standing"): IMotionFeatureCase["promises"] => [
      { type: "end", subject: "team.0", base: front },
      { type: "end", subject: "team.1", base: rear },
    ];
    const [left, right, walking, running] = [
      reformed("group-manoeuvre-wheel-left", { to: wheeled("left"), rule: "wheel", pivot: "left" }, [spaced(LATERAL, END)]),
      reformed("group-manoeuvre-wheel-right", { to: wheeled("right"), rule: "wheel", pivot: "right" }, [spaced(LATERAL, END)]),
      reformed("group-manoeuvre-walk", { to: wide, rule: "extend" }, opened),
      reformed("group-manoeuvre-run", { to: wide, rule: "extend", gait: "run" }, opened),
    ];
    const travel = (feature: IMotionFeatureCase) => [walked(feature, "team.0"), walked(feature, "team.1")] as const;
    const [[leftPivot, leftOuter], [rightOuter, rightPivot], [walker], [runner]] = [travel(left), travel(right), travel(walking), travel(running)];
    playHumanOperand.keeps(
      [
        walking,
        reformed("group-manoeuvre-steered", { to: wide, rule: { assign: "nearest", path: "steered", order: "farFirst" } }, opened),
        // The square's drill kneels the front rank and stands every other.
        reformed("group-manoeuvre-square", { to: column, rule: "square" }, ends("kneeling", "standing")),
        reformed("group-manoeuvre-rear-kneels", {
          to: column,
          rule: { assign: "order", path: "straight", order: "together", arrive: { rear: "kneel" } },
        }, ends("standing", "kneeling")),
        left,
        right,
        running,
      ],
      {
        "a left wheel goes less far on its left flank than on its right": [
          typeof leftPivot === "string" || typeof leftOuter === "string" ? [leftPivot, leftOuter] : leftPivot.distance < leftOuter.distance,
          true,
        ],
        "a right wheel goes less far on its right flank than on its left": [
          typeof rightPivot === "string" || typeof rightOuter === "string" ? [rightPivot, rightOuter] : rightPivot.distance < rightOuter.distance,
          true,
        ],
        "at a run the line opens sooner than at a walk": [
          typeof walker === "string" || typeof runner === "string" ? [walker, runner] : runner.arrives < walker.arrives,
          true,
        ],
      },
    );
  });

  test("places each member's wave rise, peak and down time from the front, direction, start, speed and width", () => {
    const wave = AutoMovieMotionHumanGroup.wave({
      ensemble: ensemble(2),
      from: { x: 0, y: 0, z: 0 },
      direction: { x: 0, y: 0, z: 1 },
      time: 1,
    });
    assert.deepEqual(wave.map(({ member }) => member), [0, 1]);
    const performance = standPerformance(
      ["team.0", "team.1"],
      { wave: wave.map(({ passing }) => passing) },
    );
    assert.deepEqual(
      [0, 1].map((member) => [
        cueTime(performance, `wave.${member}`, "rise", 0),
        cueTime(performance, `wave.${member}`, "peak", 0),
        cueTime(performance, `wave.${member}`, "down", 0),
      ]),
      [[1, 1.375, 1.75], [1, 1.375, 1.75]],
    );
    const customized = AutoMovieMotionHumanGroup.wave({
      ensemble: ensemble(1),
      from: { x: 0, y: 0, z: 0 },
      direction: { x: 1, y: 0, z: 0 },
      time: 2,
      speed: 2,
      width: 4,
    });
    assert.equal(customized[0]!.passing.speed, 2);
    assert.equal(customized[0]!.passing.width, 4);
    const timed = standPerformance(["team.0"], { wave: [customized[0]!.passing] });
    assert.equal(cueTime(timed, "wave.0", "rise", 0), 2);
    assert.equal(cueTime(timed, "wave.0", "peak", 0), 3);
    assert.equal(cueTime(timed, "wave.0", "down", 0), 4);
  });

  test("places each member's applause pulses in the shared beat, in their own rate or at their start", () => {
    const tracks = AutoMovieMotionHumanGroup.applause({
      ensemble: ensemble(2, "clap"),
      start: 0.5,
      end: 2,
      sync: 0,
    });
    assert.deepEqual(tracks.map(({ member }) => member), [0, 1]);
    const own = standPerformance(
      ["team.0", "team.1"],
      { applause: tracks.map(({ claps }) => claps) },
    );
    const firstZero = cueTime(own, "applause.0", "beat", 0);
    assert.equal(firstZero, 0.5);
    const secondZero = cueTime(own, "applause.0", "beat", 1);
    assert.ok(secondZero > 0.5 && secondZero < 2);
    const periodZero = secondZero - firstZero;
    assert.ok(periodZero >= 1 / 4.4 - 1e-9 && periodZero <= 1 / 3.6 + 1e-9);
    const firstOne = cueTime(own, "applause.1", "beat", 0);
    assert.ok(firstOne >= 0.5 && firstOne < 0.5 + 1 / 3.6 + 1e-9);
    assert.ok(secondZero < 2);
    const shared = standPerformance(
      ["team.0", "team.1"],
      { applause: AutoMovieMotionHumanGroup.applause({
        ensemble: ensemble(2, "clap"),
        start: 0.5,
        end: 2,
        sync: 1,
      }).map(({ claps }) => claps) },
    );
    for (const member of [0, 1] as const) {
      assert.equal(cueTime(shared, `applause.${member}`, "beat", 0), 0.5);
      assert.equal(cueTime(shared, `applause.${member}`, "beat", 1), 1);
      assert.ok(cueTime(shared, `applause.${member}`, "beat", 2) < 2);
    }
  });

  test("assigns the helper and helped roles to each other's partner on one shared action", () => {
    const mutual = AutoMovieMotionHumanGroup.assistedTransfer();
    assert.equal(mutual.name, "assistedTransfer");
    assert.deepEqual([...mutual.roles], ["helper", "helped"]);
    const params = {
      from: { prop: "bed", point: "seat" },
      to: { prop: "chair", point: "seat" },
      clasp: { x: 0, y: 1, z: 0 },
      duration: 0.2,
    };
    const helper = mutual.act("helper", params, { helper: "ada", helped: "ben" });
    assert.equal(helper.name, "assistedTransferBody");
    const helperParams = helper.params as { role: string; partner: string };
    assert.equal(helperParams.role, "helper");
    assert.equal(helperParams.partner, "ben");
    const helped = mutual.act("helped", params, { helper: "ada", helped: "ben" });
    assert.equal(helped.name, "assistedTransferBody");
    const helpedParams = helped.params as { role: string; partner: string };
    assert.equal(helpedParams.role, "helped");
    assert.equal(helpedParams.partner, "ada");
    assert.notEqual(mutual, AutoMovieMotionHumanGroup.assistedTransfer());
  });

  test("prepares the assisted transfer helper on the shared transfer clock", () => {
    const partner = motionActionContext(body, {}, { subject: "partner" });
    const partnerPlan = {
      end: 6,
      events: [],
      contacts: [],
      posture: () => partner.entry.posture,
      base: { kind: "standing" as const },
    };
    const helper = motionActionContext<IAutoMovieMotionHumanAssistedTransfer.IRoleParams>(
      body,
      {
        from: { prop: "bed", point: "seat" },
        to: { prop: "chair", point: "seat" },
        clasp: { x: 0, y: 1, z: 0.4 },
        role: "helper",
        partner: "partner",
        duration: 0.2,
      },
      { partners: [{ subject: "partner", body, plan: partnerPlan }] },
    );
    const preparedHelper = requireMotionValue(AutoMovieMotionHumanGroup.assistedTransferBody(helper));
    assert.ok(Math.abs(preparedHelper.end - 1.4) < 1e-9);
    assert.ok(preparedHelper.events.some(({ name }) => name === "clasped"));
    assert.ok(preparedHelper.contacts.length > 0);
    assert.deepEqual(
      AutoMovieMotionHumanGroup.assistedTransferBody(helper),
      { success: true, value: preparedHelper },
    );
  });

  test("prepares the carried role on the shared bearer clock", () => {
    const partner = motionActionContext(body, {}, { subject: "partner" });
    const partnerPlan = {
      end: 6,
      events: [],
      contacts: [],
      posture: () => partner.entry.posture,
      base: { kind: "standing" as const },
    };
    const borneContext = motionActionContext<IAutoMovieMotionHumanCarried.IBorne>(
      body,
      { partner: "partner", hold: 2, carry: "piggyback" },
      { partners: [{ subject: "partner", body, plan: partnerPlan }] },
    );
    const borne = AutoMovieMotionHumanGroup.borne(borneContext);
    assert.ok(borne.success, borne.success ? "" : JSON.stringify(borne.errors));
    assert.ok(borne.value !== null);
    assert.ok(borne.value!.end > 0);
  });

  test("prepares the bearing role on the shared bearer clock", () => {
    const partner = motionActionContext(body, {}, { subject: "partner" });
    const partnerPlan = {
      end: 6,
      events: [],
      contacts: [],
      posture: () => partner.entry.posture,
      base: { kind: "standing" as const },
    };
    const bearingContext = motionActionContext<IAutoMovieMotionHumanCarried.IBearing>(
      body,
      { of: "partner", hold: 2, carry: "piggyback" },
      { partners: [{ subject: "partner", body, plan: partnerPlan }] },
    );
    const bearing = AutoMovieMotionHumanGroup.bearing(bearingContext);
    assert.ok(bearing.success, bearing.success ? "" : JSON.stringify(bearing.errors));
    assert.ok(bearing.value !== null);
    assert.ok(bearing.value!.end > 0);
  });

  test("reactToCue waits each performer's own simple reaction time to the seen cue before the reaction, so one group staggers", () => {
    const seen = AutoMovieMotionHumanVariation.mechanisms().reaction.seen;
    const reacted = (seed: string) =>
      requireMotionValue(AutoMovieMotionHumanGroup.reactToCue(motionActionContext(body, {
        target: { kind: "point", at: { x: 0, y: 1.6, z: 4 }, frame: "world" },
        reaction: "startle",
      }, { seed })));
    const first = reacted("first");
    // The wait is the measured reaction band, reported with the plan, and
    // no default stands in for it.
    assert.ok(first.variations.some(({ key }) => key === seen.key), JSON.stringify(first.variations.map(({ key }) => key)));
    assert.ok(!first.variations.some(({ key }) => key === "groupReaction.delay"));
    const at = (motion: typeof first): number => motion.events.find(({ name }) => name === "reaction")!.time;
    assert.equal(at(reacted("first")), at(first), "the same performer reacts at the same instant");
    assert.notEqual(at(reacted("second")), at(first), "another performer reacts at an instant of their own");
  });
});
