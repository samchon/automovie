import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieArchetypeRacket,
  AutoMovieArchetypeSphericalBall,
} from "@automovie/archetypes";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanAthletics,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanForehand,
  IAutoMovieMotionHumanKickBall,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanRacket,
  IAutoMovieMotionManner,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanBody,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanSport,
} from "../index";
import { prepareHumanFootOffset } from "../internal/jump/prepareHumanFootOffset";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../internal/test/motions/motionActionContext";

describe("AutoMovieMotionHumanSport", () => {
  let body: Promise<IAutoMovieMotionHumanBody> | undefined;
  function fixture(): Promise<IAutoMovieMotionHumanBody> {
    return (body ??= humanFixtureBody("m-average"));
  }

  test("refuses a racket position that has no law, naming the kind", async () => {
    const performer: IAutoMovieMotionHumanBody = await fixture();
    for (const kind of ["readyPosition", "splitStep", "golfAddress"] as const)
      assert.throws(
        () =>
          AutoMovieMotionHumanSport.racket(
            motionActionContext<IAutoMovieMotionHumanRacket.IParams>(
              performer,
              { kind },
            ),
          ),
        (error: unknown) =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "parameter" &&
          error.axis === "kind",
      );
  });

  test("kicks a lying ball on the authored phases around the cited swing and refuses each documented input", async () => {
    const performer: IAutoMovieMotionHumanBody = await fixture();
    const model = AutoMovieArchetypeSphericalBall.create({
      id: "ball",
      kind: "football",
    });
    const [shape] = model.shapes();
    if (shape?.kind !== "sphere") throw new Error("Expected a football sphere");
    const foot: IAutoMovieVector3 =
      performer.rest[AutoMovieEngineBoneIndex.rightFoot]!;
    const toe: number =
      foot.z + prepareHumanFootOffset(performer, "right", "toe")().z;
    const centre: IAutoMovieVector3 = {
      x: foot.x,
      y: shape.radius,
      z: toe + 0.15 + shape.radius,
    };
    const ball: IAutoMovieMotionHumanProp = {
      subject: "ball",
      frame: {
        position: AutoMovieEngineVector3.subtract(
          centre,
          shape.transform.position,
        ),
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      points: {},
      affordances: model.affordances,
      shapes: model.shapes(),
      body: model.body,
    };
    const kick = (
      params: Partial<IAutoMovieMotionHumanKickBall.IParams>,
      props: readonly IAutoMovieMotionHumanProp[] = [ball],
    ): IAutoMovieMotionHumanPrepared =>
      AutoMovieMotionHumanSport.kickBall(
        motionActionContext<IAutoMovieMotionHumanKickBall.IParams>(
          performer,
          {
            ball: "ball",
            backswing: 0.3,
            followThrough: 0.15,
            recovery: 0.45,
            ...params,
          },
          { props },
        ),
      );
    // Timing: the authored backswing, the cited 0.1 s swing (Wesson 2002),
    // the authored follow-through and return.
    const prepared: IAutoMovieMotionHumanPrepared = kick({ speed: 20 });
    const beats: [string, number][] = [
      ["ready", 0],
      ["strokeStart", 0.3],
      ["stroke", 0.4],
      ["strokeEnd", 0.55],
      ["relax", 1],
    ];
    for (const [name, time] of beats) {
      const event = prepared.events.find(
        (candidate) => candidate.name === name,
      );
      assert.ok(event !== undefined, `event ${name}`);
      assert.ok(Math.abs(event.time - time) < 1e-9, `${name} at ${time} s`);
    }
    assert.ok(Math.abs(prepared.end - 1) < 1e-9);
    assert.equal(prepared.decisive, "stroke");

    const refused = (
      params: Partial<IAutoMovieMotionHumanKickBall.IParams>,
      kind: string,
      axis: string,
      props?: readonly IAutoMovieMotionHumanProp[],
    ): void =>
      assert.throws(
        () => kick(params, props),
        (error: unknown) =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === kind &&
          error.axis === axis,
        `${kind} on ${axis}`,
      );
    // Each refusal beside an admitted neighbour.
    for (const axis of ["backswing", "followThrough", "recovery"] as const) {
      refused({ [axis]: 0 }, "parameter", axis);
      assert.ok(kick({ [axis]: 0.05 }).end > 0, `${axis} admitted`);
    }
    refused({ speed: 0 }, "parameter", "speed");
    assert.ok(kick({ speed: 0.5 }).end > 0, "a slow launch admitted");
    refused({ lift: 1 }, "parameter", "lift");
    refused({ speed: 10, lift: -0.1 }, "parameter", "lift");
    assert.ok(kick({ speed: 10, lift: 0 }).end > 0, "a level launch admitted");
    refused({}, "affordance", "ball", [{ ...ball, shapes: [] }]);
    refused(
      {
        target: {
          kind: "point",
          frame: "world",
          at: { x: centre.x, y: 0, z: centre.z },
        },
      },
      "parameter",
      "target",
    );
  });

  /**
   * A forehand meets the ball at the authored second around the cited swing,
   * returns it along the level line to the target, and refuses each
   * documented input.
   *
   * Scenarios:
   *
   * 1. A held tennis racket and a tennis ball before the racket side: the
   *    backswing fills the time to the 0.26 s swing, the contact falls on the
   *    authored `impact` second, the swing runs on 0.065 s (Landlinger et al.
   *    2010) and the authored return follows.
   * 2. With `speed`, the ball leaves at the contact second along the level
   *    line toward the target at that speed.
   * 3. Each refusal beside an admitted neighbour: an `impact` at the swing's
   *    length, a zero `recovery` or `speed`, a lift without speed, a ball
   *    without a sphere and a racket the hand does not hold.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the clock, the launch and each refusal's axis.
   * @evidence contracts/development/testing.md#behavioral-verification The public template is prepared on an in-memory standing entry holding the racket, and its events and launch are read.
   * @evidence contracts/development/testing.md#independent-expectations The beats are the cited swing's and the authored lengths, and the launch heading is computed in the test from the ball and the target.
   */
  test("returns a live ball with the held racket at the authored second around the cited swing", async () => {
    const performer: IAutoMovieMotionHumanBody = await fixture();
    const identity = { x: 0, y: 0, z: 0, w: 1 };
    const ballModel = AutoMovieArchetypeSphericalBall.create({
      id: "ball",
      kind: "tennis",
    });
    const [shape] = ballModel.shapes();
    if (shape?.kind !== "sphere") throw new Error("Expected a tennis ball sphere");
    // Before the right side at the hips' height, within the arm and racket.
    const centre: IAutoMovieVector3 = { x: -0.75, y: 1, z: 0.45 };
    const ball: IAutoMovieMotionHumanProp = {
      subject: "ball",
      frame: {
        position: AutoMovieEngineVector3.subtract(centre, shape.transform.position),
        rotation: identity,
      },
      points: {},
      affordances: ballModel.affordances,
      shapes: ballModel.shapes(),
      body: ballModel.body,
    };
    const racketModel = AutoMovieArchetypeRacket.create({
      id: "racket",
      kind: "tennis",
    });
    const racket: IAutoMovieMotionHumanProp = {
      subject: "racket",
      frame: { position: { x: -0.3, y: 0.9, z: 0.2 }, rotation: identity },
      points: {},
      affordances: racketModel.affordances,
      shapes: racketModel.shapes(),
      body: racketModel.body,
    };
    const target: IAutoMovieVector3 = { x: centre.x, y: 0, z: 8 };
    const swing = (
      params: Partial<IAutoMovieMotionHumanForehand.IParams>,
      props: readonly IAutoMovieMotionHumanProp[] = [ball, racket],
      holds: { right?: string } = { right: "racket" },
    ): IAutoMovieMotionHumanPrepared =>
      AutoMovieMotionHumanSport.forehand(
        motionActionContext<IAutoMovieMotionHumanForehand.IParams>(
          performer,
          {
            tool: "racket",
            ball: "ball",
            target: { kind: "point", frame: "world", at: target },
            impact: 0.5,
            recovery: 0.4,
            ...params,
          },
          {
            props,
            holds,
            carried: { right: { position: { x: 0, y: 0, z: 0 }, rotation: identity } },
          },
        ),
      );
    const prepared: IAutoMovieMotionHumanPrepared = swing({ speed: 9 });
    const beats: [string, number][] = [
      ["ready", 0],
      ["strokeStart", 0.24],
      ["stroke", 0.5],
      ["contact", 0.5],
      ["strokeEnd", 0.565],
      ["relax", 0.965],
    ];
    for (const [name, time] of beats) {
      const event = prepared.events.find((candidate) => candidate.name === name);
      assert.ok(event !== undefined, `event ${name}`);
      assert.ok(Math.abs(event.time - time) < 1e-9, `${name} at ${time} s`);
    }
    assert.equal(prepared.decisive, "stroke");
    const launch = prepared.launches.find(({ prop }) => prop === "ball");
    assert.ok(launch !== undefined, "the ball is returned");
    assert.ok(Math.abs(launch.time - 0.5) < 1e-9, "it leaves at the contact");
    const { x, y, z } = launch.velocity;
    assert.ok(Math.abs(Math.hypot(x, z) - 9) < 1e-9, "at the authored speed");
    assert.ok(Math.abs(y) < 1e-12, "level without a lift");
    assert.ok(
      Math.abs(Math.atan2(x, z) - Math.atan2(target.x - centre.x, target.z - centre.z)) < 1e-9,
      "toward the target",
    );

    const refused = (
      params: Partial<IAutoMovieMotionHumanForehand.IParams>,
      kind: string,
      axis: string,
      props?: readonly IAutoMovieMotionHumanProp[],
      holds?: { right?: string },
    ): void =>
      assert.throws(
        () => swing(params, props, holds),
        (error: unknown) =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === kind &&
          error.axis === axis,
        `${kind} on ${axis}`,
      );
    refused({ impact: 0.26 }, "parameter", "impact");
    assert.ok(swing({ impact: 0.3 }).end > 0, "a short backswing admitted");
    refused({ recovery: 0 }, "parameter", "recovery");
    refused({ speed: 0 }, "parameter", "speed");
    refused({ lift: 1 }, "parameter", "lift");
    refused({}, "affordance", "ball", [{ ...ball, shapes: [] }, racket]);
    refused({}, "affordance", "tool", [ball, racket], {});
  });

  test("swings a stroke in the racket hand and cuts from relax", async () => {
    const prepared = AutoMovieMotionHumanSport.racket(
      motionActionContext<IAutoMovieMotionHumanRacket.IParams>(await fixture(), {
        kind: "tennisForehand",
      }),
    );
    assert.ok(prepared.end > 0);
    for (const name of ["stand", "walk", "racket"])
      assert.deepEqual(
        prepared.interrupts[name]?.map((row) => row.window.start),
        ["relax"],
      );
  });

  /**
   * The sprint set's centre-of-mass stratum is the body's own sex (#5057).
   *
   * Scenarios:
   *
   * 1. A body made with the person's sex sets.
   * 2. The same rig made with no sex is refused on `sex`, since no measured
   *    stratum applies.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Names the stratum's source and the refusal's axis.
   * @evidence contracts/development/testing.md#behavioral-verification Prepares the public athletics template on two bodies of one rig.
   * @evidence contracts/development/testing.md#independent-expectations The refusal's kind and axis are the documented ones; the admitted body differs only by its sex.
   */
  test("reads the set's centre-of-mass stratum from the body's sex", async () => {
    const sexed: IAutoMovieMotionHumanBody = await fixture();
    assert.equal(sexed.sex, "male");
    const play = (body: IAutoMovieMotionHumanBody) =>
      AutoMovieMotionHumanSport.athletics(
        motionActionContext<IAutoMovieMotionHumanAthletics.IParams>(body, {
          hold: 0.2,
        }),
      );
    assert.ok(play(sexed).end > 0);
    const unsexed: IAutoMovieMotionHumanBody = AutoMovieMotionHumanBody.create(
      sexed.skeleton,
      sexed.profile,
    );
    assert.throws(
      () => play(unsexed),
      (error: unknown) =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "participant" &&
        error.axis === "sex",
    );
  });

  test("refuses a sprint start's negative hold beside an admitted zero", async () => {
    const play = async (hold: number) =>
      AutoMovieMotionHumanSport.athletics(
        motionActionContext<IAutoMovieMotionHumanAthletics.IParams>(
          await fixture(),
          { hold },
        ),
      );
    assert.ok((await play(0)).end > 0);
    await assert.rejects(
      play(-0.1),
      (error: unknown) =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === "hold",
    );
  });

  /**
   * The manner's intensity sizes the sprint start's drive off the set and
   * leaves the set in place (#4865).
   *
   * Scenarios:
   *
   * 1. At `set` the hips and the rear foot stand where a start with no manner
   *    sets them: the set's contacts and measured offsets do not scale.
   * 2. At block exit, half the intensity carries the hips and the recovering
   *    rear foot half as far off their set places as the neutral start does.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Names what the intensity sizes and what it keeps.
   * @evidence contracts/development/testing.md#behavioral-verification Prepares the public athletics template with and without a manner on one seed and reads the displayed bones.
   * @evidence contracts/development/testing.md#independent-expectations Each half-intensity travel is compared with half the neutral start's own travel, not with the law's shares.
   */
  test("sizes the drive off the set by the manner's intensity and keeps the set", async () => {
    const performer: IAutoMovieMotionHumanBody = await fixture();
    const display = motionActionContext.prepareDisplay(performer);
    // The front foot is the left when none is named, so the right recovers.
    const bones = ["hips", "rightFoot"] as const;
    function start(
      manner?: IAutoMovieMotionManner,
    ): (at: "set" | "exit") => IAutoMovieVector3[] {
      const context = motionActionContext<IAutoMovieMotionHumanAthletics.IParams>(
        performer,
        { hold: 0.2, drive: 0.4, ...(manner === undefined ? {} : { manner }) },
      );
      const prepared: IAutoMovieMotionHumanPrepared =
        AutoMovieMotionHumanSport.athletics(context);
      const read = AutoMovieMotionHumanEvaluator.prepareRead(performer, prepared);
      const set = prepared.events.find((event) => event.name === "set");
      assert.ok(set !== undefined, "set is an event");
      return (at: "set" | "exit"): IAutoMovieVector3[] => {
        const shown: IAutoMovieResolvedBones = display(
          read(
            at === "set" ? set.time : prepared.end,
            [],
            undefined,
            context.entry.posture,
          ),
        ).bones;
        return bones.map(
          (bone) => shown[AutoMovieEngineBoneIndex[bone]]!.worldPosition,
        );
      };
    }
    const full = start();
    const half = start({ intensity: 0.5 });
    bones.forEach((bone, i: number): void => {
      assert.ok(
        AutoMovieEngineVector3.distance(half("set")[i]!, full("set")[i]!) < 1e-9,
        `${bone} keeps its set place`,
      );
      const travel = (of: typeof full): IAutoMovieVector3 =>
        AutoMovieEngineVector3.subtract(of("exit")[i]!, of("set")[i]!);
      const halved: number = AutoMovieEngineVector3.distance(
        travel(half),
        AutoMovieEngineVector3.scale(travel(full), 0.5),
      );
      assert.ok(
        AutoMovieEngineVector3.length(travel(full)) > 0.1 &&
          halved <= AutoMovieEngineFilmTolerance.SITE,
        `${bone} travels ${AutoMovieEngineVector3.length(travel(half))} m at half intensity, ${AutoMovieEngineVector3.length(travel(full))} m at full; off by ${halved} m`,
      );
    });
  });
});

/**
 * Each runner's sprint start is their own, varied by the take and spread by
 * skill (#4875).
 *
 * Scenarios:
 *
 * 1. The same seed and skill replay the same crouch and reaction.
 * 2. Another take seed draws another crouch and another reaction to the gun:
 *    the hands leave the track at another delay after `gun`.
 * 3. Over the same six seeds a novice's crouch varies more, relative to its
 *    mean, than an elite's. The reaction to the gun is the generic heard band,
 *    the same at every skill (Kida, Oda and Matsumura 2005).
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the drawn crouch and reaction, the replay, and the seed and skill dependence.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares the public athletics template on seeded contexts and reads the plan's events and reported variations.
 * @evidence contracts/development/testing.md#independent-expectations Replay and seed dependence compare plans with each other; the skill comparison reads each sample's own coefficient of variation, independent of the nominal values.
 */
describe("athletics variation", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const params: IAutoMovieMotionHumanAthletics.IParams = { hold: 0.5, drive: 0.4 };

  function start(seed: string, p: number): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanSport.athletics({
      ...motionActionContext(body, params, { seed }),
      skill: motionActionContext.skill(p, seed),
    });
  }

  function at(motion: IAutoMovieMotionHumanPrepared, name: string): number {
    const event = motion.events.find((e): boolean => e.name === name);
    assert.ok(event !== undefined, `${name} is an event`);
    return event.time;
  }

  /** The drawn crouch, seconds, and the hands' delay after the gun. */
  function drawn(motion: IAutoMovieMotionHumanPrepared): [number, number] {
    return [at(motion, "set"), at(motion, "release") - at(motion, "gun")];
  }

  test("replays the same start for the same seed and skill", () => {
    assert.deepStrictEqual(drawn(start("take", 2 / 3)), drawn(start("take", 2 / 3)));
  });

  test("draws another crouch and reaction under another take seed", () => {
    const a: [number, number] = drawn(start("take-a", 2 / 3));
    const b: [number, number] = drawn(start("take-b", 2 / 3));
    assert.ok(a[0] !== b[0] && a[1] !== b[1], `${a} vs ${b}`);
    assert.ok(a[1] > 0 && b[1] > 0, "the hands leave after the gun");
  });

  test("scatters a novice's crouch more than an elite's", () => {
    const spread = (p: number): number => {
      const values: number[] = Array.from({ length: 6 }, (_, i: number): number => drawn(start(`spread-${i}`, p))[0]);
      const mean: number = values.reduce((sum: number, v: number): number => sum + v, 0) / values.length;
      const variance: number = values.reduce((sum: number, v: number): number => sum + (v - mean) ** 2, 0) / values.length;
      return Math.sqrt(variance) / mean;
    };
    const novice: number = spread(0);
    const elite: number = spread(1);
    assert.ok(novice > elite, `novice ${novice} elite ${elite}`);
  });
});
