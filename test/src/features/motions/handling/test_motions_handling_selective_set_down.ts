import {
  AutoMovieArchetypeDie,
  AutoMovieArchetypeTable,
} from "@automovie/archetypes";
import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieComposition,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionHumanSelectiveSetDown,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanSelectiveSetDown,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";
import assert from "node:assert/strict";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";
import { qclose } from "../../internal/qclose";
import { vclose } from "../../internal/vclose";

/**
 * Selectively set down one of two selected loose tabletop items.
 *
 * Scenarios:
 *
 * 1. The worker's right hand collects both dice while its left hand keeps a
 *    separate item: it pinches the retained die and moves it into the palm,
 *    then pinches the selected die. The right hand transports separate rigid
 *    offsets, leaves the selected die on its mark, then takes the retained die
 *    to another mark through an ordinary following action.
 * 2. The default action refuses a second pickup by an occupied side. This law
 *    refuses an unknown prop and an infeasible geometric mark.
 * 3. The mounted stack remains a separate case. Its bottom die carries the top,
 *    and the other hand peels and places the top without releasing the bottom
 *    die.
 */
export async function test_motions_handling_selective_set_down(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const board = AutoMovieArchetypeTable.create({ kind: "workbench" });
  const tableAt: IAutoMovieVector3 = { x: 0, y: 0, z: 0.72 };
  const top: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    tableAt,
    board.affordances.find((site): boolean => site.id === "top")!.frame
      .translation,
  );
  const table: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "bench",
    board,
    { at: tableAt, yaw: 0, fixed: true },
  );
  const first: IAutoMovieMotionHumanProp = die("chosen", {
    x: -0.28,
    y: top.y,
    z: 0.48,
  });
  const second: IAutoMovieMotionHumanProp = die("keeper", {
    x: -0.18,
    y: top.y,
    z: 0.49,
  });
  const other: IAutoMovieMotionHumanProp = die("other", {
    x: 0.26,
    y: top.y,
    z: 0.47,
  });
  const selectedMark: IAutoMovieVector3 = { x: -0.29, y: 0, z: -0.12 };
  const retainedMark: IAutoMovieVector3 = {
    x: -0.06,
    y: top.y,
    z: 0.61,
  };
  const params: IAutoMovieMotionHumanSelectiveSetDown.IStage = {
    id: "two-dice",
    performer: "worker",
    hand: "right",
    selected: { prop: first.subject, grip: "grip" },
    retained: { prop: second.subject, grip: "grip" },
    table: { prop: table.subject, face: "top", mark: selectedMark },
  };
  function film(
    composition: IAutoMovieComposition,
    props: readonly IAutoMovieMotionHumanProp[],
    laws: readonly IAutoMovieMotionHumanActionLaw[] = [],
  ): AutoMovieMotionHumanPerformance {
    return new AutoMovieMotionHumanPerformance({
      seed: "two-loose-dice",
      performers: [
        {
          subject: "worker",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [...props],
      laws: [...laws],
      composition,
    });
  }
  const base = AutoMovieMotionHumanChain.subject("worker").stand({
    hold: 0.3,
    sway: 0,
  });
  const left = base.pickUp({
    prop: other.subject,
    hand: "left",
    handle: "grip",
    lift: 0.06,
  });
  const follow = AutoMovieMotionHumanChain.subject("worker")
    .stand({ hold: 0.2, sway: 0 })
    .putDown({ prop: second.subject, hand: "right", to: retainedMark });
  const staged: AutoMovieMotionHumanSelectiveSetDown.IStaged =
    AutoMovieMotionHumanSelectiveSetDown.stage(params);
  const playback: AutoMovieMotionHumanPerformance = film(
    { type: "sequence", parts: [left.node, staged.chain.node, follow.node] },
    [table, first, second, other],
    [staged.law],
  );
  const chosenGrip: number = playback.instant({
    of: params.id,
    event: "selectedGrip",
  });
  const keeperGrip: number = playback.instant({
    of: params.id,
    event: "retainedGrip",
  });
  const settled: number = playback.instant({ of: params.id, event: "settled" });
  const released: number = playback.instant({
    of: params.id,
    event: "release",
  });
  const action: IAutoMovieMotionHumanSegment = playback
    .segments("worker")
    .find((part): boolean => part.id === params.id)!;
  assert.ok(
    action.entryTime < keeperGrip &&
      keeperGrip < chosenGrip &&
      chosenGrip < settled &&
      settled < released &&
      released < action.end,
  );
  TestValidator.equals(
    "two named right-hand contacts",
    action.plan.contacts
      .filter(
        (window): boolean =>
          window.part === "rightHand" && window.kind === "grip",
      )
      .map((window): string | null =>
        window.support.kind === "prop" ? window.support.subject : null,
      ),
    [first.subject, second.subject],
  );

  const step: number = 1e-6;
  const contact: number = 0.001;
  const one: IAutoMovieRigidTransform = playback.prop(
    first.subject,
    action.entryTime,
  );
  const two: IAutoMovieRigidTransform = playback.prop(
    second.subject,
    action.entryTime,
  );
  samePose(
    "the selected die starts loose",
    one,
    playback.prop(first.subject, chosenGrip - step),
    contact,
  );
  samePose(
    "the retained die waits for its own closure",
    two,
    playback.prop(second.subject, keeperGrip - step),
    contact,
  );
  const a: IAutoMovieRigidTransform = wristOffset(
    playback,
    first.subject,
    "rightHand",
    chosenGrip + step,
  );
  // The retained die rides stored in the palm by the time the selected one is
  // pinched; from there each keeps its own lock.
  const b: IAutoMovieRigidTransform = wristOffset(
    playback,
    second.subject,
    "rightHand",
    chosenGrip + step,
  );
  const leftHeld: IAutoMovieRigidTransform = wristOffset(
    playback,
    other.subject,
    "leftHand",
    action.entryTime,
  );
  for (const seconds of [
    chosenGrip + step,
    (chosenGrip + settled) / 2,
    settled - step,
  ]) {
    samePose(
      "selected die follows its own lock on the common wrist",
      a,
      wristOffset(playback, first.subject, "rightHand", seconds),
      contact,
    );
    samePose(
      "retained die follows its distinct lock on the common wrist",
      b,
      wristOffset(playback, second.subject, "rightHand", seconds),
      contact,
    );
    TestValidator.predicate(
      "the two actual box solids stay separated",
      AutoMovieEnginePhysics.physicalShapePairDistance(
        playback.prop(first.subject, seconds),
        first.shapes![0]!,
        playback.prop(second.subject, seconds),
        second.shapes![0]!,
      ) > contact,
    );
  }
  const resting: IAutoMovieRigidTransform = playback.prop(
    first.subject,
    settled + step,
  );
  samePose(
    "table mount is continuous",
    resting,
    playback.prop(first.subject, settled - step),
    contact,
  );
  for (const seconds of [
    released - step,
    released + step,
    action.end,
    playback.duration,
  ]) {
    samePose(
      "only the selected die stays on its mark",
      resting,
      playback.prop(first.subject, seconds),
      contact,
    );
    samePose(
      "the other hand keeps its separate task prop",
      leftHeld,
      wristOffset(playback, other.subject, "leftHand", seconds),
      contact,
    );
  }
  samePose(
    "the retained die keeps its grip through selective opening",
    b,
    wristOffset(playback, second.subject, "rightHand", released + step),
    contact,
  );
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    resting.position,
    AutoMovieEngineQuaternion.rotateVector(
      resting.rotation,
      first.shapes![0]!.transform.position,
    ),
  );
  TestValidator.predicate(
    "the deposited solid is centred above the authored mark",
    nclose(centre.x, top.x + selectedMark.x, contact) &&
      nclose(centre.z, top.z + selectedMark.z, contact) &&
      nclose(
        AutoMovieEnginePhysics.physicalShapeSpan(resting, first.shapes![0]!, {
          x: 0,
          y: 1,
          z: 0,
        })[0],
        top.y,
        contact,
      ),
  );
  TestValidator.predicate(
    "an ordinary successor can set down the actually retained die",
    vclose(
      playback.prop(second.subject, playback.duration).position,
      retainedMark,
      0.01,
    ),
  );

  assert.throws(
    (): AutoMovieMotionHumanPerformance =>
      film(
        base
          .pickUp({ hand: "right", prop: first.subject, handle: "grip" })
          .pickUp({ hand: "right", prop: second.subject, handle: "grip" }).node,
        [table, first, second],
      ),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.message.includes("right hand, which holds chosen"),
  );
  for (const wrong of [
    { ...params, retained: { prop: "absent", grip: "grip" } },
    { ...params, table: { ...params.table, mark: { x: 4, y: 0, z: 0 } } },
  ]) {
    const impossible: AutoMovieMotionHumanSelectiveSetDown.IStaged =
      AutoMovieMotionHumanSelectiveSetDown.stage(wrong);
    assert.throws(
      (): AutoMovieMotionHumanPerformance =>
        film(impossible.chain.node, [table, first, second], [impossible.law]),
      AutoMovieMotionHumanRefusal,
    );
  }

  const stackTop: IAutoMovieMotionHumanProp = {
    ...second,
    mounted: {
      prop: first.subject,
      point: "top",
      offset: {
        position: { x: 0, y: 0, z: 0 },
        rotation: AutoMovieEngineQuaternion.identity(),
      },
    },
  };
  const peelMark: IAutoMovieVector3 = { x: 0.12, y: top.y, z: 0.53 };
  const peeled: AutoMovieMotionHumanPerformance = film(
    base
      .pickUp({
        prop: first.subject,
        hand: "right",
        handle: "grip",
        lift: 0.05,
      })
      .pickUp({
        prop: stackTop.subject,
        hand: "left",
        handle: "grip",
        lift: 0.04,
      })
      .putDown({ prop: stackTop.subject, hand: "left", to: peelMark })
      .stand({ hold: 0.2, sway: 0 }).node,
    [table, first, stackTop],
  );
  const firstLift: IAutoMovieMotionHumanSegment = peeled
    .segments("worker")
    .find((part): boolean => part.name === "pickUp")!;
  TestValidator.predicate(
    "mounted stack retains its material spacing before the peel",
    nclose(
      AutoMovieEngineVector3.distance(
        peeled.prop(first.subject, firstLift.end).position,
        peeled.prop(stackTop.subject, firstLift.end).position,
      ),
      0.016,
      contact,
    ),
  );
  TestValidator.predicate(
    "the other hand separately places the mounted top die",
    vclose(
      peeled.prop(stackTop.subject, peeled.duration).position,
      peelMark,
      0.01,
    ),
  );
  samePose(
    "ordinary other-hand peel preserves bottom custody",
    wristOffset(peeled, first.subject, "rightHand", firstLift.end),
    wristOffset(peeled, first.subject, "rightHand", peeled.duration),
    contact,
  );
}

