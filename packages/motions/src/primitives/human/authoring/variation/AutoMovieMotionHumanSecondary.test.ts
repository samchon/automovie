import type {
  IAutoMovieMotionHumanPartFollow,
  IAutoMovieMotionHumanPulses,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanSecondary as Secondary } from "../../../../index";
import { here } from "../../../../internal/test/here";
import { humanPerformer, motionSession, readPerformance } from "../../../../internal/test/motions/humanPerformance";
import { unlikeHumans } from "../../../../internal/test/motions/unlikeHumans";

const location = here();

describe("AutoMovieMotionHumanSecondary", () => {
  test("affect and breath declare additive secondary layers with authored pulse trains and exertion", () => {
    const laugh: IAutoMovieMotionHumanPulses = {
      name: "laugh",
      time: 1,
      duration: 2.5,
      amplitude: 0.5,
      seed: "trial",
      pulses: [{
        angles: [{ bone: "chest", x: 4 }],
        pattern: {
          type: "train",
          interval: 0.25,
          beat: [{ seconds: 0, value: 0 }, { seconds: 0.1, value: 1 }, { seconds: 0.25, value: 0 }],
        },
      }],
    };
    assert.deepEqual(Secondary.affect([laugh]), { type: "affect", displays: [laugh] });

    assert.deepEqual(Secondary.breath(), { type: "breath" });
    assert.deepEqual(
      Secondary.breath({ rate: 15, exertion: [{ start: 0, end: 4.5, level: 1, recovery: 2 }] }),
      { type: "breath", rate: 15, exertion: [{ start: 0, end: 4.5, level: 1, recovery: 2 }] },
    );

    const standing = (layers: IAutoMovieMotionPerformance.IPerformer["layers"]): IAutoMovieMotionPerformance => ({
      type: "performance",
      id: "secondary-layers",
      location,
      performers: [{
        ...humanPerformer(location, "a", [{
          name: "hold",
          law: { type: "human", timing: { type: "input" }, base: { type: "entered", props: {} }, parts: [], policy: {} },
          binding: { timing: { phases: [{ name: "hold", length: 5, fixed: true }] } },
        }]),
        layers,
      }],
    });
    const affectPrepared = motionSession().motion.author.prepare(standing([Secondary.affect([laugh])]));
    if (!affectPrepared.success) assert.fail(JSON.stringify(affectPrepared.errors));
    assert.equal(readPerformance(affectPrepared.value, 1.1).performers[0]!.id, "a");

    const breathPrepared = motionSession().motion.author.prepare(standing([
      Secondary.breath({ rate: 15, exertion: [{ start: 0, end: 2.5, level: 1, recovery: 2 }] }),
    ]));
    if (!breathPrepared.success) assert.fail(JSON.stringify(breathPrepared.errors));
    assert.equal(readPerformance(breathPrepared.value, 1.5).performers[0]!.id, "a");
  });

  test("follow swings behind an accelerating root and releases the wrist at the named boundary", () => {
    const explicit = Secondary.follow<"start" | "hold" | "limp" | "end">({
      chain: ["leftHand"],
      driver: "leftLowerArm",
      start: "limp",
      end: "end",
      frequency: 2,
      damping: 0.7,
    });
    assert.deepEqual(explicit, {
      type: "follow",
      props: {
        chain: ["leftHand"],
        driver: "leftLowerArm",
        start: "limp",
        end: "end",
        frequency: 2,
        damping: 0.7,
      },
    });

    const defaulted = Secondary.follow<"start" | "hold" | "limp" | "end">({
      chain: ["leftHand"],
      driver: "leftLowerArm",
      start: "limp",
      end: "end",
    });
    assert.equal(defaulted.props.frequency, undefined);
    assert.equal(defaulted.props.damping, undefined);

    const moving = (
      swing: IAutoMovieMotionHumanPartFollow,
      performer: typeof humanPerformer = humanPerformer,
    ): IAutoMovieMotionPerformance => ({
      type: "performance",
      id: "secondary-follow",
      location,
      performers: [
        performer(location, "a", [{
          name: "follow",
          law: {
            type: "human",
            timing: { type: "input" },
            base: { type: "input", operation: "poseKeys", name: "move" },
            parts: [{ type: "input", operation: "follow", name: "swing" }],
            policy: {},
          },
          binding: {
            timing: {
              phases: [
                { name: "hold", length: 0.6, fixed: true, event: false },
                { name: "limp", length: 1.4, fixed: true, event: false },
              ],
            },
            operands: { swing, move: { type: "poseKeys", props: {
              channels: ["root"], frame: "entry",
              keys: ["start", "end"].map((time, i) => ({
                time, stop: true, posture: { root: { x: 0, y: 0, z: i * 0.8 },
                  pitch: 0, roll: 0, yaw: 0, limbs: {}, joints: {} },
              })),
            } } },
          },
        }]),
      ],
    });
    const performance = moving(explicit);
    const action = performance.performers[0]!.actions[0]!;
    assert.ok(action.program.type === "program");
    const compiled = motionSession().motion.author.program(action.program);
    if (!compiled.success) assert.fail(JSON.stringify(compiled.errors));

    for (const [name, body] of unlikeHumans.BODIES) {
      // How far the wrist is bent at each of the seconds, read again at the end.
      const bent = (frequency: number, times: readonly number[]): readonly number[] => {
        const prepared = motionSession().motion.author.prepare(
          moving(Secondary.follow({ ...explicit.props, frequency }), unlikeHumans.performer(body)),
        );
        if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
        return times.map((time) => {
          const sample = readPerformance(prepared.value, time).performers[0]!;
          const hand = sample.motion?.pose.joints.find(({ bone }) => bone === "leftHand");
          return Math.hypot(hand?.flexion ?? 0, hand?.abduction ?? 0, hand?.twist ?? 0);
        });
      };
      const [swung, opened, closed, again] = bent(2, [1.15, 0.6, 2, 1.15]);
      assert.ok(swung! > 0, name);
      assert.deepEqual([opened, closed, again], [0, 0, swung], name);
      // A looser wrist is thrown farther as the root speeds up and brakes.
      const times: readonly number[] = Array.from({ length: 13 }, (_, i) => 0.7 + i / 10);
      const [tight, loose] = [2, 1.5].map((frequency) => Math.max(...bent(frequency, times)));
      assert.ok(loose! > tight!, `${name}: ${loose} against ${tight}`);
    }
    const undamped = motionSession().motion.author.prepare(moving(Secondary.follow({ ...explicit.props, damping: 0 })));
    if (!undamped.success) assert.fail(JSON.stringify(undamped.errors));
    const invalid = motionSession().motion.author.prepare(moving(Secondary.follow({ ...explicit.props, frequency: 0, damping: -1 })));
    assert.ok(!invalid.success);
    assert.deepEqual(invalid.errors.map(({ segments }) => segments), [["props", "frequency"], ["props", "damping"]]);

    // Waits with `Defaults` for one table of cited values; then what is left out is found there.
    const omitted = motionSession().motion.author.prepare(moving(defaulted));
    if (!omitted.success) assert.fail(JSON.stringify(omitted.errors));
    const dangling = [0.6, 1.15].map((time) => {
      const hand = readPerformance(omitted.value, time).performers[0]!.motion?.pose.joints.find(({ bone }) => bone === "leftHand");
      return Math.hypot(hand?.flexion ?? 0, hand?.abduction ?? 0, hand?.twist ?? 0);
    });
    assert.ok(dangling[0] === 0 && dangling[1]! > 0, dangling.join(", "));
  });
});
