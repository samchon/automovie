import { AutoMovieArchetypeHoseLine } from "@automovie/archetypes";
import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFirefight,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { hoseLine } from "../../../../../packages/motions/src/tasks/internal/hoseLine";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * A hose team member works a charged line: the operator opens the bail with the
 * free hand and sweeps the stream, the backup grips the line with both hands
 * without carrying it.
 *
 * On an m-average performer and the stock hose line (its `nozzle` grip, stream
 * `tip`, `bail` hinge with its `bailTip`, and `backup` grip):
 *
 * 1. Two sweeps last the 0.6 s set, two 1.2 s sweeps and the 0.6 s shut-off, 3.6 s
 *    in all, with `strokeStart` at 0.6 s and `strokeEnd` at 3 s.
 * 2. The operator keeps the line in the holding hand after the act and drives the
 *    bail through its declared travel by `strokeStart`.
 * 3. The backup grips the line with both hands from `strokeStart` to `strokeEnd`
 *    and keeps neither hand on it after the act.
 * 4. The same operator plan twice gives the same samples.
 * 5. An operator without a target refuses on `target`; no sweeps refuse on
 *    `sweeps`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name each role's timing, holds, drive and refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Plans both roles of the law on a stored body and reads the plan's events, holds, drives and contact windows.
 * @evidence contracts/development/testing.md#independent-expectations 0.6 + 2 x 1.2 + 0.6 is 3.6 s; the bail's drive ends at its declared travel from rest.
 */
export async function test_motions_tasks_hose_line(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const target: IAutoMovieMotionHumanFirefight.IHoseLine["target"] = {
    kind: "point",
    at: { x: 0, y: 0, z: 6 },
    frame: "world",
  };
  const operator: IAutoMovieMotionHumanActionPlan = hoseLine.plan(
    nozzleContext(body, {
      prop: "hose",
      role: "nozzle",
      grip: "nozzle",
      target,
      sweeps: 2,
    }),
  );
  TestValidator.predicate("lasts 3.6 s", nclose(operator.duration, 3.6, 1e-9));
  TestValidator.predicate(
    "the stream opens at 0.6 s and shuts at 3 s",
    nclose(second(operator, "strokeStart"), 0.6, 1e-9) &&
      nclose(second(operator, "strokeEnd"), 3, 1e-9),
  );
  TestValidator.predicate(
    "keeps the line",
    (operator.holds ?? []).some((h) => h.prop === "hose" && h.side === "right"),
  );
  const bail = (operator.drives ?? []).find(
    (d) => d.prop === "hose" && d.articulation === "bail",
  );
  TestValidator.predicate(
    "opens the bail by strokeStart",
    bail !== undefined &&
      nclose(
        bail.travel(second(operator, "strokeStart")),
        LINE.affordance("bail").travel ?? Number.NaN,
        1e-9,
      ),
  );
  const again: IAutoMovieMotionHumanActionPlan = hoseLine.plan(
    nozzleContext(body, {
      prop: "hose",
      role: "nozzle",
      grip: "nozzle",
      target,
      sweeps: 2,
    }),
  );
  const samples = (p: IAutoMovieMotionHumanActionPlan): string =>
    JSON.stringify([0, 1, 2, 3].map((s: number) => p.posture(s)));
  TestValidator.equals("deterministic", samples(again), samples(operator));

  const backup: IAutoMovieMotionHumanActionPlan = hoseLine.plan(
    motionActionContext(
      body,
      { prop: "hose", role: "backup", grip: "backup", sweeps: 2 },
      { props: [hose()] },
    ),
  );
  const grips: IAutoMovieMotionHumanContactWindow[] = backup.contacts.filter(
    (c: IAutoMovieMotionHumanContactWindow): boolean =>
      c.kind === "grip" &&
      c.support.kind === "prop" &&
      c.support.subject === "hose",
  );
  TestValidator.predicate(
    "both backup hands grip from strokeStart to strokeEnd",
    ["leftHand", "rightHand"].every((part: string): boolean =>
      grips.some(
        (c: IAutoMovieMotionHumanContactWindow): boolean =>
          c.part === part &&
          nclose(c.from * backup.duration, 0.6, 1e-9) &&
          nclose(c.to * backup.duration, 3, 1e-9),
      ),
    ),
  );
  TestValidator.predicate(
    "the backup carries nothing away",
    (backup.holds ?? []).every((h) => h.prop !== "hose"),
  );
  TestValidator.predicate(
    "one member occupies the handle with both hands",
    backup.claims?.filter((c) => c.entity === "hose" && c.site === "backup")
      .length === 1,
  );

  TestValidator.equals(
    "no target refuses",
    refusal(() =>
      hoseLine.plan(
        nozzleContext(body, { prop: "hose", role: "nozzle", grip: "nozzle" }),
      ),
    ),
    "target",
  );
  TestValidator.equals(
    "no sweeps refuse",
    refusal(() =>
      hoseLine.plan(
        nozzleContext(body, {
          prop: "hose",
          role: "nozzle",
          grip: "nozzle",
          target,
          sweeps: 0,
        }),
      ),
    ),
    "sweeps",
  );
}

