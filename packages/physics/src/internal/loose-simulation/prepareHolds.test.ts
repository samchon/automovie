import type { IAutoMovieQuaternion, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { createFindingReport } from "../findings/createFindingReport";
import { STATE } from "../free-flight/STATE";
import { FRAME } from "../influence/FRAME";
import { prepareFrameRule } from "../influence/prepareFrameRule";
import { writeStillFrame } from "../influence/writeStillFrame";
import type { IEndReader } from "./IEndReader";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseRigid } from "./ILooseRigid";
import { createStillMove } from "./createStillMove";
import { prepareHolds } from "./prepareHolds";
import { readHold } from "./readHold";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const HERE: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY };
const NONE: Omit<ILooseEnd, "own"> = { points: [], weights: [], mover: -1, rigid: -1, shift: -1, index: -1 };

function still(position: IAutoMovieVector3 = { x: 0, y: 0, z: 0 }, rotation: IAutoMovieQuaternion = IDENTITY): Float64Array {
  const frame: Float64Array = new Float64Array(FRAME);
  writeStillFrame({ position, rotation }, frame, 0);
  return frame;
}

function makeEnd(
  rule: AutoMoviePhysicsInfluencePreparing.IFrameMade.Rule | undefined,
  members: readonly { readonly end: ILooseEnd; readonly weight: number }[],
): ILooseEnd {
  return {
    ...NONE,
    own: still(),
    made: {
      statement: 1,
      members,
      rule: prepareFrameRule(rule, members.map(({ weight }) => weight)),
    },
  };
}

function minimalProps(
  holds: readonly AutoMoviePhysicsLooseSimulation.IHold[],
): AutoMoviePhysicsLooseSimulation.IProps {
  return {
    bodies: [],
    led: [],
    holds,
    contacts: [],
    changes: [],
    laws: [],
    gravity: { x: 0, y: -9.81, z: 0 },
    tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
    interval: { start: 0, end: 1 },
    start: [],
    most: 100,
  };
}