function die(
  subject: string,
  at: IAutoMovieVector3,
): IAutoMovieMotionHumanProp {
  return AutoMovieMotionHumanObject.prop(
    subject,
    AutoMovieArchetypeDie.create({ id: subject }),
    { at, yaw: 0 },
  );
}

function wristOffset(
  film: AutoMovieMotionHumanPerformance,
  prop: string,
  wrist: Extract<AutoMovieHumanoidBone, "leftHand" | "rightHand">,
  seconds: number,
): IAutoMovieRigidTransform {
  const bone: IAutoMovieResolvedBone = film
    .bones("worker", seconds)
    .get(wrist)!;
  const placed: IAutoMovieRigidTransform = film.prop(prop, seconds);
  const inverse = AutoMovieEngineQuaternion.inverse(bone.worldRotation);
  return {
    position: AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(placed.position, bone.worldPosition),
    ),
    rotation: AutoMovieEngineQuaternion.multiply(inverse, placed.rotation),
  };
}

function samePose(
  prompt: string,
  expected: IAutoMovieRigidTransform,
  actual: IAutoMovieRigidTransform,
  epsilon: number,
): void {
  TestValidator.predicate(
    prompt,
    vclose(actual.position, expected.position, epsilon) &&
      qclose(actual.rotation, expected.rotation, epsilon),
  );
}
