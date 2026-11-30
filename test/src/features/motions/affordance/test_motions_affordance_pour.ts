import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPour,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanOperate,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/** Rounding of a few sums and quotients of seconds. */
const ROUNDING: number = 1e-9;

/**
 * The pour law: the held jug's lip is carried above a fixed glass's mouth,
 * tipped, held while it flows, righted and carried back, the grip kept; the
 * liquid is accounted between the flow events.
 *
 * The average man stands holding a jug upright in his right hand; a glass
 * stands fixed 0.35 m ahead of him at waist height. Stages of 1, 0.5, 2, 0.5
 * and 1 s, a 60 degree tilt and an 8 cm gap; 500 ml in the jug, 200 ml poured
 * into an empty 300 ml glass.
 *
 * Scenarios:
 *
 * 1. A 1.5 tempo scales the stage openings and transfer over the resulting 7.5 s.
 *    `flowStart` is decisive and the right hand keeps the jug's grip. After
 *    seeking backwards the mid-flow posture replays exactly.
 * 2. At mid-flow 400 ml are left, 100 ml are caught and none spills. A glass
 *    already at 250 ml overflows by 150 ml at the end of that transfer.
 * 3. Refusals, each before any planning and on its typed axis: a 0.1 s stage or a
 *    total above 10 s before or after scaling on `timing`, a 20 degree tilt on
 *    `tilt`, a 0.3 m gap on `gap`, 600 ml asked of a 500 ml jug on `transferMl`
 *    (`parameter`); an entry on one foot on `base` (`base`); a glass that is
 *    not fixed on `target` and a jug without a lip on `source` (`affordance`).
 * 4. A certified recipient mouth is read once. Without the full rest proof, an
 *    out-of-reach later placement is reported at its approach stage.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the stage events, the decisive instant, the grip, the liquid balance, each refusal axis, the receiver proof and the replayed posture.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the registered law on a stored body with in-memory vessels and reads its events, contacts, postures and liquid balance.
 * @evidence contracts/development/testing.md#independent-expectations Events use the authored stage prefix sums, and liquid follows the declared flow interval and capacity.
 */
