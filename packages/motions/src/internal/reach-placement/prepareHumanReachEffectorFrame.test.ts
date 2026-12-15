import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { observeHumanReach } from "./observeHumanReach";
import { prepareHumanReachEffectorFrame } from "./prepareHumanReachEffectorFrame";

test("a frozen partner binds once while a live partner follows the reaction clock", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
  const calls: number[] = [];
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, {
    offset: 1,
    partners: [{
      subject: "b",
      body,
      plan: {
        end: 3,
        events: [],
        contacts: [],
        posture(t: number): IAutoMovieMotionHumanPosture {
          calls.push(t);
          return { ...standing, root: { ...standing.root, x: t } };
        },
      },
    }],
  });
  type Reader = ReturnType<typeof prepareHumanReachEffectorFrame>;
  function prepare(track: "frozen" | "live"): Reader {
    return prepareHumanReachEffectorFrame(context, {
      side: "right",
      goal: {
        effector: { type: "foot", side: "right" },
        target: { type: "root", entity: "b" },
        track,
        align: "contact",
        delay: 0.125,
      },
      opening: 0.5, contact: 0.5, back: 0,
      shape: "relaxed", uses: [], variations: [],
    });
  }
  const frozen: Reader = prepare("frozen");
  const axes: number[] = [];
  for (const t of [0.25, 0.75]) {
    const at: IAutoMovieRigidTransform = requireMotionValue(observeHumanReach(
      frozen, standing, t, (q: IAutoMovieQuaternion): void => { axes.push(q.w); },
    ));
    assert.equal(at.position.x, 1.5);
    assert.equal(at.rotation.w, 0);
  }
  assert.equal(frozen(standing, 0).position.x, 1.5);
  assert.deepEqual(axes, [1, 1]);
  assert.deepEqual(calls, [1.5]);
  const live: Reader = prepare("live");
  for (const [t, expected] of [[0.75, 1.75], [0.25, 1.125], [0.5, 1.5]] as const)
    assert.equal(requireMotionValue(observeHumanReach(live, standing, t)).position.x, expected);
});
