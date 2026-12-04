import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";

import { humanFixtureBody } from "../../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { standingPerformanceState } from "../../../../../test/src/features/internal/fixtures/standingPerformanceState";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { HumanPerformanceHits } from "./HumanPerformanceHits";
import { findHumanAnchor } from "./findHumanAnchor";
import { findHumanPerson } from "./findHumanPerson";

test("binds each displayed person in constant work and preserves request order", async () => {
  const body = await humanFixtureBody("m-average");
  const subjects: string[] = Array.from(
    { length: 16 },
    (_, index): string => `performer-${index}`,
  );
  let subjectReads: number = 0;
  const performers: IAutoMovieMotionHumanPerformer[] = subjects.map(
    (subject, index): IAutoMovieMotionHumanPerformer => ({
      get subject(): string {
        ++subjectReads;
        return subject;
      },
      body,
      at: { x: index * 2, y: 0, z: 0 },
      yaw: 0,
      proficiency: { type: "level", level: "trained" },
    }),
  );
  const performance: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "display-lookup",
      performers,
      composition: AutoMovieMotionHumanChain.subject(subjects[0]!).play({
        name: "stand",
        template: AutoMovieMotionHumanEveryday.stand,
        params: { hold: 1, sway: 0 },
      }).node,
    });
  const reversed: string[] = [...subjects].reverse();
  subjectReads = 0;
  const bound = performance.frame({
    people: [
      ...reversed.map((subject) => ({ subject, pose: true as const })),
      { subject: reversed[0]!, bones: ["head"] },
    ],
  });
  assert.ok(bound.success);
  assert.ok(subjectReads <= 2 * subjects.length, `${subjectReads} subject reads`);
  const frame = bound.value(0.5);
  assert.deepEqual(
    frame.people.map(({ subject }) => subject),
    [...reversed, reversed[0]],
  );
  assert.ok(frame.people[0]!.pose);
  assert.ok(frame.people[0]!.bones?.some((bone) => bone?.bone === "head"));
  assert.equal(frame.people[0], frame.people.at(-1));
});

test("keeps the first prop position and resolves the last declaration", async () => {
  const body = await humanFixtureBody("m-average");
  function prop(subject: string, x: number): IAutoMovieMotionHumanProp {
    return {
      subject,
      frame: { position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      points: {},
    };
  }
  const performance: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "prop-lookup",
      performers: [
        {
          subject: "actor",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [prop("tray", 1), prop("cup", 2), prop("tray", 3)],
      composition: AutoMovieMotionHumanChain.subject("actor").play({
        name: "stand",
        template: AutoMovieMotionHumanEveryday.stand,
        params: { hold: 1, sway: 0 },
      }).node,
    });
  const bound = performance.frame({
    props: [
      { subject: "cup", frame: true },
      { subject: "tray", frame: true },
    ],
  });
  assert.ok(bound.success);
  assert.deepEqual(
    bound.value(0.5).props.map(({ frame }) => frame?.position.x),
    [2, 3],
  );
  const refusal = performance.frame({ props: [{ subject: "saucer" }] });
  assert.ok(!refusal.success);
  assert.equal(refusal.value, "saucer");
  assert.deepEqual(refusal.feasible, {
    kind: "alternatives",
    values: ["tray", "cup"],
  });
});

test("does not prepare human hit geometry when no sources resolve a hit", async () => {
  const { state } = await standingPerformanceState();
  const person: IAutoMovieMotionHumanPerformanceState["people"][number] = state.people[0]!;
  const { body } = person.performer;
  let regionReads: number = 0;
  const withoutSources: IAutoMovieMotionHumanPerformanceState = {
    ...state,
    people: [
      {
        ...person,
        performer: {
          ...person.performer,
          body: {
            ...body,
            surfaces: {
              ...body.surfaces,
              get regions(): typeof body.surfaces.regions {
                ++regionReads;
                return body.surfaces.regions;
              },
            },
          },
        },
      },
    ],
  };
  assert.deepEqual(HumanPerformanceHits.solve(withoutSources), []);
  assert.equal(regionReads, 0);
});

test("resolves the collections supplied by a structural performance view", async () => {
  const { state } = await standingPerformanceState();
  const person: IAutoMovieMotionHumanPerformanceState["people"][number] = state.people[0]!;
  const wave: IAutoMovieMotionHumanPerformanceState.IPlacedSubject = {
    ...person.segments[0]!,
    id: "wave",
    subject: "actor",
  };
  const latest: typeof wave = { ...wave, offset: 1 };
  const guest: typeof person = {
    ...person,
    performer: { ...person.performer, subject: "guest" },
  };
  const view: IAutoMovieMotionHumanPerformanceState = {
    ...state,
    anchors: [wave, latest],
    people: [guest],
  };
  assert.equal(findHumanAnchor(view, "wave"), latest);
  assert.equal(findHumanPerson(view, "guest"), guest);
  assert.equal(findHumanPerson(view, "actor"), undefined);
});
