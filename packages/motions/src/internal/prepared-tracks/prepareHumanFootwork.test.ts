import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanoidSocket,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanFoot } from "../../index";
import { baseFootwork } from "../base/baseFootwork";
import { evaluatorPrepareRead } from "../evaluator/evaluatorPrepareRead";
import { prepareHumanAuthoringResult } from "../part-composition/prepareHumanAuthoringResult";
import { prepareAuthoredHumanPhaseSequenceResult } from "../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";

test("the trailing heel rises on a stationary forefoot before a forward swing", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const phases: IAutoMovieMotionHumanPhases<string> = requireMotionValue(
    prepareAuthoredHumanPhaseSequenceResult(context, {
      phases: [
        { name: "open", length: 0.1, fixed: true },
        { name: "advance", length: 0.4, fixed: true },
        { name: "transfer", length: 0.1, fixed: true },
        { name: "close", length: 0.4, fixed: true },
      ],
    }),
  );
  const steps: Pick<IAutoMovieMotionHumanBase.IFootwork<string>, "steps" | "lift"> =
    AutoMovieMotionHumanFoot.pattern({
      lead: "left",
      pattern: [[true, 0, 0.75], [false, 0, 0.75]],
      windows: [
        { leave: "advance", time: "transfer" },
        { leave: "close", time: "end" },
      ],
      clearance: 0.04,
    });
  const motion: IAutoMovieMotionHumanPrepared = requireMotionValue(
    prepareHumanAuthoringResult(context, {
      phases,
      base: baseFootwork(context, {
        ...steps, phases, start: "start", end: "end",
      }),
      parts: [],
    }),
  );
  const read: ReturnType<typeof evaluatorPrepareRead> = evaluatorPrepareRead(
    body,
    motion,
  );
  const display: ReturnType<typeof motionActionContext.prepareDisplay> = motionActionContext.prepareDisplay(body);
  function at(time: number): IAutoMovieResolvedBones {
    return display(read(time, [], undefined, context.entry.posture)).bones;
  }
  function point(bones: IAutoMovieResolvedBones, name: AutoMovieHumanoidSocket): IAutoMovieVector3 {
    const socket: IAutoMovieHumanoidSurfaces.IFrame = body.surfaces.sockets[name];
    const bone: NonNullable<IAutoMovieResolvedBones[number]> = bones[AutoMovieCoreBoneIndex[socket.bone]]!;
    return AutoMovieCoreVector3.add(
      bone.worldPosition,
      AutoMovieCoreQuaternion.rotateVector(bone.worldRotation, socket.point),
    );
  }
  const entry: IAutoMovieResolvedBones = at(0);
  const ball: IAutoMovieVector3 = point(entry, "ballRight");
  const heel: number = point(entry, "heelRight").y;
  const toe: number = point(entry, "toeRight").y;
  const tolerance: number = AutoMovieCoreFilmTolerance.SITE;
  for (const time of [0.6, 0.5, 0.4, 0.3, 0.6]) {
    const bones: IAutoMovieResolvedBones = at(time);
    assert.ok(AutoMovieCoreVector3.distance(point(bones, "ballRight"), ball) <= tolerance, `ball slipped at ${time}`);
    assert.ok(Math.abs(point(bones, "toeRight").y - toe) <= tolerance, `toe left the floor at ${time}`);
    if (time === 0.6)
      assert.ok(point(bones, "heelRight").y > heel + tolerance, "the trailing heel stayed flat through toe-off");
  }
  assert.ok(point(at(0.8), "toeRight").y > toe + tolerance);
  assert.ok(Math.abs(point(at(1), "heelRight").y - heel) <= tolerance);
});
