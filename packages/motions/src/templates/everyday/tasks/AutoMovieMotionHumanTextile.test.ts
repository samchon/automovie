import assert from "node:assert/strict";
import {
  AutoMovieArchetypeCloth,
  AutoMovieArchetypeCord,
} from "@automovie/archetypes";
import type {
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";
import { describe, test } from "vitest";

import {
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanTextile,
} from "../../../index";
import { humanFixtureBody } from "../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../internal/test/motions/motionActionContext";
import { requireMotionValue } from "../../../internal/test/motions/requireMotionValue";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";

const ROTATION = { x: 0, y: 0, z: 0, w: 1 };
const PLACEMENT = { at: { x: 0, y: 1.17, z: 0.3 }, yaw: 0 };
const GRID: AutoMovieMotionHumanObject.ITextile = {
  columns: 3,
  rows: 5,
  friction: 0.4,
  solver: {
    fixedStepDuration: 1 / 480,
    referenceSpeed: 0.6,
    maxSteps: 4000,
    gravity: { x: 0, y: -9.80665, z: 0 },
    drag: 0.3,
    iterations: 4,
    stiffness: { structural: 1, shear: 0.8, bend: 0.2 },
    compliance: { structural: 0.000001, shear: 0.00002, bend: 0.0005 },
  },
};

function at(
  x: number,
  y: number,
  z: number,
): IAutoMovieMotionFrameTargetWorld {
  return {
    type: "world",
    transform: { position: { x, y, z }, rotation: ROTATION },
  };
}

function heldStroke(
  y: number,
  z: number,
): AutoMovieMotionHumanTextile.IStroke {
  return {
    seconds: 0.25,
    to: { left: at(0.24, y, z), right: at(-0.24, y, z) },
  };
}

function course(
  prop: IAutoMovieMotionHumanProp,
): AutoMovieMotionHumanTextile.ICourse {
  return {
    prop: prop.subject,
    approach: 0.25,
    hold: 0.25,
    withdraw: 0.25,
    grasp: {
      left: { particle: 0, at: at(0.24, 1.17, 0.29) },
      right: { particle: 4, at: at(-0.24, 1.17, 0.29) },
    },
  };
}

/** Read named event times from the public prepared motion. */
function watch(plan: IAutoMovieMotionHumanPrepared, names: string[]): number[] {
  return names.map((name) => {
    const event = plan.events.find((candidate) => candidate.name === name);
    assert.ok(event, `missing ${name}`);
    return event.time;
  });
}

describe("AutoMovieMotionHumanTextile", () => {
  test("folds a towel with two native material grips through lift and lay", async () => {
    const body = await humanFixtureBody("m-average");
    const towel = AutoMovieMotionHumanObject.textile(
      "towel",
      requireArchetypeFixture(
        AutoMovieArchetypeCloth.create({ model: "towel" }),
      ),
      PLACEMENT,
      GRID,
    );
    const params = {
      ...course(towel),
      lift: heldStroke(1.28, 0.29),
      fold: heldStroke(1.205, 0.44),
    };
    const context = motionActionContext(body, params, { props: [towel] });
    const plan = requireMotionValue(
      AutoMovieMotionHumanTextile.foldTowel(context),
    );
    assert.equal(plan.decisive, "folded");
    assert.deepEqual(
      watch(plan, ["grasped", "lifted", "folded", "released"]),
      [0.25, 0.5, 0.75, 1],
    );
    const grips = plan.contacts.filter(({ kind }) => kind === "grip");
    assert.deepEqual(
      grips.map(({ part }) => part).sort(),
      ["leftHand", "rightHand"],
      "both hands carry a material grip from grasped through folded",
    );
    assert.ok(
      grips.every(
        ({ start, end, support }) =>
          start === 0.25 && end === 1 && support.kind === "prop",
      ),
    );
    const farther = requireMotionValue(
      AutoMovieMotionHumanTextile.foldTowel({
        ...context,
        params: { ...params, fold: heldStroke(1.205, 0.55) },
      }),
    );
    assert.notDeepEqual(farther.tracks, plan.tracks);
  });

  test("opens, snaps and catches a sheet on its three authored keys", async () => {
    const body = await humanFixtureBody("m-average");
    const sheet = AutoMovieMotionHumanObject.textile(
      "sheet",
      requireArchetypeFixture(
        AutoMovieArchetypeCloth.create({ model: "sheet" }),
      ),
      PLACEMENT,
      GRID,
    );
    const props = {
      ...course(sheet),
      open: heldStroke(1.36, 0.29),
      snap: heldStroke(1.17, 0.45),
      catch: heldStroke(1.24, 0.36),
    };
    const context = motionActionContext(body, props, { props: [sheet] });
    const plan = requireMotionValue(
      AutoMovieMotionHumanTextile.shakeSheet(context),
    );
    assert.equal(plan.decisive, "snapped");
    assert.deepEqual(
      watch(plan, ["opened", "snapped", "caught", "released"]),
      [0.5, 0.75, 1, 1.25],
    );
    const faster = requireMotionValue(
      AutoMovieMotionHumanTextile.shakeSheet({
        ...context,
        params: { ...props, snap: { ...props.snap, seconds: 0.4 } },
      }),
    );
    assert.ok(faster.end > plan.end, "a slower snap lengthens the phrase");
  });

  test("draws a rope from its two material particles without taking the root", async () => {
    const body = await humanFixtureBody("m-average");
    const model = requireArchetypeFixture(
      AutoMovieArchetypeCord.create({ model: "rope" }),
    );
    const rope = AutoMovieMotionHumanObject.textile("rope", model, PLACEMENT, {
      ...GRID,
      columns: 1,
    });
    const props = { ...course(rope), pull: heldStroke(1.23, 0.15) };
    const context = motionActionContext(body, props, { props: [rope] });
    const plan = requireMotionValue(
      AutoMovieMotionHumanTextile.pullRope(context),
    );
    assert.equal(plan.decisive, "pulled");
    assert.deepEqual(
      watch(plan, ["grasped", "pulled", "released"]),
      [0.25, 0.5, 0.75],
    );
    assert.equal(plan.holds.length, 0, "a soft rope is not carried as a rigid hold");
    const grips = plan.contacts.filter(({ kind }) => kind === "grip");
    assert.equal(grips.length, 2);
    assert.deepEqual(
      grips.map(({ support }) =>
        support.kind === "prop" ? support.materialParticle : undefined,
      ).sort((a, b) => (a ?? -1) - (b ?? -1)),
      [0, 4],
      "each hand holds the particle the author named",
    );
    const rigid = AutoMovieMotionHumanObject.prop(
      rope.subject,
      model,
      PLACEMENT,
    );
    assert.ok(
      !AutoMovieMotionHumanTextile.pullRope(
        motionActionContext(body, props, { props: [rigid] }),
      ).success,
      "a rigid prop without soft particles cannot be pulled as cloth or cord",
    );
  });

  test("crosses, threads and cinches an anchored lace through two grips", async () => {
    const body = await humanFixtureBody("m-average");
    const model = requireArchetypeFixture(
      AutoMovieArchetypeCord.create({ model: "lace", diameter: 0.004 }),
    );
    const lace = AutoMovieMotionHumanObject.textile("lace", model, PLACEMENT, {
      ...GRID,
      columns: 1,
      anchors: [{ id: "eye", particle: 2, position: null }],
    });
    const props = {
      ...course(lace),
      cross: heldStroke(1.32, 0.33),
      thread: heldStroke(1.25, 0.39),
      cinch: heldStroke(1.27, 0.25),
    };
    const context = motionActionContext(body, props, { props: [lace] });
    const plan = requireMotionValue(
      AutoMovieMotionHumanTextile.tieShoelace(context),
    );
    assert.equal(plan.decisive, "cinched");
    assert.deepEqual(
      watch(plan, ["crossed", "threaded", "cinched", "released"]),
      [0.5, 0.75, 1, 1.25],
    );
    assert.equal(
      plan.contacts.filter(({ kind }) => kind === "grip").length,
      2,
    );
    const loose = AutoMovieMotionHumanObject.textile(
      lace.subject,
      model,
      PLACEMENT,
      { ...GRID, columns: 1 },
    );
    assert.ok(
      !AutoMovieMotionHumanTextile.tieShoelace(
        motionActionContext(body, props, { props: [loose] }),
      ).success,
      "an unanchored lace cannot tie around itself",
    );
  });

  test("waves a held staff flag through extended, reversed and settled poses", async () => {
    const body = await humanFixtureBody("m-average");
    const model = requireArchetypeFixture(
      AutoMovieArchetypeCloth.create({ model: "flag" }),
    );
    const staff = AutoMovieMotionHumanObject.prop("staff", model, PLACEMENT);
    const flag = AutoMovieMotionHumanObject.textile("flag", model, PLACEMENT, {
      ...GRID,
      staff: staff.subject,
    });
    const props: AutoMovieMotionHumanTextile.IWave = {
      flag: flag.subject,
      staff: staff.subject,
      side: "right",
      frame: at(0, 0, 0),
      outward: {
        seconds: 0.25,
        pose: {
          ...staff.frame,
          position: { ...staff.frame.position, x: -0.03 },
        },
      },
      inward: { seconds: 0.25, pose: staff.frame },
      settle: {
        seconds: 0.25,
        pose: {
          ...staff.frame,
          position: { ...staff.frame.position, z: 0.32 },
        },
      },
    };
    const options = {
      props: [staff, flag],
      holds: { right: staff.subject },
    };
    const context = motionActionContext(body, props, options);
    const plan = requireMotionValue(
      AutoMovieMotionHumanTextile.waveFlag(context),
    );
    assert.equal(plan.decisive, "reversed");
    assert.deepEqual(
      watch(plan, ["extended", "reversed", "settled"]),
      [0.25, 0.5, 0.75],
    );
    assert.ok(
      plan.holds.some(
        ({ prop, side }) => prop === staff.subject && side === "right",
      ),
      "the staff stays in the waving hand",
    );
    const slower = requireMotionValue(
      AutoMovieMotionHumanTextile.waveFlag({
        ...context,
        params: {
          ...props,
          outward: { ...props.outward, seconds: 0.4 },
        },
      }),
    );
    assert.deepEqual(
      watch(slower, ["extended", "reversed", "settled"]),
      [0.4, 0.65, 0.9],
    );
    const moved = requireMotionValue(
      AutoMovieMotionHumanTextile.waveFlag({
        ...context,
        params: {
          ...props,
          settle: {
            ...props.settle,
            pose: {
              ...staff.frame,
              position: { ...staff.frame.position, z: 0.5 },
            },
          },
        },
      }),
    );
    assert.notDeepEqual(
      moved.tracks,
      plan.tracks,
      "the authored closing staff pose moves the flag and arm",
    );
  });
});
