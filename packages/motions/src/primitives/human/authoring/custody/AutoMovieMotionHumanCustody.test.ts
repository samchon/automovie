import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import {
  AutoMovieMotionCompiler,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanMeeting,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
} from "../../../../index";
import { checkMotionFeatureCase } from "../../../../executable/cases/feature/checkMotionFeatureCase";
import type { IMotionFeatureCase } from "../../../../executable/cases/feature/IMotionFeatureCase";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { drivenCarrierFixture } from "../../../../internal/test/motions/authoring/drivenCarrierFixture";
import { heldToolContext } from "../../../../internal/test/motions/heldToolContext";
import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../../internal/test/motions/motionActionContext";
import { requireMotionValue } from "../../../../internal/test/motions/requireMotionValue";

/** The clock every case compiles on: one second held, then three to pass. */
type Phase = "hold" | "pass";

/** The instants that clock names. */
type Instant = Phase | "start" | "end";

/** A compiled operation, or its refusal. */
type Compiled = IAutoMovieResult<
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPrepared | null
>;

describe("AutoMovieMotionHumanCustody", () => {
  let body: IAutoMovieMotionHumanBody;
  let small: IAutoMovieMotionHumanBody;
  beforeAll(async (): Promise<void> => {
    body = await humanFixtureBody("m-average");
    small = await humanFixtureBody("f-small");
  });

  test("transfer passes a held prop to a socket, the other hand or a partner at its instant, refusing a holder that cannot take it", (): void => {
    for (const performer of [body, small]) {
      const context = holding(performer, { right: "arrow" });
      const mounted = requireMotionValue(
        compile(context, "custodyTransfer", AutoMovieMotionHumanCustody.transfer<Instant>({
          prop: "arrow",
          to: { type: "mount", entity: "bow", site: "nock" },
          time: "pass",
        })),
      );
      assert.deepEqual(mounted.mounts, [{ prop: "arrow", onto: "bow", point: "nock", start: 0.25 }]);
      assert.deepEqual(grips(mounted), [["rightHand", 0, 0.25]]);

      const passed = requireMotionValue(
        compile(context, "custodyTransfer", AutoMovieMotionHumanCustody.transfer<Instant>({
          prop: "arrow",
          to: { type: "hand", side: "left" },
          time: "pass",
        })),
      );
      assert.deepEqual(grips(passed), [["rightHand", 0, 0.25], ["leftHand", 0.25, 1]]);
      assert.deepEqual(
        passed.holds.map(({ side, prop, start }) => [side, prop, start]),
        [["left", "arrow", 0.25]],
      );

      const lost = requireMotionValue(
        compile(context, "custodyTransfer", AutoMovieMotionHumanCustody.transfer<Instant>({
          prop: "arrow",
          to: { type: "hand", subject: "b", side: "left" },
          time: "pass",
        })),
      );
      assert.deepEqual(grips(lost), [["rightHand", 0, 0.25]]);
      assert.deepEqual(lost.holds, []);
    }

    const context = holding(body, { right: "arrow" });
    const refused = (
      to: Parameters<typeof AutoMovieMotionHumanCustody.transfer<Instant>>[0]["to"],
      prop: string = "arrow",
    ): [string, string] =>
      refusal(compile(context, "custodyTransfer", AutoMovieMotionHumanCustody.transfer<Instant>({ prop, to, time: "pass" })));
    assert.deepEqual(refused({ type: "hand", side: "right" }), ["affordance", "operands[0].props.to.side"]);
    assert.deepEqual(refused({ type: "mount", entity: "bow", site: "rest" }), ["affordance", "operands[0].props.to.site"]);
    assert.deepEqual(refused({ type: "mount", entity: "arrow", site: "tail" }), ["parameter", "operands[0].props.to.entity"]);
    assert.deepEqual(refused({ type: "hand", subject: "b", side: "left" }, "bow"), ["affordance", "operands[0].props.prop"]);
  });

  test("tool names the held prop's working sites in the hand that holds it, refusing a free hand or an undeclared site", (): void => {
    const left = holding(body, { left: "chisel" });
    const wielded = requireMotionValue(
      compile(left, "custodyTool", AutoMovieMotionHumanCustody.tool({ prop: "chisel", tip: "edge", from: "grip" })),
    );
    assert.deepEqual(wielded.wields, { prop: "chisel", side: "left", tip: "edge", from: "grip" });
    const right = holding(body, { right: "chisel" });
    assert.deepEqual(
      requireMotionValue(
        compile(right, "custodyTool", AutoMovieMotionHumanCustody.tool({ prop: "chisel", tip: "edge" })),
      ).wields,
      { prop: "chisel", side: "right", tip: "edge" },
    );
    assert.deepEqual(
      refusal(compile(left, "custodyTool", AutoMovieMotionHumanCustody.tool({ prop: "chisel", side: "right", tip: "edge" }))),
      ["affordance", "operands[0].props.side"],
    );
    assert.deepEqual(
      refusal(compile(holding(body, {}), "custodyTool", AutoMovieMotionHumanCustody.tool({ prop: "chisel", tip: "edge" }))),
      ["affordance", "operands[0].props.prop"],
    );
    assert.deepEqual(
      refusal(compile(left, "custodyTool", AutoMovieMotionHumanCustody.tool({ prop: "chisel", tip: "blade" }))),
      ["affordance", "operands[0].props.tip"],
    );
  });

  test("prepareCarry keeps the held prop gripped and held over its window, levels it upright on request and refuses a hand that holds something else", (): void => {
    const context = holding(body, { left: "chisel", right: "arrow" });
    const carried = requireMotionValue(
      compile(context, "custodyCarry", AutoMovieMotionHumanCustody.prepareCarry<Instant>({
        prop: "arrow",
        sides: ["right"],
        start: "hold",
        end: "pass",
      })),
    );
    assert.deepEqual(grips(carried), [["rightHand", 0, 0.25]]);
    assert.deepEqual(carried.holds.map(({ side, prop, start }) => [side, prop, start]), [["right", "arrow", 0]]);
    const upright = requireMotionValue(
      compile(context, "custodyCarry", AutoMovieMotionHumanCustody.prepareCarry<Instant>({
        prop: "arrow",
        sides: ["right"],
        orientation: "upright",
        start: "hold",
        end: "pass",
      })),
    );
    assert.equal(upright.tracks.length, carried.tracks.length + 1);
    assert.deepEqual(
      refusal(compile(context, "custodyCarry", AutoMovieMotionHumanCustody.prepareCarry<Instant>({
        prop: "arrow",
        sides: ["left"],
        start: "hold",
        end: "pass",
      }))),
      ["affordance", "operands[0].props.prop"],
    );
  });

  test("loose sends the prop along its own line at the stated speed, turned with the prop, refusing an undeclared point or a launcher's mouth", (): void => {
    const launched = (speed: number, yaw: number): IAutoMovieVector3 => {
      const context = holding(body, {}, AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(yaw));
      const motion = requireMotionValue(
        compile(context, "custodyLoose", AutoMovieMotionHumanCustody.loose<Instant>({
          prop: "arrow",
          side: "right",
          line: { type: "own", from: "nock", to: "tip" },
          speed,
          time: "pass",
        })),
      );
      assert.equal(motion.launches.length, 1);
      assert.equal(motion.launches[0]!.prop, "arrow");
      assert.equal(motion.launches[0]!.time, 1);
      return motion.launches[0]!.velocity;
    };
    const straight = launched(40, 0);
    assert.ok(AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.normalize(straight), { x: 0, y: 0, z: 1 }) > 0.999, JSON.stringify(straight));
    assert.ok(Math.abs(AutoMovieGeometryVector3.length(straight) - 40) < 0.5, JSON.stringify(straight));
    const doubled = launched(80, 0);
    assert.ok(Math.abs(AutoMovieGeometryVector3.length(doubled) - 80) < 0.5, JSON.stringify(doubled));
    const turned = launched(40, 90);
    assert.ok(AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.normalize(turned), { x: 1, y: 0, z: 0 }) > 0.999, JSON.stringify(turned));
    assert.deepEqual(launched(40, 0), straight, "the same loose launches the same flight");

    const context = holding(body, {});
    assert.deepEqual(
      refusal(compile(context, "custodyLoose", AutoMovieMotionHumanCustody.loose<Instant>({
        prop: "arrow",
        side: "right",
        line: { type: "own", from: "nock", to: "fletch" },
        speed: 40,
        time: "pass",
      }))),
      ["affordance", "operands[0].props.to"],
    );
    assert.deepEqual(
      refusal(compile(context, "custodyLoose", AutoMovieMotionHumanCustody.loose<Instant>({
        prop: "arrow",
        side: "right",
        line: { type: "mouth", prop: "bow", site: "nock" },
        speed: 40,
        time: "pass",
      }))),
      ["parameter", "operands[0].props.line"],
    );
  });

  test("place brings the held prop onto its socket by the bearing instant, mounts it there and lets go, refusing a tie off a body or a support by the placing hand", async (): Promise<void> => {
    const placedAt = async (hook: IAutoMovieVector3) => {
      const scene = await handwork(hook);
      const shown = show(scene.context, "custodyPlace", AutoMovieMotionHumanCustody.place<Instant>({
        prop: "tool",
        side: "right",
        target: { type: "mount", entity: "rack", site: "hook" },
        start: "hold",
        time: "pass",
        end: "end",
      }));
      return { ...scene, ...shown };
    };
    const near = await placedAt({ x: 0.06, y: 0, z: 0.08 });
    assert.deepEqual(near.motion.mounts, [{ prop: "tool", onto: "rack", point: "hook", start: 0.25 }]);
    assert.deepEqual(grips(near.motion).filter(([part]) => part === "rightHand"), [["rightHand", 0, 0.25]]);
    assert.ok(AutoMovieGeometryVector3.distance(near.held(1), near.hook) < 0.01, JSON.stringify([near.held(1), near.hook]));
    const far = await placedAt({ x: -0.04, y: 0.05, z: 0.12 });
    assert.ok(AutoMovieGeometryVector3.distance(far.held(1), far.hook) < 0.01, JSON.stringify([far.held(1), far.hook]));
    assert.ok(AutoMovieGeometryVector3.distance(far.held(1), near.held(1)) > 0.1);

    const scene = await handwork({ x: 0.06, y: 0, z: 0.08 });
    assert.deepEqual(
      refusal(compile(scene.context, "custodyPlace", AutoMovieMotionHumanCustody.place<Instant>({
        prop: "tool",
        side: "right",
        target: { type: "mount", entity: "rack", site: "hook" },
        bond: { to: { type: "link", link: "rightHand" }, length: 0.3 },
        start: "hold",
        time: "pass",
        end: "end",
      }))),
      ["parameter", "operands[0].props.bond"],
    );
    assert.deepEqual(
      refusal(compile(scene.context, "custodyPlace", AutoMovieMotionHumanCustody.place<Instant>({
        prop: "tool",
        side: "right",
        target: { type: "mount", entity: "rack", site: "hook" },
        support: { side: "right", site: "tip", freedom: { type: "fixed" } },
        start: "hold",
        time: "pass",
        end: "end",
      }))),
      ["parameter", "operands[0].props.support"],
    );
  });

  test("move carries the held prop through its keyed poses, the hand following, and refuses to keep upright a pose stated from another frame", async (): Promise<void> => {
    const scene = await handwork({ x: 0, y: 0, z: 0 });
    const entered = scene.context.prop("tool").prop.frame;
    const keyed = (step: IAutoMovieVector3) => show(scene.context, "custodyMove", AutoMovieMotionHumanCustody.move<Instant>({
      prop: "tool",
      lead: "right",
      frame: { type: "world", transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      path: [
        { time: "hold", pose: entered },
        { time: "pass", pose: { position: AutoMovieGeometryVector3.add(entered.position, step), rotation: entered.rotation } },
      ],
    }));
    for (const step of [{ x: 0, y: 0.1, z: 0.05 }, { x: -0.08, y: 0, z: 0.06 }]) {
      const moved = keyed(step);
      assert.ok(AutoMovieGeometryVector3.distance(moved.held(0), entered.position) < 0.01, JSON.stringify(moved.held(0)));
      const goal = AutoMovieGeometryVector3.add(entered.position, step);
      assert.ok(AutoMovieGeometryVector3.distance(moved.held(1), goal) < 0.01, JSON.stringify([moved.held(1), goal]));
      assert.ok(grips(moved.motion).some(([part, start]) => part === "rightHand" && start === 0));
    }
    assert.deepEqual(
      refusal(compile(scene.context, "custodyMove", AutoMovieMotionHumanCustody.move<Instant>({
        prop: "tool",
        lead: "right",
        frame: { type: "root" },
        orientation: "upright",
        path: [{ time: "pass", pose: { type: "root", entity: "tool" } }],
      }))),
      ["parameter", "operands[0].props.path[0].pose"],
    );
  });

  test("prepareLaunch releases the held prop from its hand at the release with the aimed velocity, refusing a hand without the prop or a rebound without restitution", async (): Promise<void> => {
    const scene = await handwork({ x: 0, y: 0, z: 0 });
    const launched = (side: AutoMovieHumanSide, prop: string, velocity: IAutoMovieVector3) =>
      requireMotionValue(compile(scene.context, "custodyLaunch", AutoMovieMotionHumanCustody.prepareLaunch<Instant>({
        prop,
        sides: [side],
        time: "pass",
        aim: { type: "velocity", velocity },
      })));
    const thrown = launched("right", "tool", { x: 0, y: 2, z: 3 });
    assert.equal(thrown.launches.length, 1);
    assert.equal(thrown.launches[0]!.prop, "tool");
    assert.equal(thrown.launches[0]!.time, 1);
    assert.deepEqual(grips(thrown).filter(([part]) => part === "rightHand"), [["rightHand", 0, 0.25]]);
    const lobbed = launched("right", "tool", { x: 0, y: 4, z: 1 });
    assert.notDeepEqual(lobbed.launches[0], thrown.launches[0]);
    const other = launched("left", "resting", { x: 0, y: 2, z: 3 });
    assert.equal(other.launches[0]!.prop, "resting");
    assert.deepEqual(grips(other).filter(([part]) => part === "leftHand"), [["leftHand", 0, 0.25]]);
    assert.deepEqual(launched("right", "tool", { x: 0, y: 2, z: 3 }).launches, thrown.launches, "the same launch flies the same way");

    assert.deepEqual(
      refusal(compile(scene.context, "custodyLaunch", AutoMovieMotionHumanCustody.prepareLaunch<Instant>({
        prop: "tool",
        sides: ["left"],
        time: "pass",
        aim: { type: "velocity", velocity: { x: 0, y: 2, z: 3 } },
      }))),
      ["affordance", "operands[0].props.prop"],
    );
    assert.deepEqual(
      refusal(compile(scene.context, "custodyLaunch", AutoMovieMotionHumanCustody.prepareLaunch<Instant>({
        prop: "tool",
        sides: ["right"],
        time: "hold",
        aim: { type: "rebound", time: "pass" },
      } as never))),
      ["affordance", "operands[0].props.prop"],
    );
  });

  test("regrip twists the hand with the held prop by the stated angle, either way, and refuses a turn past the forearm's arc", async (): Promise<void> => {
    const scene = await handwork({ x: 0, y: 0, z: 0 });
    const turned = (angle: number): number => {
      const shown = show(scene.context, "custodyRegrip", AutoMovieMotionHumanCustody.regrip<Instant>({
        prop: "tool",
        side: "right",
        move: { type: "twist", axis: "tip", angle },
        start: "hold",
        end: "pass",
      }));
      assert.ok(grips(shown.motion).some(([part]) => part === "rightHand"));
      const before = shown.wrist(0).rotation;
      const after = shown.wrist(1).rotation;
      return (2 * Math.acos(Math.min(1, Math.abs(AutoMovieGeometryQuaternion.dot(before, after)))) * 180) / Math.PI;
    };
    assert.ok(Math.abs(turned(60) - 60) < 3, String(turned(60)));
    assert.ok(Math.abs(turned(-30) - 30) < 3, String(turned(-30)));
    assert.deepEqual(
      refusal(compile(scene.context, "custodyRegrip", AutoMovieMotionHumanCustody.regrip<Instant>({
        prop: "tool",
        side: "right",
        move: { type: "twist", axis: "tip", angle: 400 },
        start: "hold",
        end: "pass",
      }))),
      ["reach", "operands[0].props.move.angle"],
    );
  });

  test("give brings the held prop to the meeting by the contact and lets go at the release, keeps it on a withdrawal and refuses an empty hand or a meeting it plays no role in", async (): Promise<void> => {
    const scene = await handwork({ x: 0, y: 0, z: 0 });
    const context = motionActionContext(scene.context.body, {}, {
      posture: scene.context.entry.posture,
      props: [scene.context.prop("tool").prop, scene.context.prop("resting").prop],
      holds: scene.context.entry.holds,
      carried: { right: CARRIED, left: CARRIED },
      partners: [across(scene.context.body, "b")],
      meeting: meetingAt,
    });
    const given = (outcome: "transfer" | "withdraw") =>
      requireMotionValue(compile(context, "custodyGive", AutoMovieMotionHumanCustody.give<string>({
        prop: "tool",
        side: "right",
        meeting: handoverOf(),
        outcome,
        time: "contact",
        release: "release",
      }), HANDOVER));
    const passed = given("transfer");
    assert.deepEqual(grips(passed).filter(([part]) => part === "rightHand"), [["rightHand", 0, 2 / 3]]);
    assert.deepEqual(passed.holds, []);
    const grip = gripOf(context, passed);
    assert.ok(AutoMovieGeometryVector3.distance(grip(1), MET) < 0.01, JSON.stringify(grip(1)));
    assert.ok(AutoMovieGeometryVector3.distance(grip(2 - 1e-3), MET) < 0.01, JSON.stringify(grip(2 - 1e-3)));
    const kept = given("withdraw");
    assert.deepEqual(grips(kept).filter(([part]) => part === "rightHand"), [["rightHand", 0, 1]]);
    assert.deepEqual(kept.holds.map(({ side, prop }) => [side, prop]), [["right", "tool"]]);

    const empty = motionActionContext(scene.context.body, {}, {
      posture: scene.context.entry.posture,
      props: [scene.context.prop("tool").prop],
      partners: [across(scene.context.body, "b")],
      meeting: meetingAt,
    });
    assert.deepEqual(
      refusal(compile(empty, "custodyGive", AutoMovieMotionHumanCustody.give<string>({
        side: "right",
        meeting: handoverOf(),
        time: "contact",
        release: "release",
      }), HANDOVER)),
      ["affordance", "operands[0].props.prop"],
    );
    assert.deepEqual(
      refusal(compile(context, "custodyGive", AutoMovieMotionHumanCustody.give<string>({
        prop: "tool",
        side: "right",
        meeting: handoverOf("c"),
        time: "contact",
        release: "release",
      }), HANDOVER)),
      ["participant", "operands[0].props.meeting"],
    );
  });

  test("receive closes the free hand on the offered prop's site at the meeting, stops short on a withdrawal, stays put on a decline and refuses an undeclared site or a full hand", async (): Promise<void> => {
    const body = (await handwork({ x: 0, y: 0, z: 0 })).context.body;
    // A glass bar offered upright at the meeting, gripped round its middle.
    const offered: IAutoMovieMotionHumanProp = {
      subject: "tool",
      frame: { position: MET, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      points: {},
      shapes: [{
        id: "glass",
        material: "glass",
        transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        kind: "capsule",
        radius: 0.02,
        halfLength: 0.06,
      }],
      affordances: [{
        id: "tip",
        kind: "handle",
        frame: AutoMovieGeometryTransform.identity(),
        extent: null,
        grip: "power",
        aperture: 0.04,
      }],
    };
    const receiver = (holds: Partial<Record<AutoMovieHumanSide, string>> = {}) =>
      motionActionContext(body, {}, {
        subject: "b",
        props: [offered, { ...offered, subject: "cup" }],
        holds,
        partners: [across(body, "a")],
        meeting: meetingAt,
      });
    const context = receiver();
    const received = (outcome: "transfer" | "withdraw" | "decline", site: string = "tip", from = context) =>
      compile(from, "custodyReceive", AutoMovieMotionHumanCustody.receive<string>({
        prop: "tool",
        site,
        side: "right",
        meeting: handoverOf(),
        outcome,
        time: "contact",
        release: "release",
      }), HANDOVER);
    const taken = requireMotionValue(received("transfer"));
    assert.ok(grips(taken).some(([part, start]) => part === "rightHand" && Math.abs(start - 1 / 3) < 1e-9), JSON.stringify(grips(taken)));
    assert.ok(taken.holds.some(({ side, prop }) => side === "right" && prop === "tool"));
    assert.ok(taken.events.some(({ name }) => name === "taken"));
    // The palm closes round the bar, a hand's breadth along it from the giver's.
    const closing = gripOf(context, taken);
    assert.ok(AutoMovieGeometryVector3.distance(closing(1), MET) < 0.06, JSON.stringify(closing(1)));
    assert.ok(AutoMovieGeometryVector3.distance(closing(0), MET) > 0.2, JSON.stringify(closing(0)));

    const stopped = requireMotionValue(received("withdraw"));
    assert.deepEqual(grips(stopped).filter(([part]) => part === "rightHand"), []);
    const setback = stopped.defaults.find(({ key }) => key === "place.setback");
    assert.ok(setback !== undefined && typeof setback.value === "number");
    const short = AutoMovieGeometryVector3.distance(gripOf(context, stopped)(1), MET);
    assert.ok(Math.abs(short - setback.value) < 0.01, JSON.stringify([short, setback.value]));

    const declined = requireMotionValue(received("decline"));
    assert.deepEqual(grips(declined).filter(([part]) => part === "rightHand"), []);
    assert.ok(AutoMovieGeometryVector3.distance(gripOf(context, declined)(1), gripOf(context, declined)(0)) < 1e-6);

    assert.deepEqual(refusal(received("transfer", "handle")), ["affordance", "operands[0].props.site"]);
    assert.deepEqual(refusal(received("transfer", "tip", receiver({ right: "cup" }))), ["affordance", "operands[0].props.side"]);
  });

  test("juggle throws each beat of the siteswap from alternating hands, rises with the height, leaves a stated drop uncaught and refuses the wrong count of balls or a ball the hand does not hold", (): void => {
    const juggled = (height: number, drops?: readonly number[], balls: readonly string[] = ["ballRight", "ballLeft"], context = juggler(body)) =>
      compile(context, "custodyJuggle", AutoMovieMotionHumanCustody.juggle<Instant>({
        pattern: "31",
        height,
        throws: 4,
        props: balls,
        lead: "right",
        start: "pass",
        ...(drops === undefined ? {} : { drops }),
      }));
    const low = requireMotionValue(juggled(0.5));
    assert.equal(low.launches.length, 4);
    assert.deepEqual(
      low.events.filter(({ name }) => name.startsWith("throw")).map(({ name }) => name),
      ["throw1", "throw2", "throw3", "throw4"],
    );
    assert.equal(low.launches[0]!.time, 1, "the first throw leaves at the start instant");
    assert.deepEqual(low.launches.map(({ touching }) => touching![0]), ["right", "left", "right", "left"]);
    // A ball's air time runs from its throw to its catch.
    const air = (motion: IAutoMovieMotionHumanPrepared): number => {
      const at = (name: string): number => motion.events.find((event) => event.name === name)!.time;
      return Math.max(...motion.launches.map((_, index) => at(`catch${index + 1}`) - at(`throw${index + 1}`)));
    };
    const high = requireMotionValue(juggled(1));
    assert.ok(Math.abs(air(high) / air(low) - Math.SQRT2) < 0.05, `${air(high)} / ${air(low)}`);
    const dropped = requireMotionValue(juggled(0.5, [4]));
    assert.equal(dropped.launches.length, 4);
    assert.equal(dropped.holds.length, low.holds.length - 1);
    assert.ok(!dropped.events.some(({ name }) => name === "catch4"));
    assert.deepEqual(requireMotionValue(juggled(0.5)).launches.map(({ velocity }) => velocity), low.launches.map(({ velocity }) => velocity));
    const smaller = requireMotionValue(juggled(0.5, undefined, undefined, juggler(small)));
    assert.equal(smaller.launches.length, 4);

    assert.deepEqual(refusal(juggled(0.5, undefined, ["ballRight"])), ["parameter", "operands[0].props.props"]);
    assert.deepEqual(
      refusal(juggled(0.5, undefined, ["ballRight", "ballLeft"], juggler(body, { right: "ballRight" }))),
      ["affordance", "operands[0].props.props[1]"],
    );
  });

  test("cradle lays the held body in the crook with the other hand bearing it from the cradle instant, rocks the elbow by the sway and refuses a body without a nape", (): void => {
    for (const performer of [body, small]) {
      const context = cradling(performer);
      const cradled = (sway?: { amplitude: number; period: number }) =>
        show(context, "custodyCradle", AutoMovieMotionHumanCustody.cradle<Instant>({
          prop: "infant",
          crook: "left",
          time: "pass",
          ...(sway === undefined ? {} : { sway }),
        }), "leftLowerArm");
      const still = cradled();
      assert.deepEqual(
        still.motion.contacts
          .filter(({ part }) => part === "leftHand" || part === "rightHand")
          .map(({ part, kind, start, end }) => [part, kind, start, end]),
        [["leftHand", "grip", 0, 1], ["rightHand", "bear", 0.25, 1]],
      );
      assert.deepEqual(still.motion.events.filter(({ name }) => name === "held"), [{ name: "held", time: 1 }]);
      assert.ok(AutoMovieGeometryVector3.distance(still.wrist(1).position, still.wrist(1.5).position) < 1e-3);
      // The arm swings about the shoulder's vertical: a quarter period on, the
      // elbow stands across the line it held at the cradle, farther for a
      // wider sway, and a whole period on it is back.
      const shoulder = context.body.poseResolution.resolveMap(context.entry.pose)[AutoMovieGeometryBoneIndex.leftUpperArm]!.worldPosition;
      const across = (amplitude: number): number => {
        const rocked = cradled({ amplitude, period: 2 });
        const held = rocked.wrist(1).position;
        const swung = rocked.wrist(1.5).position;
        assert.ok(AutoMovieGeometryVector3.distance(rocked.wrist(3).position, held) < 1e-3, "a whole period brings the elbow back");
        const radial = AutoMovieGeometryVector3.normalize({ x: held.x - shoulder.x, y: 0, z: held.z - shoulder.z });
        const moved = { x: swung.x - held.x, y: 0, z: swung.z - held.z };
        return AutoMovieGeometryVector3.length(
          AutoMovieGeometryVector3.subtract(moved, AutoMovieGeometryVector3.scale(radial, AutoMovieGeometryVector3.dot(moved, radial))),
        );
      };
      const wide = across(0.04);
      const narrow = across(0.02);
      assert.ok(narrow > 0.005, String(narrow));
      assert.ok(wide > narrow * 1.5, `${wide} / ${narrow}`);
    }
    assert.deepEqual(
      refusal(compile(cradling(body, ["back"]), "custodyCradle", AutoMovieMotionHumanCustody.cradle<Instant>({
        prop: "infant",
        crook: "left",
        time: "pass",
      }))),
      ["affordance", "operands[0].props.prop"],
    );
  });

  test("push keeps the hands closed on the carrier's handles while it travels its path, the hands travelling with it, and refuses a path that carries a handle beyond reach", (): void => {
    const carrier = drivenCarrierFixture(body);
    const context = motionActionContext(body, {}, { props: [carrier] });
    const pushed = (travel: number, sides: readonly AutoMovieHumanSide[] = ["right"]) =>
      compile(context, "custodyPush", AutoMovieMotionHumanCustody.push<string>({
        carrier: "carrier",
        handles: sides.map((side) => ({ side, site: side })),
        direction: "push",
        resistance: { type: "force", newtons: 0 },
        start: "contact",
        end: "release",
        release: "end",
        path: [
          { time: "contact", pose: carrier.frame },
          { time: "release", pose: { rotation: carrier.frame.rotation, position: { ...carrier.frame.position, z: carrier.frame.position.z + travel } } },
        ],
      }), CARRY);
    // Played, the bar travels its path with the grip socket on its handle
    // and the grip closed throughout, as far as the path says.
    assert.deepEqual(
      [0.05, 0.1].map((travel) => played({
        name: `custody-push-${travel}`,
        performers: [{ subject: "a", body: "m-average" }],
        props: [carrier],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          name: "push",
          template: layered((): unknown => AutoMovieMotionHumanCustody.push<string>({
            carrier: "carrier",
            handles: [{ side: "right", site: "right" }],
            direction: "push",
            resistance: { type: "force", newtons: 0 },
            // The hands leave where they stand at the start and close on
            // the handles at the contact.
            set: "start",
            start: "contact",
            end: "release",
            release: "end",
            path: [
              { time: "contact", pose: carrier.frame },
              { time: "release", pose: { rotation: carrier.frame.rotation, position: { ...carrier.frame.position, z: carrier.frame.position.z + travel } } },
            ],
          })),
          params: {},
        }).node,
        promises: carried("push", "right", travel, "floor"),
      })),
      [[], []],
    );
    const both = requireMotionValue(pushed(0.05, ["left", "right"]));
    assert.deepEqual(
      [...new Set(both.contacts.filter(({ kind, support }) => kind === "grip" && support.kind === "prop").map(({ part }) => part))].sort(),
      ["leftHand", "rightHand"],
    );
    assert.deepEqual(refusal(pushed(3)), ["reach", "operands[0].props.handles[0]"]);
  });

  test("share closes this performer's hands on their sites together and carries the prop along its path between them, refusing a hold this performer has no hand in or a fixed prop", (): void => {
    const carrier = drivenCarrierFixture(body);
    const shared = (lift: number, holders?: readonly { subject?: string; side: AutoMovieHumanSide; site: string; start: string }[], prop = carrier) =>
      compile(motionActionContext(body, {}, { props: [prop] }), "custodyShare", AutoMovieMotionHumanCustody.share<string>({
        prop: "carrier",
        holders: holders ?? [{ side: "left", site: "left", start: "contact" }, { side: "right", site: "right", start: "contact" }],
        approach: "together",
        frame: { type: "world", transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
        path: [
          { time: "contact", pose: carrier.frame },
          { time: "release", pose: { rotation: carrier.frame.rotation, position: { ...carrier.frame.position, y: carrier.frame.position.y + lift } } },
        ],
      }), CARRY);
    for (const lift of [0.05, 0.12]) {
      const motion = requireMotionValue(shared(lift));
      assert.deepEqual(
        [...new Set(motion.contacts.filter(({ kind, support }) => kind === "grip" && support.kind === "prop" && support.subject === "carrier").map(({ part }) => part))].sort(),
        ["leftHand", "rightHand"],
      );
    }
    // Played, the bar rises by the lift with each grip socket on its handle
    // and both grips closed throughout.
    assert.deepEqual(
      [0.05, 0.12].map((lift) => played({
        name: `custody-share-${lift}`,
        performers: [{ subject: "a", body: "m-average" }],
        props: [carrier],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          name: "share",
          template: layered((): unknown => AutoMovieMotionHumanCustody.share<string>({
            prop: "carrier",
            holders: [{ side: "left", site: "left", start: "contact" }, { side: "right", site: "right", start: "contact" }],
            approach: "together",
            frame: { type: "world", transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
            path: [
              { time: "contact", pose: carrier.frame },
              { time: "release", pose: { rotation: carrier.frame.rotation, position: { ...carrier.frame.position, y: carrier.frame.position.y + lift } } },
            ],
          })),
          params: {},
        }).node,
        promises: [...carried("share", "right", lift, "height"), ...carried("share", "left", lift, "height")],
      })),
      [[], []],
    );
    assert.deepEqual(
      refusal(shared(0.05, [{ subject: "b", side: "left", site: "left", start: "contact" }, { subject: "b", side: "right", site: "right", start: "contact" }])),
      ["participant", "operands[0].props.holders"],
    );
    assert.deepEqual(refusal(shared(0.05, undefined, { ...carrier, fixed: true })), ["affordance", "operands[0].props.prop"]);
  });

  test("strike sends a loose prop from where it lies at the impact with the aimed velocity, refusing a held prop or a dragged prop aimed at a target", (): void => {
    const context = striker(body);
    const struck = (velocity: IAutoMovieVector3) =>
      requireMotionValue(compile(context, "custodyStrike", AutoMovieMotionHumanCustody.strike<Instant>({
        prop: "ball",
        effector: { type: "hand", side: "right", surface: "palm" },
        time: "pass",
        aim: { type: "velocity", velocity },
      })));
    const kicked = struck({ x: 0, y: 3, z: 8 });
    assert.equal(kicked.launches.length, 1);
    assert.deepEqual(
      [kicked.launches[0]!.prop, kicked.launches[0]!.time, kicked.launches[0]!.point, kicked.launches[0]!.velocity],
      ["ball", 1, { x: -0.1, y: 0.11, z: 0.3 }, { x: 0, y: 3, z: 8 }],
    );
    assert.deepEqual(struck({ x: 2, y: 1, z: 5 }).launches[0]!.velocity, { x: 2, y: 1, z: 5 });

    const refused = (props: Parameters<typeof AutoMovieMotionHumanCustody.strike<Instant>>[0], from = context) =>
      refusal(compile(from, "custodyStrike", AutoMovieMotionHumanCustody.strike<Instant>(props)));
    assert.deepEqual(
      refused({
        prop: "ball",
        effector: { type: "hand", side: "right", surface: "palm" },
        time: "pass",
        aim: { type: "velocity", velocity: { x: 0, y: 3, z: 8 } },
      }, striker(body, { right: "ball" })),
      ["affordance", "operands[0].props.prop"],
    );
    assert.deepEqual(
      refused({
        prop: "shuttle",
        effector: { type: "hand", side: "right", surface: "palm" },
        time: "pass",
        aim: { type: "target", target: { type: "world", transform: { position: { x: 0, y: 0, z: 6 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }, duration: 1 },
      }),
      ["affordance", "operands[0].props.aim"],
    );
  });
});

