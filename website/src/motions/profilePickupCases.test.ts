import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { PlaygroundPerformance } from "@automovie/gallery/compute";
import type {
  IAutoMovieDeclaration,
  IAutoMovieHumanInput,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieSceneCollision,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { profileFixtures } from "../../build/profileFixtures";
import { profileHumanPlans } from "../../build/profile-human";

/** A whole profile case compiles and poses before it is read. */
const PLAY: number = 600_000;

/** The samples a second each window is read at. */
const RATE: number = 240;

/** The arm's parts, either side. */
const ARM: RegExp = /^(left|right)(UpperArm|LowerArm|Hand|Thumb|Index|Middle|Ring|Little)/u;

/**
 * The profile cases whose props are taken up by the performer's own pickups
 * before the measured action, read on the inputs the profile measures.
 *
 * Scenarios:
 *
 * 1. Coat a partner, put on a helmet and sweep: no arm passes into the body
 *    while the props are taken up, by the compiler's tangle verdict at every
 *    sample; a hand moved into the chest must fail the same collision check.
 * 2. The jump shot and the layup: the shooter takes the ball up from the
 *    stand and the replanned approach plays; the ball leaves the hand at the
 *    shot's `release` and its flight passes through the authored target, the
 *    zero-scatter launch the shot promises. A target a metre aside must fail.
 */
describe("profile pickups before the measured action", () => {
  const plans = profileHumanPlans();
  for (const name of ["coatPartner", "dressHelmet", "sweep"])
    test(`${name}: no arm passes into the body while the props are taken up`, { timeout: PLAY }, () => {
      const plan = plans.get(name);
      assert.ok(plan?.perform, `${name} is a staged profile case`);
      const performed = plan.perform();
      clear(performed.source, performed.roots, "a");
    });

  const fixtures = profileFixtures();
  for (const name of ["jumpShot", "layup"])
    test(`${name}: the shooter takes the ball up and launches it through the target`, { timeout: PLAY }, () => {
      const composition = fixtures.get(name);
      assert.ok(composition, `${name} is a profile fixture`);
      const built = PlaygroundPerformance.prepare(composition);
      assert.ok(built.success, built.success ? undefined : JSON.stringify(built.errors));
      const { performance, source, models } = built.value;
      clear(
        source,
        [...models.values()].map((model) => model.declaration),
        "a",
      );
      const shot = performance.actions.find(
        ({ performer, program }) => performer === "a" && program === name,
      );
      assert.ok(shot, `${name} is performed`);
      const target = (composition.performers[0]!.actions.find((action) => action.name === name)!.params as {
        at: IAutoMovieVector3;
      }).at;
      const release: number = cue(shot, "release");
      const end: number = performance.interval.end;
      const path: IAutoMovieVector3[] = [];
      for (let t: number = release; t <= end; t += 1 / RATE)
        path.push(propPosition(performance, "ball", t));
      path.push(propPosition(performance, "ball", end));
      const miss: number = closest(path, target);
      assert.ok(
        miss <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        `the ball passes ${miss} m from the target`,
      );
      assert.ok(
        closest(path, { ...target, x: target.x + 1 }) > AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        "a target a metre aside is read as missed",
      );
    });
});

/** Check that no arm passes into the body during a performer's pickups. */
function clear(
  source: IAutoMovieMotionPerformance,
  roots: readonly IAutoMovieDeclaration[],
  subject: string,
): void {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const submitted = compiler.replace(roots);
    assert.ok(submitted.success, submitted.success ? undefined : JSON.stringify(submitted.errors));
    const people: string[] = source.performers.map(({ id }) => id);
    const prepared = compiler.motion.author.prepare(source, {
      keypoints: people,
      shapes: people,
    });
    assert.ok(prepared.success, prepared.success ? undefined : JSON.stringify(prepared.errors));
    const performance: IAutoMoviePerformanceReader = prepared.value;
    const entries: IAutoMoviePerformanceReader.IAction[] = performance.actions.filter(
      ({ performer, program }) => performer === subject && program === "pickUp",
    );
    assert.ok(entries.length > 0, `${subject} takes something up`);
    const rate = { numerator: RATE, denominator: 1 } as const;
    for (const entry of entries) {
      const report = compiler.motion.audit.humanVerdicts(performance, rate, entry.interval);
      assert.ok(report.success, report.success ? undefined : JSON.stringify(report.errors));
      const tangleError = report.value.errors?.find((error) => error.axis === "tangle");
      assert.equal(tangleError, undefined, tangleError?.reason);
      for (const finding of report.value.findings)
        if (
          finding.check === "tangle" &&
          finding.subject === subject &&
          finding.where.split("/").some((bone: string): boolean => ARM.test(bone))
        )
          assert.ok(
            finding.value <= AutoMovieGeometryFilmToleranceOperations.FILM_SELF,
            `${finding.where} by ${finding.value} m at ${finding.time} s`,
          );
    }

    // Negative control: moving either hand to the chest's origin must register
    // penetration beyond the self-contact tolerance through the compiler.
    const actor = source.performers.find(({ id }) => id === subject);
    assert.ok(actor && actor.source.type === "spawn" && typeof actor.source.subject !== "string" && actor.source.subject.type === "human");
    const human: IAutoMovieHumanInput = actor.source.subject;
    const solids = compiler.model.product(human, { type: "solids" });
    assert.ok(solids.success, solids.success ? undefined : JSON.stringify(solids.errors));
    const gripTime: number = cue(entries[0]!, "gripClosed");
    const sample = performance.read({ filmSecond: gripTime });
    assert.ok(sample.success, sample.success ? undefined : JSON.stringify(sample.errors));
    const posed = sample.value.performers.find(({ id }) => id === subject);
    assert.ok(posed, `${subject} is sampled at gripClosed`);
    const chest: IAutoMovieRigidTransform = jointFrame(posed, "chest");
    const chestShapes: readonly IAutoMoviePhysicalShape[] = solids.value.chest ?? [];
    assert.ok(chestShapes.length > 0, "chest has physical shapes");
    for (const side of ["left", "right"] as const) {
      const handBone: "leftHand" | "rightHand" = `${side}Hand`;
      const handPose: IAutoMovieRigidTransform = jointFrame(posed, handBone);
      const handShapes: readonly IAutoMoviePhysicalShape[] = solids.value[handBone] ?? [];
      assert.ok(handShapes.length > 0, `${handBone} has physical shapes`);
      const parts: IAutoMovieSceneCollision.IPart[] = [
        ...chestShapes.map((shape: IAutoMoviePhysicalShape, index: number): IAutoMovieSceneCollision.IPart => ({
          id: `chest/${index}`,
          geometry: {
            kind: "shape",
            basis: "displayed",
            collider: { body: subject, bone: "chest", shape, pose: chest },
          },
        })),
        ...handShapes.map((shape: IAutoMoviePhysicalShape, index: number): IAutoMovieSceneCollision.IPart => ({
          id: `${handBone}/${index}`,
          geometry: {
            kind: "shape",
            basis: "displayed",
            collider: {
              body: subject,
              bone: handBone,
              shape,
              pose: { position: chest.position, rotation: handPose.rotation },
            },
          },
        })),
      ];
      const inspected = compiler.motion.audit.inspection.scene({
        parts,
        seconds: gripTime,
        maxComparisons: 256,
      });
      assert.ok(
        inspected.findings.some(
          ({ first, second, separation }) =>
            separation !== null &&
            -separation > AutoMovieGeometryFilmToleranceOperations.FILM_SELF &&
            ((first.startsWith("chest/") && second.startsWith(`${handBone}/`)) ||
              (second.startsWith("chest/") && first.startsWith(`${handBone}/`))),
        ),
        `the collision inspection sees the ${side} hand in the chest`,
      );
    }
  } finally {
    compiler.close();
  }
}