export async function test_motions_affordance_pour(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  // The jug rides the hand upright: its rotation in the hand undoes the
  // entry hand's world rotation.
  const hand: IAutoMovieQuaternion = AutoMovieMotionHumanFrame.at(
    motionActionContext(body, {}),
    { target: { type: "link", link: "rightHand" }, seconds: 0 },
  ).rotation;
  const grip: IAutoMovieRigidTransform = {
    position: { x: 0, y: -0.04, z: 0.03 },
    rotation: AutoMovieEngineQuaternion.inverse(hand),
  };
  const pour: typeof AutoMovieMotionHumanOperate.pour =
    AutoMovieMotionHumanOperate.pour;
  const params: IAutoMovieMotionHumanPour.IParams = {
    source: "jug",
    target: "glass",
    tilt: 60,
    gap: 0.08,
    timing: { approach: 1, tip: 0.5, flow: 2, right: 0.5, retreat: 1 },
    sourceMl: 500,
    targetMl: 0,
    capacityMl: 300,
    transferMl: 200,
  };
  const context = (
    p: IAutoMovieMotionHumanPour.IParams,
    options: IFixture = {},
  ): IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPour.IParams> =>
    motionActionContext(body, p, {
      start: 3,
      props: [options.jug ?? jug(), options.glass ?? glass()],
      ...(options.tempo === undefined ? {} : { tempo: options.tempo }),
      holds: { right: "jug" },
      carried: { right: grip },
      ...(options.oneFoot === true
        ? {
            supports: [
              {
                part: "leftFoot",
                kind: "plant",
                support: { kind: "ground" },
              },
            ],
          }
        : {}),
    });

  // 1. The stages, the decisive instant and the grip.
  const scale: number = 1.5;
  const scaled = context(params, { tempo: scale });
  const original: IAutoMovieMotionHumanPropReader = scaled.prop("glass");
  const mouthReads: number[] = [];
  const proofEnds: number[] = [];
  const mouth: IAutoMovieRigidTransform = {
    position: { x: -0.2, y: 0.95, z: 0.35 },
    rotation: AutoMovieEngineQuaternion.identity(),
  };
  const destination: IAutoMovieMotionHumanPropReader = {
    ...original,
    site: (_site, seconds) => {
      mouthReads.push(seconds);
      return mouth;
    },
    restsThrough: (seconds) => {
      proofEnds.push(seconds);
      return seconds <= scaled.start + 5 * scale;
    },
  };
  const occurrence = (
    reader: IAutoMovieMotionHumanPropReader,
  ): typeof scaled => ({
    ...scaled,
    prop: (name) => (name === "glass" ? reader : scaled.prop(name)),
  });
  const plan: IAutoMovieMotionHumanActionPlan = pour.plan(
    occurrence(destination),
  );
  const opening: [string, number][] = [
    ["approachStart", 0],
    ["tipStart", 1],
    ["flowStart", 1.5],
    ["flowEnd", 3.5],
    ["retreatStart", 4],
  ];
  TestValidator.predicate(
    "each stage opens at its scaled prefix sum",
    nclose(plan.duration, 5 * scale, ROUNDING) &&
      opening.every(([name, seconds]: [string, number]): boolean =>
        plan.events.some(
          (event: IAutoMovieMotionEvent): boolean =>
            event.name === name &&
            nclose(event.share * plan.duration, seconds * scale, ROUNDING),
        ),
      ),
  );
  TestValidator.predicate(
    "flowStart is decisive and the right hand keeps its grip on the jug",
    plan.contact === "flowStart" &&
      plan.contacts.some(
        (window): boolean =>
          window.part === "rightHand" &&
          window.kind === "grip" &&
          window.support?.kind === "prop" &&
          window.support.subject === "jug",
      ),
  );

  // 2. The liquid balance.
  const middle: IAutoMovieMotionHumanPour.ILiquid = pour.liquid(
    params,
    plan,
    2.5 * scale,
  );
  const brimming: IAutoMovieMotionHumanPour.ILiquid = pour.liquid(
    { ...params, targetMl: 250 },
    plan,
    5 * scale,
  );
  TestValidator.predicate(
    "half moved mid-flow, and a nearly full glass overflows",
    nclose(middle.sourceMl, 400, ROUNDING) &&
      nclose(middle.targetMl, 100, ROUNDING) &&
      middle.spillMl === 0 &&
      nclose(brimming.targetMl, 300, ROUNDING) &&
      nclose(brimming.spillMl, 150, ROUNDING),
  );

  // 3. Refusals.
  const refused = (
    p: IAutoMovieMotionHumanPour.IParams,
    options?: Parameters<typeof context>[1],
  ): AutoMovieMotionHumanRefusal | null =>
    captureRefusal(AutoMovieMotionHumanRefusal, () =>
      pour.plan(context(p, options)),
    );
  const cases: [string, string, AutoMovieMotionHumanRefusal | null][] = [
    [
      "parameter",
      "timing",
      refused({ ...params, timing: { ...params.timing, tip: 0.1 } }),
    ],
    ["parameter", "timing", refused(params, { tempo: 2.5 })],
    [
      "parameter",
      "timing",
      refused(
        {
          ...params,
          timing: {
            approach: 2.5,
            tip: 2.5,
            flow: 2.5,
            right: 2.5,
            retreat: 2.5,
          },
        },
        { tempo: 0.5 },
      ),
    ],
    ["parameter", "tilt", refused({ ...params, tilt: 20 })],
    ["parameter", "gap", refused({ ...params, gap: 0.3 })],
    ["parameter", "transferMl", refused({ ...params, transferMl: 600 })],
    ["base", "base", refused(params, { oneFoot: true })],
    [
      "affordance",
      "target",
      refused(params, { glass: { ...glass(), fixed: false } }),
    ],
    [
      "affordance",
      "source",
      refused(params, { jug: { ...jug(), affordances: [] } }),
    ],
  ];
  for (const [kind, axis, refusal] of cases)
    TestValidator.predicate(
      `refused on ${axis}`,
      refusal !== null && refusal.kind === kind && refusal.axis === axis,
    );

  // 4. Replay and recipient placement.
  const flow: number = 2.5 * scale;
  const tipped = plan.posture(flow);
  plan.posture(5 * scale);
  plan.posture(0);
  TestValidator.predicate(
    "out-of-order reads replay the same posture",
    JSON.stringify(tipped) === JSON.stringify(plan.posture(flow)),
  );
  TestValidator.predicate(
    `the fixed recipient's mouth is bound once (read ${mouthReads.length} times)`,
    mouthReads.length === 1 &&
      mouthReads[0] === scaled.start &&
      proofEnds.length === 1 &&
      nclose(proofEnds[0]!, scaled.start + 5 * scale, ROUNDING),
  );
  const laterPlacement: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      pour.plan(
        occurrence({
          ...original,
          site: (_site, seconds) =>
            seconds === scaled.start
              ? mouth
              : { ...mouth, position: { ...mouth.position, x: -2 } },
          restsThrough: (seconds) => seconds <= scaled.start,
        }),
      ),
  );
  TestValidator.predicate(
    "the first stage reads a later placement when rest is unproven",
    laterPlacement?.kind === "reach" &&
      laterPlacement.axis === "stages[0].goal.target",
  );
}

interface IFixture {
  jug?: IAutoMovieMotionHumanProp;
  glass?: IAutoMovieMotionHumanProp;
  oneFoot?: boolean;
  tempo?: number;
}

/*
 * A movable jug with a rim lip 5 cm off its axis, 20 cm up.
 */
function jug(): IAutoMovieMotionHumanProp {
  return {
    subject: "jug",
    frame: {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
    points: {},
    shapes: [],
    affordances: [site("lip", "ledge", 0, 0.2, 0.05)],
  };
}

/*
 * A fixed glass 0.35 m ahead at waist height, its mouth 10 cm up and its rim
 * 3.5 cm from the mouth's centre.
 */
function glass(): IAutoMovieMotionHumanProp {
  return {
    subject: "glass",
    fixed: true,
    frame: {
      position: { x: -0.2, y: 0.85, z: 0.35 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
    points: {},
    shapes: [],
    affordances: [
      site("mouth", "socket", 0, 0.1, 0),
      site("lip", "ledge", 0, 0.1, 0.035),
    ],
  };
}

/*
 * An affordance at a point of its prop, unrotated.
 */
function site(
  id: string,
  kind: "ledge" | "socket",
  x: number,
  y: number,
  z: number,
): IAutoMovieAffordance {
  return {
    id,
    kind,
    frame: {
      translation: { x, y, z },
      rotation: AutoMovieEngineQuaternion.identity(),
      scale: { x: 1, y: 1, z: 1 },
    },
    extent: null,
  };
}
