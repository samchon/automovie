import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPour,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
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
 * and 1 s, a 60 degree tilt and an 8 cm gap; 500 ml in the jug, 200 ml
 * poured into an empty 300 ml glass.
 *
 * Scenarios:
 *
 * 1. The plan's events are the stage openings at the prefix sums of the
 *    authored lengths over the 5 s duration, the decisive instant is
 *    `flowStart`, and the right hand keeps its grip on the jug. A 1.5 tempo
 *    scale stretches the total and every stage, including the transfer.
 * 2. Mid-flow, at 2.5 s, half the transfer has moved: 400 ml left, 100 ml
 *    caught, nothing spilt; into a glass already at 250 ml, the full transfer
 *    overflows by 150 ml.
 * 3. Refusals, each before any planning and on its typed axis: a 0.1 s stage
 *    or a total above 10 s before or after scaling on `timing`, a 20 degree
 *    tilt on `tilt`, a 0.3 m gap on `gap`, 600 ml
 *    asked of a 500 ml jug on `transferMl` (`parameter`); an entry on one foot
 *    on `base` (`base`); a glass that is not fixed on `target` and a jug
 *    without a lip on `source` (`affordance`).
 * 4. The same context planned twice gives the same events and posture.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the stage events, the decisive instant, the grip, the liquid balance, each refusal axis and determinism.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the registered law on a stored body with in-memory vessels and reads its events, contacts, postures and liquid balance.
 * @evidence contracts/development/testing.md#independent-expectations Event shares are prefix sums of the authored stages over their total; volumes are the linear transfer between the flow events clamped by the glass's room.
 */
export async function test_motions_affordance_pour(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  // The jug rides the hand upright: its rotation in the hand undoes the
  // entry hand's world rotation.
  const hand: IAutoMovieQuaternion = AutoMovieMotionHumanFrame.at(
    motionActionContext(body, {}),
    { target: { type: "link", link: "rightHand" }, seconds: 0 },
  ).rotation;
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
      props: [options.jug ?? jug(), options.glass ?? glass()],
      ...(options.tempo === undefined ? {} : { tempo: options.tempo }),
      holds: { right: "jug" },
      carried: {
        right: {
          position: { x: 0, y: -0.04, z: 0.03 },
          rotation: AutoMovieEngineQuaternion.inverse(hand),
        },
      },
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
  const plan: IAutoMovieMotionHumanActionPlan = pour.plan(context(params));
  const opening: [string, number][] = [
    ["approachStart", 0],
    ["tipStart", 1],
    ["flowStart", 1.5],
    ["flowEnd", 3.5],
    ["retreatStart", 4],
  ];
  const slower: IAutoMovieMotionHumanActionPlan = pour.plan(
    context(params, { tempo: 1.5 }),
  );
  for (const [planned, scale] of [[plan, 1], [slower, 1.5]] as const)
    TestValidator.predicate(
      `each stage opens at its scaled prefix sum at tempo ${scale}`,
      nclose(planned.duration, 5 * scale, ROUNDING) &&
        opening.every(([name, seconds]: [string, number]): boolean =>
          planned.events.some(
            (event: IAutoMovieMotionEvent): boolean =>
              event.name === name &&
              nclose(event.share * planned.duration, seconds * scale, ROUNDING),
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
  const middle: IAutoMovieMotionHumanPour.ILiquid = pour.liquid(params, plan, 2.5);
  const brimming: IAutoMovieMotionHumanPour.ILiquid = pour.liquid(
    { ...params, targetMl: 250 },
    plan,
    5,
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
    captureRefusal(AutoMovieMotionHumanRefusal, () => pour.plan(context(p, options)));
  const cases: [string, string, AutoMovieMotionHumanRefusal | null][] = [
    ["parameter", "timing", refused({ ...params, timing: { ...params.timing, tip: 0.1 } })],
    ["parameter", "timing", refused(params, { tempo: 2.5 })],
    [
      "parameter",
      "timing",
      refused({
        ...params,
        timing: { approach: 2.5, tip: 2.5, flow: 2.5, right: 2.5, retreat: 2.5 },
      }, { tempo: 0.5 }),
    ],
    ["parameter", "tilt", refused({ ...params, tilt: 20 })],
    ["parameter", "gap", refused({ ...params, gap: 0.3 })],
    ["parameter", "transferMl", refused({ ...params, transferMl: 600 })],
    ["base", "base", refused(params, { oneFoot: true })],
    ["affordance", "target", refused(params, { glass: { ...glass(), fixed: false } })],
    ["affordance", "source", refused(params, { jug: { ...jug(), affordances: [] } })],
  ];
  for (const [kind, axis, refusal] of cases)
    TestValidator.predicate(
      `refused on ${axis}`,
      refusal !== null && refusal.kind === kind && refusal.axis === axis,
    );

  // 4. Determinism.
  const again: IAutoMovieMotionHumanActionPlan = pour.plan(context(params));
  TestValidator.predicate(
    "the same context plans the same events and posture",
    JSON.stringify(again.events) === JSON.stringify(plan.events) &&
      JSON.stringify(again.posture(2.5)) === JSON.stringify(plan.posture(2.5)),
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
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieEngineQuaternion.identity() },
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