describe("Carrier membership in prepareHolds and readHold", (): void => {
  const rigidEnd = (rigid: number): ILooseEnd => ({ ...NONE, rigid, own: still() });
  const ledEnd = (mover: number): ILooseEnd => ({ ...NONE, mover, own: still() });
  const linkSpec = (body: number): AutoMoviePhysicsInfluencePreparing.IFrameOnLink => ({
    type: "link",
    body,
    link: 0,
    at: HERE,
  });

  function runPrepare(
    endA: ILooseEnd,
    endB: ILooseEnd,
    directions: Float64Array = new Float64Array(0),
  ) {
    const report = createFindingReport("prepareHolds");
    const hold: AutoMoviePhysicsLooseSimulation.IHold = {
      statement: 7,
      during: { start: 0, end: 1 },
      a: { type: "made", members: [{ end: linkSpec(0), weight: 1 }], at: HERE },
      b: linkSpec(1),
      directions,
      turns: true,
      breaks: null,
    };
    const readEnd: IEndReader = (_statement, end) => (end.type === "made" ? endA : endB);
    const holds = prepareHolds(report, minimalProps([hold]), [], readEnd, () => null);
    return { holds, findings: report.findings };
  }

  test("aligned with simulated attitude has no turned carrier so rotational hold conflicts", (): void => {
    const alignedLedPlace = makeEnd({ type: "aligned" }, [
      { end: ledEnd(0), weight: 1 },
      { end: rigidEnd(0), weight: 0 },
    ]);
    const { holds, findings } = runPrepare(alignedLedPlace, ledEnd(1));
    assert.equal(holds.length, 0);
    assert.equal(findings.length, 1);
    assert.equal(findings[0]!.kind, "conflict");

    // Even when place is simulated, aligned leaves rotational rows zero; translational holds survive with turns disabled.
    const alignedSimPlace = makeEnd({ type: "aligned" }, [
      { end: rigidEnd(0), weight: 1 },
      { end: rigidEnd(1), weight: 0 },
    ]);
    const withDir = runPrepare(alignedSimPlace, ledEnd(1), new Float64Array([1, 0, 0]));
    assert.equal(withDir.holds.length, 1);
    assert.equal(withDir.holds[0]!.turns, false);
    assert.equal(withDir.findings.length, 1);
    assert.equal(withDir.findings[0]!.kind, "conflict");
  });

  test("carried checks only its active carrier (weight > 0) for rotational holds", (): void => {
    const carriedOnLed = makeEnd({ type: "carried" }, [
      { end: rigidEnd(0), weight: 0 },
      { end: rigidEnd(1), weight: 0 },
      { end: ledEnd(0), weight: 1 },
    ]);
    const onLed = runPrepare(carriedOnLed, ledEnd(1));
    assert.equal(onLed.holds.length, 0);
    assert.equal(onLed.findings.length, 1);
    assert.equal(onLed.findings[0]!.kind, "conflict");

    const carriedOnSim = makeEnd({ type: "carried" }, [
      { end: ledEnd(0), weight: 0 },
      { end: ledEnd(1), weight: 0 },
      { end: rigidEnd(0), weight: 1 },
    ]);
    const onSim = runPrepare(carriedOnSim, ledEnd(1));
    assert.equal(onSim.findings.length, 0);
    assert.equal(onSim.holds.length, 1);
    assert.equal(onSim.holds[0]!.turns, true);
  });

  test("readHold ignores aimed zero-weight members for aligned and carried, while respecting aimed carrier", (): void => {
    const rigids: readonly ILooseRigid[] = [0, 1].map((body) => ({
      index: body,
      body,
      link: 0,
      mass: 1,
      outside: null,
      reach: 1,
      shape: { firm: true, stands: (): boolean => true, read: (_second: number, out: Float64Array): void => { out.fill(0); } },
    }));
    const movers = [
      { body: 9, link: 0, move: createStillMove(still({ x: 5, y: 0, z: 0 }), 0) },
      { body: 10, link: 0, move: createStillMove(still({ x: -3, y: 1, z: 0 }), 0) },
    ];
    const states: Float64Array = new Float64Array(STATE * 2);
    states.set([0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0], 0);
    states.set([1, 2, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0], STATE);
    const empty: Float64Array = new Float64Array(0);
    const one = { movers, rigids, shifts: [], distance: 0.001, report: createFindingReport("readHold") };

    const aimedOnRigid = makeEnd(
      { type: "aimed", axis: { x: 1, y: 0, z: 0 }, upright: null },
      [{ end: rigidEnd(0), weight: 1 }, { end: ledEnd(0), weight: 0 }],
    );
    const aimedOnLed = makeEnd(
      { type: "aimed", axis: { x: 1, y: 0, z: 0 }, upright: null },
      [{ end: ledEnd(1), weight: 1 }, { end: ledEnd(0), weight: 0 }],
    );

    // Aligned with aimed share-0 attitude must not soften a rigid rotational hold.
    const alignedAimedAttitude = makeEnd({ type: "aligned" }, [
      { end: rigidEnd(0), weight: 1 },
      { end: aimedOnLed, weight: 0 },
    ]);
    const alignedReading = readHold(one, { a: alignedAimedAttitude, b: rigidEnd(1) }, empty, states, 0);
    assert.equal(alignedReading.bare, false);
    assert.equal(alignedReading.soft, false);

    // Carried with aimed zero-weight carried/from on a plain rigid carrier must not soften.
    const carriedAimedNonCarriers = makeEnd({ type: "carried" }, [
      { end: aimedOnLed, weight: 0 },
      { end: aimedOnLed, weight: 0 },
      { end: rigidEnd(0), weight: 1 },
    ]);
    const rigidCarrierReading = readHold(one, { a: carriedAimedNonCarriers, b: rigidEnd(1) }, empty, states, 0);
    assert.equal(rigidCarrierReading.bare, false);
    assert.equal(rigidCarrierReading.soft, false);

    // Carried whose active carrier (weight 1) is aimed must soften the hold.
    const carriedAimedCarrier = makeEnd({ type: "carried" }, [
      { end: ledEnd(0), weight: 0 },
      { end: ledEnd(1), weight: 0 },
      { end: aimedOnRigid, weight: 1 },
    ]);
    const aimedCarrierReading = readHold(one, { a: carriedAimedCarrier, b: rigidEnd(1) }, empty, states, 0);
    assert.equal(aimedCarrierReading.bare, false);
    assert.equal(aimedCarrierReading.soft, true);
    assert.deepEqual(one.report.findings, []);
  });
});
