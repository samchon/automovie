import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanVerdicts,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanVerdictInspection,
  AutoMovieMotionHumanVerdicts,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { syntheticHumanPlan } from "../../internal/synthetic/syntheticHumanPlan";

/** The lead-in's step, metres: the worse of the two. */
const LEAD: number = 0.2;

/** The shown step, metres. */
const SHOWN: number = 0.05;

/** The performance second the film's first frame shows. */
const START: number = 1;

/**
 * A film that opens on its performance after a lead-in is judged on the frames
 * it shows, on its own clock: the verdicts read over the window from the
 * performance second its first frame shows (`AutoMovieMotionHumanVerdicts.read`
 * with a span, as `AutoMovieMotionHumanVerdictInspection.read` reads a source
 * with `start`), and the inspection reports each reading less that second
 * (`fromReport`'s `start`).
 *
 * The average man holds a quiet stance for 2 s, displayed stepping 0.2 m along
 * +X at 0.4 s, in the lead-in, and 0.05 m more at 1.4 s, shown; the film
 * starts at performance second 1.
 *
 * 1. Read whole, the `jump` finding is the lead-in's 0.2 m step, between the grid
 *    instant before 0.4 s and 0.4 s.
 * 2. Read from second 1, the `jump` finding is the shown 0.05 m step, which the
 *    worse lead-in step no longer hides, at film second 0.4 (performance 1.4),
 *    between the grid instant before it and it, in its seconds measurement and
 *    its message.
 */
export async function test_motions_audit_human_verdict_inspection_window(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const plan: IAutoMovieMotionHumanActionPlan = syntheticHumanPlan({
    duration: 2,
    posture: context.entry.posture,
    contacts: [
      {
        part: "leftFoot",
        kind: "plant",
        support: { kind: "ground" },
        from: 0,
        to: 2,
      },
      {
        part: "rightFoot",
        kind: "plant",
        support: { kind: "ground" },
        from: 0,
        to: 2,
      },
    ],
  });
  const still: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = poseBones(
    body,
    context.entry.pose,
  );
  function shift(seconds: number): IAutoMovieVector3 {
    return {
      x: (seconds >= 0.4 ? LEAD : 0) + (seconds >= 1.4 ? SHOWN : 0),
      y: 0,
      z: 0,
    };
  }
  const performance: IAutoMovieMotionHumanVerdicts.IPerformance = {
    duration: 2,
    performers: [{ subject: "a", body }],
    pose: () => context.entry.pose,
    bones: (_subject: string, seconds: number) =>
      new Map(
        [...still].map(
          ([name, bone]: [AutoMovieHumanoidBone, IAutoMovieResolvedBone]): [
            AutoMovieHumanoidBone,
            IAutoMovieResolvedBone,
          ] => [
            name,
            {
              ...bone,
              worldPosition: AutoMovieEngineVector3.add(
                bone.worldPosition,
                shift(seconds),
              ),
            },
          ],
        ),
      ),
    prop: () => {
      throw new Error("No props");
    },
    flights: () => [],
    segments: () => [
      {
        id: "stand",
        index: 0,
        name: "stand",
        start: 0,
        entryTime: 0,
        end: 2,
        params: {},
        plan,
        law: {},
      },
    ],
  };
  const performers: IAutoMovieMotionHumanVerdicts.IPerformer[] = [
    { subject: "a", path: "film.performers[0]", airborne: false },
  ];
  function jump(
    packet: ReturnType<typeof AutoMovieMotionHumanVerdictInspection.fromReport>,
  ): IAutoMovieInspectionDiagnostics.IFinding {
    return packet.findings.find(
      (f: IAutoMovieInspectionDiagnostics.IFinding): boolean =>
        f.check === "human-jump",
    )!;
  }
  function measured(
    found: IAutoMovieInspectionDiagnostics.IFinding,
    name: string,
  ): number {
    return found.witness.measurements!.find(
      (m: IAutoMovieInspectionDiagnostics.IMeasurement): boolean =>
        m.name === name,
    )!.value as number;
  }

  // 1. Read whole.
  const whole: IAutoMovieInspectionDiagnostics.IFinding = jump(
    AutoMovieMotionHumanVerdictInspection.fromReport(
      AutoMovieMotionHumanVerdicts.read(performance, 24),
      performers,
    ),
  );
  TestValidator.predicate(
    `read whole, the lead-in's step (${measured(whole, "jump")} m at ${measured(whole, "seconds")} s)`,
    nclose(measured(whole, "jump"), LEAD, 1e-6) &&
      measured(whole, "seconds") > 0.4 - 1 / 24 &&
      measured(whole, "seconds") <= 0.4,
  );

  // 2. Read from the film's first frame.
  const shown: IAutoMovieInspectionDiagnostics.IFinding = jump(
    AutoMovieMotionHumanVerdictInspection.fromReport(
      AutoMovieMotionHumanVerdicts.read(performance, 24, {
        from: START,
        to: 2,
      }),
      performers,
      START,
    ),
  );
  const seconds: number = measured(shown, "seconds");
  TestValidator.predicate(
    `read from second 1, the shown step on the film's clock (${measured(shown, "jump")} m at ${seconds} s)`,
    nclose(measured(shown, "jump"), SHOWN, 1e-6) &&
      seconds > 0.4 - 1 / 24 &&
      seconds <= 0.4 &&
      shown.message.includes(`at ${seconds.toFixed(3)} s`),
  );
}
