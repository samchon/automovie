import type { IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { captureRefusal } from "../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { ankleCrossFixture } from "../../../../../tooling/test-runner/src/support/motions/fixtures/ankleCrossFixture";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanEvaluator } from "../../perform/AutoMovieMotionHumanEvaluator";
import { seatedTransitionsCrossAnkleOverKnee } from "./seatedTransitionsCrossAnkleOverKnee";
import { seatedTransitionsSit } from "./seatedTransitionsSit";

describe("seatedTransitionsCrossAnkleOverKnee", () => {
  function crossing(hold: number) {
    const fixture = ankleCrossFixture();
    const sitting = motionActionContext(fixture.body, { seat: fixture.seat, back: "slump" as const });
    const sat: IAutoMovieMotionHumanPrepared = seatedTransitionsSit(sitting);
    assert.ok(sat.ends?.kind === "seated");
    const posture = AutoMovieMotionHumanEvaluator.prepareRead(fixture.body, sat)(sat.end - 1e-6, [], undefined, sitting.entry.posture);
    return motionActionContext(
      fixture.body,
      { hold },
      { base: sat.ends, posture, supports: sat.contacts.filter(({ end }) => end === 1), tempo: 1.25 },
    );
  }

  test("bears the crossing ankle on the other thigh for its hold, then returns the foot before a cut", () => {
    const cross = crossing(0.5);
    const crossed: IAutoMovieMotionHumanPrepared = seatedTransitionsCrossAnkleOverKnee(cross);
    // The lift takes 0.85 s at tempo 1, slowed by 1.25; the return mirrors it after the hold.
    const contact: number = 0.85 * 1.25;
    const release: number = contact + 0.5;
    assert.ok(nclose(crossed.end, release + contact));
    assert.equal(crossed.ends, cross.entry.base);
    assert.equal(crossed.decisive, "ankleContact");
    assert.deepEqual(crossed.events.map(({ name }) => name), ["ankleContact", "ankleRelease", "footDown"]);
    assert.ok(nclose(crossed.events[0]!.time, contact));
    assert.ok(nclose(crossed.events[1]!.time, release));
    assert.ok(nclose(crossed.events[2]!.time, crossed.end));
    const bearing = crossed.contacts.find(({ kind, part }) => kind === "bear" && part === "rightFoot");
    assert.ok(bearing?.support.kind === "person" && bearing.support.bone === "leftUpperLeg");
    assert.ok(nclose(bearing.start * crossed.end, contact));
    assert.ok(nclose(bearing.end * crossed.end, release));
    for (const part of ["seat", "leftFoot"] as const) {
      const kept = crossed.contacts.filter((window) => window.part === part);
      assert.equal(kept.length, 1, part);
      assert.ok(kept[0]?.start === 0 && kept[0].end === 1, part);
    }
    assert.ok(
      crossed.contacts.some(
        ({ part, kind, end, support }) => part === "rightFoot" && kind === "plant" && end === 1 && support.kind === "ground",
      ),
    );
    assert.equal(crossed.accepts?.sit?.[0]?.window.start, "seated");
    assert.equal(crossed.interrupts.rise?.[0]?.window.start, "footDown");
  });

  test("refuses a negative hold", () => {
    assert.equal(
      captureRefusal(AutoMovieMotionHumanRefusal, () => seatedTransitionsCrossAnkleOverKnee(crossing(-0.01)))?.axis,
      "seconds",
    );
  });
});
