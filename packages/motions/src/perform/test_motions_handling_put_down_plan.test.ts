import { AutoMovieArchetypeBox } from "@automovie/archetypes";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanSegment,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanHandling,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

const MARK: IAutoMovieVector3 = { x: 0.32, y: 0.86, z: 0.37 };
/**
 * Pin the left-hand carton's placement, release and available cuts.
 *
 * Scenarios:
 *
 * 1. The grip ends at placement and the fingers finish opening 0.2 s later.
 * 2. Standing and walking become available at release.
 * 3. The carton rests within 10 mm of its mark at placement, release and end.
 */
export async function test_motions_handling_put_down_plan(): Promise<void> {
  const performance: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "initial-hold",
      performers: [
        {
          subject: "mover",
          body: await humanFixtureBody("m-average"),
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [
        {
          ...AutoMovieMotionHumanObject.prop(
            "carton",
            AutoMovieArchetypeBox.create({
              width: 0.43,
              height: 0.33,
              depth: 0.36,
              sideHandles: true,
            }),
            { at: { x: 0, y: 0.8, z: 0.45 }, yaw: 0 },
          ),
          held: { subject: "mover", side: "left", site: "left" },
        },
      ],
      composition: AutoMovieMotionHumanChain.subject("mover").play(
        AutoMovieMotionHumanHandling.putDownPlaying({
          type: "world",
          prop: "carton",
          hand: "left",
          to: MARK,
        }),
      ).node,
    });
  const { motion, offset }: IAutoMovieMotionHumanSegment =
    performance.segments("mover")[0]!;
  TestValidator.equals("decisive placement", motion.decisive, "placed");
  TestValidator.equals(
    "set-down events in order",
    motion.events.map((event) => event.name),
    ["placed", "release"],
  );
  const placed: number = motion.events[0]!.time;
  const release: number = motion.events[1]!.time;
  const grip: IAutoMovieMotionHumanPreparedContact | undefined =
    motion.contacts.find(
      (contact) =>
        contact.kind === "grip" &&
        contact.part === "leftHand" &&
        contact.support.kind === "prop" &&
        contact.support.subject === "carton",
    );
  TestValidator.predicate(
    "the grip lasts from entry to placement",
    grip !== undefined &&
      nclose(grip.start, 0, CLOCK_ERROR) &&
      nclose(grip.end * motion.end, placed, CLOCK_ERROR) &&
      motion.holds.length === 0,
  );
  TestValidator.predicate(
    "placement and opening precede the hand's return",
    placed > 0 &&
      nclose(release - placed, 0.2, CLOCK_ERROR) &&
      release < motion.end,
  );
  TestValidator.predicate(
    "the set-down reports its provisional setback and opening time",
    motion.defaults.some(
      (use) =>
        use.key === "place.setback" &&
        typeof use.value === "number" &&
        nclose(use.value, 0.05, CLOCK_ERROR),
    ) &&
      motion.defaults.some(
        (use) =>
          use.key === "grip.open" &&
          typeof use.value === "number" &&
          nclose(use.value, 0.2, CLOCK_ERROR),
      ),
  );
  const rows = [
    {
      window: { start: "release", end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: 0.3,
    },
  ] as const;
  TestValidator.equals("cuts after release", motion.interrupts, {
    stand: rows,
    walk: rows,
  });
  const carton: ReturnType<AutoMovieMotionHumanPerformance["prop"]> =
    performance.prop("carton");
  for (const time of [placed, motion.end, release, placed])
    TestValidator.predicate(
      `the carton rests within 10 mm of its mark at ${time} s`,
      AutoMovieEngineVector3.distance(carton(offset + time).position, MARK) <=
        REST_ERROR,
    );
}
const CLOCK_ERROR: number = 1e-9;

const REST_ERROR: number = 0.01;
