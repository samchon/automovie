import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
  IAutoMovieVector3,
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
 * The performer holds a small jug upright in his right hand with the spout
 * toward his centreline. The fixed glass's mouth is 14 cm forward, 3.5 cm
 * toward the centre and 4 cm down from the entry lip. Stages of 1.4, 0.9, 1,
 * 0.9 and 1.4 s, a 45 degree tilt and an 8 cm gap; 500 ml in the jug, 200 ml
 * poured into an empty 300 ml glass.
 *
 * Scenarios:
 *
 * 1. A 1.5 tempo scales the stage openings and transfer over the resulting 8.4 s.
 *    `flowStart` is decisive and the right hand keeps the jug's grip. After
 *    seeking backwards the mid-flow posture replays exactly. The displayed jug
 *    tips toward its spout through 22.5 to 45 degrees and rights again, its lip
 *    staying within a millimetre of the point above the mouth.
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
 * @evidence contracts/development/common.md#meaningful-documentation Names the events, grip, lip placement, tilt, liquid balance, refusal axes, receiver proof and replayed posture.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the registered law on a stored body with in-memory vessels and inspects the displayed lip, grip, attitude, events, refusals and liquid balance.
 * @evidence contracts/development/testing.md#independent-expectations The lip is reconstructed from the displayed wrist and the authored attachment; expected attitudes follow the fixture's spout direction and stage angles; the clock and liquid follow the authored times and capacity.
 */
export async function test_motions_affordance_pour(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  // The jug rides the hand upright with its spout facing world +X.
  const hand: IAutoMovieQuaternion = AutoMovieMotionHumanFrame.at(
    motionActionContext(body, {}),
    { target: { type: "link", link: "rightHand" }, seconds: 0 },
  ).rotation;
  const grip: IAutoMovieRigidTransform = {
    position: { x: 0, y: -0.04, z: 0.03 },
    rotation: AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.inverse(hand),
      AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 1, z: 0 }, 90),
    ),
  };
  const pour: typeof AutoMovieMotionHumanOperate.pour =
    AutoMovieMotionHumanOperate.pour;
  const params: IAutoMovieMotionHumanPour.IParams = {
    source: "jug",
    target: "glass",
    tilt: 45,
    gap: 0.08,
    timing: { approach: 1.4, tip: 0.9, flow: 1, right: 0.9, retreat: 1.4 },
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
  const duration: number = 5.6 * scale;
  const entered: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
    context(params),
    { target: { type: "site", entity: "jug", site: "lip" }, seconds: 0 },
  );
  const mouth: IAutoMovieRigidTransform = {
    position: AutoMovieEngineVector3.add(entered.position, {
      x: 0.035,
      y: -0.04,
      z: 0.14,
    }),
    rotation: AutoMovieEngineQuaternion.identity(),
  };
  const scaled = context(params, {
    tempo: scale,
    glass: glass(mouth.position),
  });
  const original: IAutoMovieMotionHumanPropReader = scaled.prop("glass");
  const mouthReads: number[] = [];
  const proofEnds: number[] = [];
  const destination: IAutoMovieMotionHumanPropReader = {
    ...original,
    site: (_site, seconds) => {
      mouthReads.push(seconds);
      return mouth;
    },
    restsThrough: (seconds) => {
      proofEnds.push(seconds);
      return seconds <= scaled.start + duration + ROUNDING;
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
    ["tipStart", 1.4],
    ["flowStart", 2.3],
    ["flowEnd", 3.3],
    ["retreatStart", 4.2],
  ];
  TestValidator.predicate(
    "each stage opens at its scaled prefix sum",
    nclose(plan.duration, duration, ROUNDING) &&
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

  const intendedLip: IAutoMovieVector3 = {
    ...mouth.position,
    y: mouth.position.y + params.gap,
  };
  for (const [seconds, degrees] of [
    [1.4, 0],
    [1.85, 22.5],
    [2.3, 45],
    [2.8, 45],
    [3.3, 45],
    [3.75, 22.5],
    [4.2, 0],
  ] as const) {
    const wrist: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
      scaled,
      {
        target: { type: "link", link: "rightHand" },
        seconds: seconds * scale,
        before: plan.posture,
      },
    );
    const orientation: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.multiply(wrist.rotation, grip.rotation);
    const lip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      wrist.position,
      AutoMovieEngineVector3.add(
        AutoMovieEngineQuaternion.rotateVector(wrist.rotation, grip.position),
        AutoMovieEngineQuaternion.rotateVector(orientation, LIP),
      ),
    );
    const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      orientation,
      { x: 0, y: 1, z: 0 },
    );
    const spout: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      orientation,
      { x: 0, y: 0, z: 1 },
    );
    const radians: number = (degrees * Math.PI) / 180;
    const allowance: number = degrees === 0 ? 10 : 1;
    TestValidator.predicate(
      `at ${seconds}s the jug tips by ${degrees}° with its lip 8 cm over the glass`,
      AutoMovieEngineVector3.distance(lip, intendedLip) <= 0.001 &&
        up.x * Math.sin(radians) + up.y * Math.cos(radians) >=
          Math.cos((allowance * Math.PI) / 180) &&
        (degrees === 0 || spout.y <= -Math.sin(radians - Math.PI / 180)),
    );
  }

  // 2. The liquid balance.
  const midFlow: number = 2.8 * scale;
  const middle: IAutoMovieMotionHumanPour.ILiquid = pour.liquid(
    params,
    plan,
    midFlow,
  );
  const brimming: IAutoMovieMotionHumanPour.ILiquid = pour.liquid(
    { ...params, targetMl: 250 },
    plan,
    duration,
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
  const tipped = plan.posture(midFlow);
  plan.posture(duration);
  plan.posture(0);
  TestValidator.predicate(
    "out-of-order reads replay the same posture",
    JSON.stringify(tipped) === JSON.stringify(plan.posture(midFlow)),
  );
  TestValidator.predicate(
    `the fixed recipient's mouth is bound once (read ${mouthReads.length} times)`,
    mouthReads.length === 1 &&
      mouthReads[0] === scaled.start &&
      proofEnds.length === 1 &&
      nclose(proofEnds[0]!, scaled.start + duration, ROUNDING),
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

/* A compact jug's spout 4 cm off its axis and 8 cm up. */
const LIP: IAutoMovieVector3 = { x: 0, y: 0.08, z: 0.04 };

function jug(): IAutoMovieMotionHumanProp {
  return {
    subject: "jug",
    frame: {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
    points: {},
    shapes: [],
    affordances: [site("lip", "ledge", LIP.x, LIP.y, LIP.z)],
  };
}

/*
 * A fixed glass with its mouth 10 cm up and its rim 3.5 cm from the mouth.
 */
function glass(
  at: IAutoMovieVector3 = { x: -0.2, y: 0.95, z: 0.35 },
): IAutoMovieMotionHumanProp {
  return {
    subject: "glass",
    fixed: true,
    frame: {
      position: { ...at, y: at.y - 0.1 },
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
