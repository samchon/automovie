import type { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanApparatus,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  type AutoMovieMotionHumanChainCore,
  AutoMovieMotionHumanObject,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { sdkBody } from "../../../fixtures/e2e-template-sdk/internal/sdkBody";
import type { IMotionStage } from "./IMotionStage";
import { worldJoint } from "./worldJoint";

/** A person crosses a level rope by hands and hooked feet and goes on from the hang. */
export namespace ropeTraverse {
  /** What is performed, for a measurement. */
  export function stage(compiler: AutoMovieCompiler): IMotionStage {
    const { crossing, declare, request, rope } = stageRope(compiler);
    return { declaration: declare(crossing), request, props: [rope.id] };
  }

  /**
   * Require what the crossing promises of its holds, its joins and its refusals.
   *
   * @todo Waits for the audit of the engine to read these of any performance: a
   *   held contact stays on its line, a new hold begins before the last one
   *   ends where the declaration says so, the pose does not jump where two
   *   actions meet, and the last hold goes on into the next action. Then this
   *   function goes, and the stage gains a quadruped on stepping stones.
   */
  export function judge(compiler: AutoMovieCompiler): void {
    judgeRope(compiler);
  }
}

function stageRope(compiler: AutoMovieCompiler) {
  const location: IAutoMovieCompilerLocation = { file: "test/src/benchmarks/motion/stages/ropeTraverse.ts", line: 1, column: 1 };
  const body = sdkBody("m-average");
  const measured = compiler.model.product(body, { type: "measure" });
  if (!measured.success) assert.fail(JSON.stringify(measured.errors));
  const subject = "climber";
  const origin = { x: 0, y: 0, z: 0 };
  const line: IAutoMovieVector3 = {
    x: 0, y: measured.value.shoulderHeight + measured.value.upperArm,
    z: measured.value.footLength,
  };
  const rope = AutoMovieMotionHumanObject.prop({
    id: "rope", location, fixed: true,
    frame: { position: line, rotation: AutoMovieGeometryQuaternion.identity() },
    subject: {
      type: "model", id: "traverse-line", name: "Level bar", location,
      draw: { family: "rope", units: {} },
      parts: [{
        id: "span",
        shape: {
          type: "strut", radius: 0.015,
          from: { part: null, offset: { x: -1.9 } },
          to: { part: null, offset: { x: 1.9 } },
        },
      }],
      sites: [
        { id: "line", kind: "bar", at: { part: "span", axes: "model" }, length: 3.8 },
        { id: "other", kind: "bar", at: { part: "span", axes: "model" }, length: 3.8 },
      ],
      physics: null,
    },
  });
  const params: AutoMovieMotionHumanApparatus.IMonkeyTraverse = {
    rope: rope.id, line: "line", along: 0.75,
  };
  const remaining: AutoMovieMotionHumanApparatus.IMonkeyTraverse = {
    ...params, entry: "hanging", along: 0.44,
  };
  const mount = (id: string, options: AutoMovieMotionHumanApparatus.IMonkeyTraverse) => ({
    id, location, ...AutoMovieMotionHumanApparatus.monkeyTraverse(options),
  });
  const hold = (id: string): AutoMovieMotionHumanChainCore.IProps => ({
    id, location, name: "entered",
    law: {
      type: "human", timing: { type: "input" },
      base: { type: "entered", props: {} }, parts: [], policy: {},
    },
    binding: { timing: { phases: [{ name: "hold", length: 0.35, fixed: true, event: false }] } },
  });
  function declare(
    chain: AutoMovieMotionHumanChainCore,
    prop: IAutoMovieMotionPerformance.IProp = rope,
  ): IAutoMovieMotionPerformance {
    return {
      type: "performance", id: "rope-traverse", location,
      performers: [{
        id: subject, location, seed: "rope-traverse",
        source: {
          type: "spawn", subject: body,
          frame: { position: origin, rotation: AutoMovieGeometryQuaternion.identity() },
        },
        profile: { proficiency: { type: "level", level: "trained" } },
        actions: chain.actions,
      }],
      props: [prop],
    };
  }
  const request: IAutoMoviePerformanceReader.IRequest = {
    keypoints: [subject],
    frames: [
      { type: "site", performer: subject, path: ["gripLeft"] },
      { type: "site", performer: subject, path: ["gripRight"] },
    ],
  };
  const empty: AutoMovieMotionHumanChainCore = AutoMovieMotionHumanChain.subject(subject);
  const first: AutoMovieMotionHumanChainCore = empty.play(hold("before")).play(mount("traverse", params));
  const crossing: AutoMovieMotionHumanChainCore = first.play(mount("continue", remaining)).play(hold("after"));
  return { crossing, declare, empty, first, line, location, mount, params, remaining, request, rope, subject };
}

function judgeRope(compiler: AutoMovieCompiler): void {
  const {
    crossing, declare, empty, first, line, location, mount, params, remaining, request, rope, subject,
  } = stageRope(compiler);
  const prepare = (chain: AutoMovieMotionHumanChainCore, prop?: IAutoMovieMotionPerformance.IProp) =>
    compiler.motion.author.prepare(declare(chain, prop), request);

  const route = AutoMovieMotionHumanBase.prepareRopeTraverse({
    ...params, kind: "traverse", style: "hang", along: 0.25,
  });
  const hang = empty.play({
    id: "hang", location, name: "hang",
    law: {
      type: "human", timing: { type: "input" },
      base: { type: "input", operation: "climb", name: "course" },
      parts: [], policy: {},
    },
    binding: { timing: route.clock, operands: { course: route.operation } },
  });
  const course = prepare(hang);
  if (!course.success) assert.fail(JSON.stringify(course.errors));
  const handsOnly = course.value;
  assert.ok(handsOnly.events.some(({ name, filmSecond }) => name === "grip" && filmSecond > 0));
  assert.deepEqual(handsOnly.contacts.filter(({ end }) => end === 1).map(
    ({ part, kind }) => ({ part, kind }),
  ).sort((a, b) => a.part.localeCompare(b.part)), [
    { part: "leftHand", kind: "grip" },
    { part: "rightHand", kind: "grip" },
  ]);

  function refuse(
    chain: AutoMovieMotionHumanChainCore, kind: string, axis: string,
    prop: IAutoMovieMotionPerformance.IProp = rope,
  ): void {
    const attempt = prepare(chain, prop);
    assert.ok(!attempt.success);
    const error = attempt.errors[0]!;
    assert.ok("axis" in error, JSON.stringify(error));
    assert.deepEqual([error.kind, error.axis], [kind, axis]);
    assert.ok(attempt.value);
    assert.ok(!attempt.value.actions.some(({ action }) => action === "refused"));
  }
  const start = empty.play(mount("refused", params));
  refuse(start, "reach", "line", {
    ...rope, frame: { ...rope.frame, rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(10) },
  });
  refuse(start, "reach", "line", { ...rope, fixed: false });
  refuse(empty.play(mount("refused", { ...params, line: "missing" })), "reach", "line");
  refuse(empty.play(mount("refused", { ...params, along: 0 })), "reach", "along");
  refuse(hang.play(mount("refused", params)), "base", "base");
  refuse(empty.play(mount("refused", remaining)), "base", "base");
  refuse(hang.play(mount("refused", remaining)), "base", "base");

  const prepared = prepare(crossing);
  if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
  const take = prepared.value;
  const [, traverse, resumed, after] = take.actions;
  assert.ok(traverse && resumed && after);
  const offset = traverse.interval.start;
  const span = traverse.interval.end - offset;
  const duration = resumed.interval.end - resumed.interval.start;
  const continuing = take.contacts.filter(({ action }) => action === resumed.action);
  for (const [change, axis] of [
    [{ line: "other" }, "line"], [{ along: -remaining.along }, "along"], [{ along: 1.9 }, "along"],
  ] as const)
    refuse(first.play(mount("refused", { ...remaining, ...change })), "reach", axis);
  refuse(first.until({ type: "share", ratio: (span - 0.02) / span })
    .play(mount("refused", remaining)), "cut", "cut");

  function sample(filmSecond: number, side?: "left" | "right") {
    const result = take.read({ filmSecond, ...(side ? { side } : {}) });
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    const actor = result.value.performers[0]!;
    assert.ok(actor.bones);
    return actor;
  }
  const shown = (time: number) => sample(time);
  const feet = {
    leftFoot: "leftToes" as const,
    rightFoot: "rightToes" as const,
  };
  const hands = ["leftHand", "rightHand"] as const;
  const hooks = ["leftFoot", "rightFoot"] as const;
  const tolerance = 0.005; // Original film site allowance in metres.
  const failures: string[] = [];
  const ends: number[] = [];
  const ropeWindows = take.contacts.filter(({ action, support }) => action === traverse.action &&
    support.kind === "prop" && support.subject === rope.id,
  );
  for (const part of [...hands, ...hooks]) {
    const windows = ropeWindows.filter((contact) => contact.part === part);
    check(windows.length > 1, `${part} does not change stations`);
    check(windows.at(-1)?.end === 1, `${part} loses its terminal hold`);
    for (const [i, window] of windows.entries()) {
      const start = window.start * span;
      const finish = window.end * span;
      const middle = (start + finish) / 2;
      const point = read(part, middle);
      const firstFrame = Math.ceil((offset + start) * 30);
      const frames = Math.floor((offset + finish) * 30) - firstFrame + 1;
      const samples = [
        start,
        (start + middle) / 2,
        middle,
        (finish + middle) / 2,
        finish,
        ...Array.from({ length: Math.max(0, frames) }, (_, i) =>
          (firstFrame + i) / 30 - offset,
        ),
      ];
      const faults = samples.flatMap((time) => {
        const measured = read(part, time);
        const miss = distanceToLine(measured);
        const slip = AutoMovieGeometryVector3.distance(measured, point);
        return miss > tolerance || slip > tolerance
          ? [{ time, measured, miss, slip }]
          : [];
      });
      if (faults.length > 0) {
        const worst = faults.reduce((a, b) =>
          Math.max(a.miss, a.slip) >= Math.max(b.miss, b.slip) ? a : b,
        );
        const { time, measured, miss, slip } = worst;
        failures.push(
          `${part} has ${faults.length} misses during [${start}, ${finish}] s. At ${time} s, it misses the line by ${miss} m and slips by ${slip} m: ${JSON.stringify(measured)}`,
        );
      }
      const prior = windows[i - 1];
      if (prior === undefined || part === "leftFoot" || part === "rightFoot")
        continue;
      const gap = (prior.end + window.start) / 2;
      check(prior.end < window.start, `${part} never releases for its advance`);
      const other = part === "leftHand" ? "rightHand" : "leftHand";
      for (const retained of [other, ...hooks])
        check(ropeWindows.some((contact) =>
          contact.part === retained && contact.start <= prior.end && window.start <= contact.end),
        `${retained} does not hold through ${part}'s release at ${gap * span} s`);
      check(
        distanceToLine(read(part, gap * span)) > tolerance,
        `${part} does not clear the rope during release at ${gap * span} s`,
      );
    }
    const terminal = read(part, span);
    if (part === "leftHand" || part === "rightHand") ends.push(terminal.x);
    check(
      AutoMovieGeometryVector3.distance(terminal, read(part, span - 0.01)) <= tolerance,
      `${part} jumps at the terminal key`,
    );
    const nextFrame = resumed.interval.start + 1 / 30 - offset;
    if (continuing.some((contact) =>
      contact.part === part && contact.start === 0 && contact.end * duration >= 1 / 30))
      check(
        AutoMovieGeometryVector3.distance(terminal, read(part, nextFrame)) <= tolerance,
        `${part} slips from its retained station in the successor's first frame`,
      );
  }
  const final = shown(resumed.interval.start);
  const left = worldJoint(final, feet.leftFoot).position;
  const right = worldJoint(final, feet.rightFoot).position;
  const hips = worldJoint(final, "hips").position;
  const head = worldJoint(final, "head").position;
  check(
    Math.abs(left.x - right.x) > tolerance,
    "the feet share a terminal station",
  );
  check(
    hips.y < line.y - tolerance && head.x > hips.x,
    "the terminal body is not suspended beneath the line with its head toward the travel",
  );
  check(
    Math.abs(Math.max(...ends) - params.along) <= tolerance,
    `the leading hand finishes at ${Math.max(...ends)} m instead of ${params.along} m`,
  );
  for (const entry of [resumed, after]) {
    check(entry.entryBase === "hanging", entry.action + " must start hanging");
    const support = take.bearing(subject, { filmSecond: entry.entry });
    if (!support.success) assert.fail(JSON.stringify(support.errors));
    check(support.value.leftArm && support.value.rightArm && !support.value.trunk,
      entry.action + " must enter suspended by both arms");
  }
  inspectResumed(resumed, after);
  assert.deepEqual(failures, []);

  function inspectResumed(
    resumed: IAutoMoviePerformanceReader.IAction,
    after: IAutoMoviePerformanceReader.IAction,
  ): void {
    check(
      resumed.interval.start === offset + span,
      "the two courses do not meet at the natural end",
    );
    check(
      resumed.events.some(({ name }) => name === "move0"),
      "the continuation has no opening hand transfer",
    );
    check(resumed.events.every(({ name }) =>
      !["grip", "leftOff", "hang", "turn", "hookLeft", "hookRight"].includes(name)),
    "the continuation replays a mount cue");
    check(continuing.every(({ support }) =>
      support.kind === "prop" && support.subject === rope.id),
    "the continuation places a contact away from the rope");

    const seam = shown(resumed.interval.start);
    const incoming = sample(resumed.interval.start, "left");
    const subframe = 1 / (32 * 30);
    const around = [
      shown(resumed.interval.start - subframe),
      shown(resumed.interval.start + subframe),
    ];
    for (const bone of [
      "hips",
      "head",
      "leftFoot",
      "rightFoot",
      "leftToes",
      "rightToes",
    ] as const) {
      const at = worldJoint(seam, bone);
      const from = worldJoint(incoming, bone);
      check(
        AutoMovieGeometryVector3.distance(at.position, from.position) <= tolerance,
        `${bone} shifts at the join`,
      );
      check(AutoMovieGeometryQuaternion.angle(at.rotation, from.rotation) <=
        5 * AutoMovieGeometryQuaternion.DEG2RAD,
        `${bone} turns at the join`);
      for (const nearby of around)
        check(AutoMovieGeometryVector3.distance(at.position, worldJoint(nearby, bone).position) <= 0.005,
          `${bone} jumps within ${subframe} s of the join`);
    }
    const continuity = compiler.motion.audit.continuity(
      take,
      subject,
      { start: resumed.entry - 2 / 30, end: resumed.entry + 2 / 30 },
      { numerator: 30, denominator: 1 },
    );
    if (!continuity.success) assert.fail(JSON.stringify(continuity.errors));
    for (const finding of continuity.value) failures.push(JSON.stringify(finding));

    const rear = read("leftHand", span).x < read("rightHand", span).x
      ? "leftHand"
      : "rightHand";
    assert.deepEqual(
      continuing.filter(({ start, end }) => start === 0 && end === 0).map(
        ({ part }) => part,
      ),
      [rear],
    );
    const ahead: number[] = [];
    for (const part of [...hands, ...hooks]) {
      const stations = continuing.filter((window) => window.part === part);
      const previous = ropeWindows.find(
        (window) => window.part === part && window.end === 1,
      );
      assert.deepEqual(
        stations[0]?.support,
        previous?.support,
        `${part} changes material at the join`,
      );
      check(
        stations[0]?.start === 0,
        `${part} is absent from the opening stance`,
      );
      check(stations.at(-1)?.end === 1, `${part} leaves its terminal station`);
      for (const [index, station] of stations.entries()) {
        const start = resumed.interval.start + station.start * duration;
        const end = resumed.interval.start + station.end * duration;
        const point = read(part, (start + end) / 2 - offset);
        assert.ok(
          station.support.kind === "prop" && station.support.point !== undefined,
        );
        const firstFrame = Math.ceil(30 * start);
        const frameCount = Math.max(0, Math.floor(30 * end) - firstFrame + 1);
        for (const time of [
          start,
          end,
          ...Array.from({ length: frameCount }, (_, i) => (firstFrame + i) / 30),
        ]) {
          const current = read(part, time - offset);
          check(
            distanceToLine(current) <= tolerance && AutoMovieGeometryVector3.distance(current, point) <= tolerance,
            `${part} loses its station at ${time} s`,
          );
          const pointAt = take.aim(subject, {
            kind: "prop", subject: station.support.subject, point: station.support.point,
          }, { filmSecond: time });
          if (!pointAt.success)
            for (const finding of pointAt.errors)
              failures.push(`${part} at ${time} s, ${finding.path}: ${finding.reason}`);
          if (pointAt.value !== null)
            check(
              AutoMovieGeometryVector3.distance(current, pointAt.value.point) <= tolerance,
              `${part} misses its published material point at ${time} s`,
            );
        }
        const prior = stations[index - 1];
        if (prior === undefined) continue;
        for (
          const other of
          [...hands, ...hooks].filter((effector) => effector !== part)
        )
          check(continuing.some((window) => window.part === other && window.start <= prior.end && station.start <= window.end),
            `${other} lets go during ${part}'s advance`);
      }
      const last = read(part, resumed.interval.start + duration - offset);
      if (part === "leftHand" || part === "rightHand") ahead.push(last.x);
      check(
        AutoMovieGeometryVector3.distance(last, read(part, after.interval.start + 1 / 30 - offset)) <= tolerance,
        `${part} slips as the holding successor begins`,
      );
    }
    check(
      Math.abs(Math.max(...ahead) - (params.along + remaining.along)) <= tolerance,
      `the leading hand lands at ${Math.max(...ahead)} m`,
    );
  }

  function read(
    part: typeof hands[number] | typeof hooks[number],
    t: number,
  ): IAutoMovieVector3 {
    const actor = sample(offset + t);
    return part === "leftHand" || part === "rightHand"
      ? actor.frames[part === "leftHand" ? 0 : 1]!.world.translation
      : worldJoint(actor, feet[part]).position;
  }

  function distanceToLine(point: IAutoMovieVector3): number {
    return Math.hypot(point.y - line.y, point.z - line.z);
  }

  function check(result: boolean, description: string): void {
    if (!result) failures.push(description);
  }
}
