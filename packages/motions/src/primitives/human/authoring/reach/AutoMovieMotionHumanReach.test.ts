import { AutoMovieArchetypeDrinkware } from "@automovie/archetypes";
import {
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanObject, AutoMovieMotionHumanReach as Reach } from "../../../../index";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { here } from "../../../../internal/test/here";
import { humanPerformer, motionSession } from "../../../../internal/test/motions/humanPerformance";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";

const session = motionSession.file();
const location = here();

const BODIES = ["m-average", "f-small"] as const;
const IDENTITY = AutoMovieGeometryQuaternion.identity();
const RIGHT_POINT: IAutoMovieVector3 = { x: -0.2, y: 1.1, z: 0.45 };
const LEFT_POINT: IAutoMovieVector3 = { x: 0.2, y: 1.1, z: 0.45 };

const REACH_PHASES: readonly playHumanOperand.IPhase[] = [
  { name: "reach", length: 0.6 },
  { name: "hold", length: 0.6, event: true },
  { name: "back", length: 0.6, event: true },
];

function palmArm(side: AutoMovieHumanSide, point: IAutoMovieVector3) {
  const goal: IAutoMovieMotionHumanEffectorGoal = {
    effector: { type: "hand", side, surface: "palm" },
    target: { type: "world", transform: { position: point, rotation: IDENTITY } },
    align: "frame",
  };
  return {
    side,
    stages: [{ type: "goal" as const, goal, start: "hold", end: "back" }],
    start: "start",
    back: "end",
  };
}

function admit<P extends string>(
  operation: IAutoMovieMotionHumanOperand<P | "start" | "end">,
  phases: readonly IAutoMovieMotionHumanPhases.IPhase<P>[],
): void {
  const [action] = humanPerformer(location, "a", [{
    name: operation.type,
    law: {
      type: "human",
      timing: { type: "input" },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: operation.type, name: "reach" }],
      policy: {},
    },
    binding: { timing: { phases }, operands: { reach: operation } },
  }]).actions;
  assert.ok(action?.program.type === "program");
  const compiled = session().motion.author.program(action.program);
  if (!compiled.success) assert.fail(JSON.stringify(compiled.errors));
}