/** A loose ball lying before the right foot, and a wind-dragged one beside it. */
function striker(body: IAutoMovieMotionHumanBody, holds: Partial<Record<AutoMovieHumanSide, string>> = {}): IAutoMovieMotionHumanActionContext {
  const ball = (subject: string, x: number, drag?: number): IAutoMovieMotionHumanProp => ({
    subject,
    frame: { position: { x, y: 0.11, z: 0.3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    points: {},
    shapes: [{
      id: "ball",
      material: "rubber",
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      kind: "sphere",
      radius: 0.11,
    }],
    affordances: [],
    ...(drag === undefined
      ? {}
      : { body: { mass: 0.43, centerOfMass: null, drag: { coefficient: drag, area: Math.PI * 0.11 ** 2 } } }),
  });
  // A smooth sphere's subcritical drag coefficient is 0.47 against its
  // cross-section.
  return motionActionContext(body, {}, {
    props: [ball("ball", -0.1), ball("shuttle", 0.1, 0.47)],
    holds,
  });
}

/** A performer cradling an infant model in the left arm, its nape site declared. */
function cradling(body: IAutoMovieMotionHumanBody, sites: readonly string[] = ["nape"]): IAutoMovieMotionHumanActionContext {
  const infant: IAutoMovieMotionHumanProp = {
    subject: "infant",
    frame: { position: { x: 0.2, y: 1, z: 0.3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    points: {},
    affordances: sites.map((id) => ({
      id,
      kind: "socket" as const,
      frame: AutoMovieGeometryTransform.of({ x: 0, y: 0.4, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }),
      extent: null,
    })),
  };
  return motionActionContext(body, {}, {
    props: [infant],
    holds: { left: "infant" },
    carried: { left: CARRIED },
  });
}

/** A performer with a juggling ball staged in each hand, or in the named ones. */
function juggler(
  body: IAutoMovieMotionHumanBody,
  holds: Partial<Record<AutoMovieHumanSide, string>> = { right: "ballRight", left: "ballLeft" },
): IAutoMovieMotionHumanActionContext {
  const ball = (subject: string): IAutoMovieMotionHumanProp => ({
    subject,
    frame: { position: { x: 0, y: 1, z: 0.3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    points: {},
    shapes: [{
      id: "ball",
      material: "rubber",
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      kind: "sphere",
      radius: 0.035,
    }],
    affordances: [],
  });
  // Each ball rests in its palm, a ball's radius below the wrist's grip.
  const palm = { position: { x: 0, y: -0.08, z: 0.035 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  return motionActionContext(body, {}, {
    props: [ball("ballRight"), ball("ballLeft")],
    holds,
    carried: { right: palm, left: palm },
  });
}

/** A hand-over's phases: reach the meeting, hold there, then go back. */
const HANDOVER: readonly { name: string; length: number; fixed: boolean; event: boolean }[] = [
  { name: "approach", length: 1, fixed: true, event: false },
  { name: "contact", length: 1, fixed: true, event: false },
  { name: "release", length: 1, fixed: true, event: false },
];

/** One layer of operations over the entered body, as a production declares it. */
const layer = AutoMovieMotionCompiler.human<string, string>({
  type: "human",
  timing: { type: "input" },
  base: { type: "entered", props: {} },
  parts: [{ type: "inputs", index: 0, over: [0] }],
  policy: {},
});

/** A template that plays one declared operation on the carry's phases. */
function layered(declare: () => unknown) {
  return (context: IAutoMovieMotionHumanActionContext<object>): ReturnType<typeof layer> =>
    layer(context, {
      // The contact and the release are published as events; the approach
      // opens at the start, which is no event of its own.
      timing: { phases: CARRY.map((phase) => ({ ...phase, event: phase.name !== "approach" })), names: {} },
      groups: [[declare()]],
    } as never);
}

/**
 * From the contact to the release, the bar's handle stays in the hand's grip
 * socket with the grip closed on it, and it travels the stated metres.
 */
function carried(
  action: string,
  side: AutoMovieHumanSide,
  metres: number,
  measure: "floor" | "height",
): IMotionFeaturePromise[] {
  const from: IMotionFeatureCase.Instant = { type: "event", subject: "a", event: "contact", action };
  const to: IMotionFeatureCase.Instant = { type: "event", subject: "a", event: "release", action };
  return [
    {
      type: "meet",
      a: { type: "site", prop: "carrier", site: side },
      b: { type: "socket", subject: "a", socket: side === "left" ? "gripLeft" : "gripRight" },
      during: { type: "between", from, to },
    },
    { type: "contact", part: `${side}Hand`, kind: "grip", with: "carrier", open: true, during: { type: "between", from, to } },
    {
      type: "travel",
      point: { type: "site", prop: "carrier", site: side },
      from,
      to,
      measure,
      minimum: metres - AutoMovieCoreFilmTolerance.SITE,
      maximum: metres + AutoMovieCoreFilmTolerance.SITE,
    },
  ];
}

/** Play a case and list its failed findings and verdicts, with the laws every motion keeps. */
function played(feature: IMotionFeatureCase): string[] {
  const capture = checkMotionFeatureCase(feature);
  return [
    ...(capture.diagnostics ?? [])
      .filter(({ severity }) => severity === "error")
      .map((error) => `${"axis" in error ? error.axis : error.path}: ${error.reason}`),
    ...(capture.verdicts ?? []).filter(({ passed }) => !passed).map((verdict) => `${verdict.name}: ${verdict.detail}`),
  ];
}

/** A carry's phases: reach the handles, carry for a second, then settle. */
const CARRY: readonly { name: string; length: number; fixed: boolean; event: boolean }[] = [
  { name: "approach", length: 0.4, fixed: true, event: false },
  { name: "contact", length: 1, fixed: true, event: false },
  { name: "release", length: 0.2, fixed: true, event: false },
];

/** Where the hand-over's hands meet: before the giver's right shoulder. */
const MET: IAutoMovieVector3 = { x: -0.15, y: 1.05, z: 0.4 };

/** The hand-over `a` gives and `b` takes, by the right hands. */
function handoverOf(giver: string = "a"): ReturnType<typeof AutoMovieMotionHumanMeeting.share> {
  return AutoMovieMotionHumanMeeting.share({
    kind: "handover",
    prop: "tool",
    roles: [
      { name: "giver", subject: giver, side: "right" },
      { name: "receiver", subject: "b", side: "right" },
    ],
  });
}

/**
 * The meeting the performance solves for the hand-over: both contacts at
 * {@link MET}, the giver facing +Z and the receiver facing back.
 */
const meetingAt: IAutoMovieMotionHumanActionContext["meeting"] = () => ({
  success: true,
  value: {
    kind: "handover",
    frame: { origin: { x: 0, y: 0, z: 0 }, yaw: 0 },
    contacts: { giver: MET, receiver: MET },
    normals: { giver: { x: 0, y: 0, z: 1 }, receiver: { x: 0, y: 0, z: -1 } },
    instants: { ready: 0, stroke: 1, relax: 2 },
    roles: [{ name: "giver", subject: "a" }, { name: "receiver", subject: "b" }],
    solid: true,
  },
});

/** A partner standing across the meeting, facing the acting performer. */
function across(body: IAutoMovieMotionHumanBody, subject: string): motionActionContext.IPartner {
  const stand = motionActionContext(body, {}, { subject, at: { x: 0, y: 0, z: 0.8 }, yaw: 180 });
  return {
    subject,
    body,
    plan: { end: 3, events: [], contacts: [], posture: () => stand.entry.posture, base: { kind: "standing" } },
  };
}

/** Where a hand's grip surface shows at a second of a compiled motion. */
function gripOf(context: IAutoMovieMotionHumanActionContext, motion: IAutoMovieMotionHumanPrepared) {
  const inputs = motion.inputs.map(({ target }) => AutoMovieMotionHumanFrame.prepareSample(context, { target }));
  const read = AutoMovieMotionHumanEvaluator.prepareRead(context.body, motion);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(context.body);
  const grip = AutoMovieMotionHumanHandFrame.prepareOfPose(context.body, "right", "grip");
  return (time: number): IAutoMovieVector3 =>
    grip(display(read(time, inputs.map((input) => requireMotionValue(input(time))), undefined, context.entry.posture))).point;
}

/**
 * Hands before the chest holding a tool in each, as handwork is done, with a
 * rack whose hook stands at this offset from the right tool.
 */
async function handwork(offset: IAutoMovieVector3): Promise<{
  context: IAutoMovieMotionHumanActionContext;
  hook: IAutoMovieVector3;
}> {
  const fixture = await heldToolContext();
  const held = fixture.context({});
  const tool = held.prop("tool").prop;
  const hook: IAutoMovieVector3 = AutoMovieGeometryVector3.add(tool.frame.position, offset);
  const rack: IAutoMovieMotionHumanProp = {
    subject: "rack",
    frame: { position: hook, rotation: tool.frame.rotation },
    points: {},
    affordances: [{ id: "hook", kind: "socket", frame: AutoMovieGeometryTransform.identity(), extent: null }],
  };
  return {
    context: motionActionContext(held.body, {}, {
      posture: held.entry.posture,
      props: [tool, held.prop("resting").prop, rack],
      holds: held.entry.holds,
      carried: { right: CARRIED, left: CARRIED },
    }),
    hook,
  };
}

/** The fixture's grip offset: each tool 25 mm out of the palm. */
const CARRIED = { position: { x: 0, y: -0.025, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

/**
 * Compile one operation and read a bone (the right wrist when absent) and the
 * tool that wrist carries.
 */
function show(
  context: IAutoMovieMotionHumanActionContext,
  operation: string,
  declared: unknown,
  link: AutoMovieHumanoidBone = "rightHand",
) {
  const motion = requireMotionValue(compile(context, operation, declared));
  const inputs = motion.inputs.map(({ target }) => AutoMovieMotionHumanFrame.prepareSample(context, { target }));
  const read = AutoMovieMotionHumanEvaluator.prepareRead(context.body, motion);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(context.body);
  const bones = context.body.poseResolution.prepareBones([link]);
  const wrist = (time: number): IAutoMovieRigidTransform => {
    const bone = bones.map(
      display(read(time, inputs.map((input) => requireMotionValue(input(time))), undefined, context.entry.posture)),
    )[AutoMovieGeometryBoneIndex[link]]!;
    return { position: bone.worldPosition, rotation: bone.worldRotation };
  };
  return {
    motion,
    wrist,
    held: (time: number): IAutoMovieVector3 => AutoMovieGeometryRigidTransform.prepareCompose(wrist(time))(CARRIED).position,
  };
}

/** One second held, then three to pass. */
const HOLD_PASS: readonly { name: Phase; length: number; fixed: boolean; event: boolean }[] = [
  { name: "hold", length: 1, fixed: true, event: false },
  { name: "pass", length: 3, fixed: true, event: false },
];

/** Compile one custody operation over the entered body on these phases. */
function compile(
  context: IAutoMovieMotionHumanActionContext,
  operation: string,
  declared: unknown,
  phases: readonly { name: string; length: number; fixed: boolean; event: boolean }[] = HOLD_PASS,
): Compiled {
  return AutoMovieMotionCompiler.human<string>({
    type: "human",
    timing: AutoMovieMotionHumanPhases.sequenceResult<string>({
      phases: phases.map((phase) => ({ ...phase })),
    }),
    base: { type: "entered", props: {} },
    parts: [{ type: "input", operation, index: 0 } as never],
    policy: {},
  })(context, { operands: [declared as never] });
}

/**
 * A standing performer whose hands enter holding the named props, with an
 * arrow, a bow and a chisel laid before them.
 */
function holding(
  body: IAutoMovieMotionHumanBody,
  holds: Partial<Record<AutoMovieHumanSide, string>>,
  rotation: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 },
): IAutoMovieMotionHumanActionContext {
  return motionActionContext(body, {}, {
    props: [
      prop("arrow", ["tail"], { nock: { x: 0, y: 0, z: 0 }, tip: { x: 0, y: 0, z: 0.8 } }, rotation),
      prop("bow", ["nock"], {}, rotation),
      prop("chisel", ["grip", "edge"], {}, rotation),
    ],
    holds,
  });
}

/** A prop before the performer with the named sockets and points. */
function prop(
  subject: string,
  sites: readonly string[],
  points: Record<string, IAutoMovieVector3>,
  rotation: IAutoMovieQuaternion,
): IAutoMovieMotionHumanProp {
  return {
    subject,
    frame: { position: { x: 0, y: 1, z: 0.5 }, rotation },
    points: Object.fromEntries(
      Object.entries(points).map(([name, point]) => [name, { point, normal: { x: 0, y: 1, z: 0 } }]),
    ),
    affordances: sites.map((id) => ({ id, kind: "socket" as const, frame: AutoMovieGeometryTransform.identity(), extent: null })),
  };
}

/** Each grip's hand and its share of the motion. */
function grips(motion: IAutoMovieMotionHumanPrepared): [string, number, number][] {
  return motion.contacts
    .filter(({ kind }) => kind === "grip")
    .map(({ part, start, end }) => [part, start, end]);
}

/** The first finding's kind and axis. */
function refusal(result: Compiled): [string, string] {
  assert.ok(!result.success, "the operation compiles");
  const finding = result.errors[0]!;
  return [finding.kind, finding.axis];
}