/*
 * An operator holding the line by its nozzle in the right hand.
 */
function nozzleContext(
  body: IAutoMovieMotionHumanBody,
  params: IAutoMovieMotionHumanFirefight.IHoseLine,
): IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFirefight.IHoseLine> {
  const standing: IAutoMovieMotionHumanPosture = motionActionContext(body, {})
    .entry.posture;
  const posture: IAutoMovieMotionHumanPosture = {
    ...standing,
    limbs: {
      ...standing.limbs,
      rightArm: {
        point: { x: -0.07, y: 1.08, z: 0.26 },
        bend: { x: -0.35, y: 0.95, z: 0.06 },
      },
    },
  };
  const wrist: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
    motionActionContext(body, {}, { posture }),
    { target: { type: "link", link: "rightHand" }, seconds: 0 },
  );
  return motionActionContext(body, params, {
    posture,
    props: [hose()],
    holds: { right: "hose" },
    carried: { right: nozzleInHand(wrist) },
  });
}

/*
 * A plan event's second.
 */
function second(plan: IAutoMovieMotionHumanActionPlan, name: string): number {
  const event: IAutoMovieMotionEvent | undefined = plan.events.find(
    (e: IAutoMovieMotionEvent): boolean => e.name === name,
  );
  if (event === undefined) throw new Error(`The plan names no ${name}`);
  return event.share * plan.duration;
}

/*
 * The axis a plan refuses on, or none when it plans.
 */
function refusal(run: () => unknown): string | undefined {
  try {
    run();
  } catch (error) {
    if (error instanceof AutoMovieMotionHumanRefusal) return error.axis;
    throw error;
  }
  return undefined;
}

/*
 * The stock charged hose line.
 */
const LINE: ReturnType<typeof AutoMovieArchetypeHoseLine.create> =
  AutoMovieArchetypeHoseLine.create();

/*
 * Where a site of the line lies in the line's own frame.
 */
function local(id: AutoMovieArchetypeHoseLine.Affordance): IAutoMovieVector3 {
  return LINE.affordance(id).frame.translation;
}

/*
 * The hose line laid along +Z with its backup grip centred at waist height.
 */
function hose(): IAutoMovieMotionHumanProp {
  const backup: IAutoMovieVector3 = local("backup");
  return AutoMovieMotionHumanObject.prop("hose", LINE, {
    at: { x: -backup.x, y: 1 - backup.y, z: 0.34 - backup.z },
    yaw: 0,
  });
}

/*
 * The hose points ahead, with its nozzle at the wrist in front of the waist.
 */
function nozzleInHand(
  wrist: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  const inverse: IAutoMovieRigidTransform["rotation"] =
    AutoMovieEngineQuaternion.inverse(wrist.rotation);
  return {
    position: AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.scale(local("nozzle"), -1),
    ),
    rotation: inverse,
  };
}