describe("AutoMovieMotionHumanReach", () => {
  test("two instantaneous goals cannot occupy the same cue even when their frames agree", () => {
    const arm = palmArm("right", RIGHT_POINT);
    const stage = { type: "goal", start: "hold", goal: arm.stages[0]!.goal } as const;
    assert.deepEqual(playHumanOperand({
      name: "coincident-arm-goals",
      location,
      phases: REACH_PHASES,
      declare: () => [Reach.arm<string>({ ...arm, stages: [stage, stage] })],
      promises: [{ type: "refuse", axis: "stages" }],
    }, session), []);
  });

  test("a lean preserves the requested arm reserve at a reachable palm target", () => {
    const arm = palmArm("right", RIGHT_POINT);
    const stage = arm.stages[0]!;
    const goal = { ...stage.goal, margin: { type: "share", share: 0.8 } as const };
    assert.deepEqual(playHumanOperand({
      name: "lean-with-reserve",
      location,
      phases: REACH_PHASES,
      declare: () => [Reach.arm<string>({ ...arm, recourse: ["lean"], stages: [{ ...stage, goal }] })],
      promises: [{
        type: "meet",
        a: { type: "socket", socket: "palmRight" },
        b: { type: "world", point: RIGHT_POINT },
        during: { type: "at", instants: [{ type: "event", subject: "a", event: "hold", action: "act" }] },
      }],
    }, session), []);
  });

  test("arm lays the palm on its world target through the hold and returns to entry on both bodies", () => {
    const cases = BODIES.map((body) => ({
      name: `reach-arm-${body}`,
      location,
      performers: [{ subject: "a", body }],
      phases: REACH_PHASES,
      declare: () => [Reach.arm<string>(palmArm("right", RIGHT_POINT))],
      promises: [
        {
          type: "meet",
          a: { type: "socket", socket: "palmRight" },
          b: { type: "world", point: RIGHT_POINT },
          during: {
            type: "between",
            from: { type: "event", subject: "a", event: "hold", action: "act" },
            to: { type: "event", subject: "a", event: "back", action: "act" },
          },
        } as IMotionFeaturePromise,
        {
          type: "travel",
          point: { type: "joint", bone: "rightHand" },
          from: { type: "film", bound: "start" },
          to: { type: "film", bound: "end" },
          measure: "distance",
          maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        } as IMotionFeaturePromise,
      ],
    }));
    assert.deepEqual(
      Object.fromEntries(cases.map((props) => [props.name, playHumanOperand(props, session)])),
      Object.fromEntries(cases.map(({ name }) => [name, []])),
    );
  });

  test("wipe draws the palm over the region toward the hand's own side on both bodies and both hands", () => {
    const at = (event: string) => ({ type: "event", subject: "a", event, action: "act" }) as const;
    const cases = BODIES.flatMap((body) => (["left", "right"] as const).map((side) => {
      const palm = { type: "region", region: side === "left" ? "palmLeft" : "palmRight" } as const;
      return {
        name: `reach-wipe-${side}-${body}`,
        location,
        performers: [{ subject: "a", body }],
        phases: REACH_PHASES,
        declare: () => [Reach.face<string>({ side, region: "forehead", contact: "wipe", start: "hold", end: "back" })],
        promises: [
          {
            type: "meet", on: "surface", a: palm, b: { type: "region", region: "forehead" },
            during: { type: "between", from: at("hold"), to: at("back") }, within: 0.01,
          },
          {
            // Half the breadth of either body's hand is more than 3 centimetres.
            type: "travel", point: palm, from: at("hold"), to: at("back"),
            along: { x: side === "left" ? 1 : -1, y: 0, z: 0 }, minimum: 0.03,
          },
        ] satisfies readonly IMotionFeaturePromise[],
      };
    }));
    assert.deepEqual(
      Object.fromEntries(cases.map((props) => [props.name, playHumanOperand(props, session)])),
      Object.fromEntries(cases.map(({ name }) => [name, []])),
    );
  });

  test("a wipe follows the way it is given", () => {
    const at = (event: string) => ({ type: "event", subject: "a", event, action: "act" }) as const;
    const palm = { type: "region", region: "palmRight" } as const;
    assert.deepEqual(playHumanOperand({
      name: "reach-wipe-down-the-cheek",
      location,
      phases: REACH_PHASES,
      declare: () => [Reach.wipe<string>({
        side: "right", region: "cheekRight", start: "hold", end: "back",
        stroke: { from: { up: { metres: 0.02 } }, to: { up: { metres: -0.02 } } },
      })],
      promises: [
        {
          type: "travel", point: palm, from: at("hold"), to: at("back"), measure: "height",
          minimum: -0.045, maximum: -0.025,
        },
        { type: "travel", point: palm, from: at("hold"), to: at("back"), minimum: 0.035, maximum: 0.045 },
      ],
    }, session), []);
  });

  test("drink holds the rim at the mouth while the cup is tipped and comes upright", () => {
    const at = (event: string) => ({ type: "event", subject: "a", event, action: "act" }) as const;
    const lip = { type: "site", prop: "cup", site: "lip" } as const;
    const middle = { type: "site", prop: "cup", site: "body" } as const;
    const cases = BODIES.map((body) => ({
      name: `reach-drink-${body}`,
      location,
      performers: [{ subject: "a", body }],
      props: [{
        ...AutoMovieMotionHumanObject.prop({
          id: "cup",
          location,
          subject: AutoMovieArchetypeDrinkware.create({
            location, kind: "cup", wall: 0.004, handleDiameter: 0.008, handleLoop: 0.025, handleOpening: 0.018, mass: 0.18,
          }, 1),
          frame: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
        }),
        held: { subject: "a", side: "right" as const, site: "body" },
      }],
      phases: [
        { name: "raise", length: 0.8 },
        { name: "atLips", length: 0.5, event: true },
        { name: "tipped", length: 0.6, event: true },
        { name: "righting", length: 0.5, event: true },
        { name: "upright", length: 0.8, event: true },
      ],
      declare: () => [Reach.drink<string>({
        side: "right", prop: "cup", site: "lip", start: "atLips",
        tip: { start: "tipped", end: "righting", degrees: 40 }, end: "upright",
      })],
      promises: [
        {
          type: "meet", a: lip, b: { type: "region", region: "mouth" },
          during: { type: "between", from: at("atLips"), to: at("upright") },
        },
        // The cup stands ahead of the lips, and its middle comes up as it is tipped about the rim.
        {
          type: "past", point: middle, of: lip, along: { x: 0, y: 0, z: 1 }, minimum: 0.02,
          during: { type: "at", instants: [at("atLips"), at("tipped"), at("righting"), at("upright")] },
        },
        { type: "travel", point: middle, from: at("atLips"), to: at("tipped"), measure: "height", minimum: 0.02 },
        { type: "travel", point: middle, from: at("tipped"), to: at("upright"), measure: "height", maximum: -0.02 },
      ] satisfies readonly IMotionFeaturePromise[],
    }));
    assert.deepEqual(
      Object.fromEntries(cases.map((props) => [props.name, playHumanOperand(props, session)])),
      Object.fromEntries(cases.map(({ name }) => [name, []])),
    );
  });

  test("both, meet, wrap, face, point, thread, openPalmReturn, overHead, strike, leg, side and travel declare valid reach operations", () => {
    const hold = [
      { name: "reach", length: 0.6, fixed: true, event: false },
      { name: "hold", length: 0.6, fixed: true },
      { name: "back", length: 0.6, fixed: true },
    ] as const;

    const both = Reach.both<string>({
      left: palmArm("left", LEFT_POINT),
      right: palmArm("right", RIGHT_POINT),
    });
    assert.equal(both.type, "reachBoth");
    admit(both, hold);

    const met = Reach.meet<string>({
      site: { type: "world", transform: { position: { x: 0, y: 1.2, z: 0.35 }, rotation: IDENTITY } },
      contact: "palms",
      times: { contact: "hold", release: "back", back: "end" },
    });
    assert.equal(met.type, "reachBoth");
    assert.equal(met.props.left.shape, "flat");
    admit(met, hold);

    const wrapped = Reach.wrap<string>({ partner: "b", side: "right", time: "hold", end: "back", back: "end" });
    assert.equal(wrapped.type, "reachArm");
    assert.equal(wrapped.props.keep?.onPartner?.region, "chestRight");
    admit(wrapped, hold);

    const face = Reach.face<string>({
      side: "right",
      region: "chin",
      contact: "touch",
      start: "hold",
      end: "back",
    });
    assert.equal(face.type, "reachFace");
    admit(face, hold);

    const pointed = Reach.point<string>({
      side: "right",
      target: { type: "world", transform: { position: { x: -0.8, y: 1.6, z: 2.5 }, rotation: IDENTITY } },
      times: { point: "hold", relax: "back" },
    });
    assert.equal(pointed.type, "reachPoint");
    admit(pointed, hold);

    const threaded = Reach.thread<string>({
      garment: "jacket",
      limb: "rightArm",
      opening: "rightSleeveOpening",
      direction: "on",
      times: { opening: "hold", clear: "back" },
    });
    assert.equal(threaded.type, "reachThread");
    admit(threaded, hold);

    const openPalm = Reach.openPalmReturn<string>({
      side: "right",
      target: { type: "world", transform: { position: RIGHT_POINT, rotation: IDENTITY } },
      time: "hold",
      holdEnd: "back",
    });
    assert.equal(openPalm.type, "reachOpenPalmReturn");
    admit(openPalm, hold);

    const overHead = Reach.overHead<string>({
      prop: "helmet",
      wear: "wear",
      times: { lifted: "reach", placed: "hold", release: "back" },
    });
    assert.equal(overHead.type, "reachOverHead");
    admit(overHead, hold);

    const struck = Reach.strike<string>({
      limb: "rightArm",
      effector: { type: "hand", side: "right", surface: "palm" },
      target: { type: "world", transform: { position: { x: -0.15, y: 1.35, z: 0.55 }, rotation: IDENTITY } },
      outcome: { type: "land" },
      speed: 4,
      start: "start",
      time: "hold",
      end: "end",
    });
    assert.equal(struck.type, "strike");
    admit(struck, hold);

    const leg = Reach.leg<string>({
      side: "right",
      stages: [{
        type: "goal",
        goal: {
          effector: { type: "foot", side: "right", point: "sole" },
          target: { type: "world", transform: { position: { x: -0.15, y: 0.35, z: 0.3 }, rotation: IDENTITY } },
          align: "frame",
        },
        start: "hold",
        end: "back",
      }],
      back: "end",
    });
    assert.equal(leg.type, "reachLeg");
    admit(leg, hold);

    const sided = Reach.side<string>(
      {
        type: "strain",
        goal: {
          goal: {
            effector: { type: "hand", side: "right", surface: "palm" },
            target: { type: "world", transform: { position: RIGHT_POINT, rotation: IDENTITY } },
            align: "frame",
          },
        },
      },
      Reach.arm<string>(palmArm("left", LEFT_POINT)),
      Reach.arm<string>(palmArm("right", RIGHT_POINT)),
    );
    assert.equal(sided.type, "sided");
    admit(sided, hold);

    const travel = Reach.travel({
      limb: "rightArm",
      side: "right",
      target: { type: "world", transform: { position: RIGHT_POINT, rotation: IDENTITY } },
    });
    assert.deepEqual(travel, {
      type: "effector",
      limb: "rightArm",
      side: "right",
      target: { type: "world", transform: { position: RIGHT_POINT, rotation: IDENTITY } },
    });
  });
});