/** Read a posed performer's world joint frame from a keypoint sample. */
function jointFrame(
  performer: IAutoMoviePerformanceReader.ISubject,
  bone: string,
): IAutoMovieRigidTransform {
  const frame = performer.frames.find(
    (entry) => entry.type === "joint" && entry.performer === performer.id && entry.path.length === 1 && entry.path[0] === bone,
  );
  assert.ok(frame, `${performer.id} supplies joint frame ${bone}`);
  return { position: frame.world.translation, rotation: frame.world.rotation };
}

/** Read a prop's world centre position at one film second. */
function propPosition(
  performance: IAutoMoviePerformanceReader,
  subject: string,
  filmSecond: number,
): IAutoMovieVector3 {
  const reading = performance.prop(subject, { filmSecond }, "grip");
  assert.ok(reading.success, reading.success ? undefined : JSON.stringify(reading.errors));
  return reading.value.position;
}

/** The film second of an action's named event. */
function cue(action: IAutoMoviePerformanceReader.IAction, name: string): number {
  const event = action.events.find((candidate) => candidate.name === name);
  assert.ok(event, `${action.action} supplies ${name}`);
  return event.filmSecond;
}

/** The least distance from a point to a sampled path, between samples too. */
function closest(path: readonly IAutoMovieVector3[], point: IAutoMovieVector3): number {
  let least: number = Infinity;
  for (let i: number = 1; i < path.length; ++i) {
    const a: IAutoMovieVector3 = path[i - 1]!;
    const chord: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(path[i]!, a);
    const span: number = AutoMovieGeometryVector3.dot(chord, chord);
    const share: number = span === 0
      ? 0
      : Math.min(1, Math.max(0, AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.subtract(point, a), chord) / span));
    const foot: IAutoMovieVector3 = AutoMovieGeometryVector3.add(a, AutoMovieGeometryVector3.scale(chord, share));
    least = Math.min(least, AutoMovieGeometryVector3.distance(foot, point));
  }
  return least;
}
