import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import {
  AutoMovieExport,
  AutoMovieIngestExternalModel,
} from "@automovie/exchange";
import { AutoMovieHumanParameters } from "@automovie/human";
import type {
  IAutoMovieClip,
  IAutoMovieExportAdmission,
  IAutoMovieExportModel,
  IAutoMovieExportPrepared,
  IAutoMovieExportSource,
  IAutoMovieExternalModelInspection,
  IAutoMovieExternalMotionNodeInspection,
  IAutoMovieHumanBonePlacement,
  IAutoMovieHumanInput,
  IAutoMovieHumanPoseProjection,
  IAutoMovieCompilerLocation,
  IAutoMovieHumanParameters,
  IAutoMovieCompilerFinding,
  IAutoMovieModel,
  IAutoMovieModelProducts,
  IAutoMoviePerformanceReader,
  IAutoMovieResult,
  IAutoMovieModelPart,
  IAutoMovieTrack,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanGait,
} from "@automovie/motions";
import assert from "node:assert/strict";

import { M_AVERAGE } from "../../internal/people/M_AVERAGE";
import { sdkBody } from "./internal/sdkBody";

/**
 * Reload an edited person, verify the resulting eye spacing and walk the rig.
 * Deliver the root translation of a frame-sampled walk on the marked skeleton.
 * Compare every reimported key with the source frames at binary32 precision.
 * A missing clip must release its generation without authorizing delivery.
 */
export async function test_sdk_human_export(): Promise<void> {
  const input: IAutoMovieHumanParameters = structuredClone(M_AVERAGE.params);
  input.head.face.intercanthalWidth += 4;
  const admitted: ReturnType<typeof AutoMovieHumanParameters.admit> =
    AutoMovieHumanParameters.admit(input);
  assert.ok(admitted.success);
  const saved: string = admitted.value.identity;
  const restored: ReturnType<typeof AutoMovieHumanParameters.restore> =
    AutoMovieHumanParameters.restore(saved);
  assert.ok(restored.success);
  assert.deepEqual(restored.value.parameters, input);
  assert.equal(restored.value.identity, saved);
  const envelope: { schema: number } = JSON.parse(saved);
  assert.ok(!Object.hasOwn(envelope, "policy"));
  const changed: ReturnType<typeof AutoMovieHumanParameters.restore> =
    AutoMovieHumanParameters.restore(
      JSON.stringify({ ...envelope, schema: envelope.schema + 1 }),
    );
  assert.ok(!changed.success);
  assert.equal(changed.value, null);
  assert.equal(changed.errors[0].domain, "human");
  assert.equal(changed.errors[0].kind, "syntax");
  assert.equal(changed.errors[0].path, "$.schema");

  // Only survey predictions depend on inference policy.
  const estimate: ReturnType<typeof AutoMovieHumanParameters.estimateBody> =
    AutoMovieHumanParameters.estimateBody(
      { sex: "male", stature: 1770 },
      { type: "mass", massKg: 78, ageYears: 32 },
    );
  assert.ok(estimate.success);
  assert.ok(estimate.value.inferred.length > 0);
  assert.deepEqual(estimate.value.observed, { sex: "male", stature: 1770 });
  const replay: ReturnType<typeof AutoMovieHumanParameters.restoreBodyEstimate> =
    AutoMovieHumanParameters.restoreBodyEstimate(estimate.value.identity);
  assert.ok(replay.success);
  assert.deepEqual(replay.value, estimate.value);
  const survey: { policy: number } = JSON.parse(estimate.value.identity);
  const incompatible: ReturnType<
    typeof AutoMovieHumanParameters.restoreBodyEstimate
  > = AutoMovieHumanParameters.restoreBodyEstimate(
    JSON.stringify({ ...survey, policy: survey.policy + 1 }),
  );
  assert.ok(!incompatible.success);
  assert.equal(incompatible.value, null);
  assert.equal(incompatible.errors[0].domain, "human");
  assert.equal(incompatible.errors[0].kind, "syntax");
  assert.equal(incompatible.errors[0].path, "$.policy");
  input.head.face.intercanthalWidth -= 4;
  assert.equal(
    admitted.value.parameters.head.face.intercanthalWidth,
    M_AVERAGE.params.head.face.intercanthalWidth + 4,
  );

  const subject: string = "walker";
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  const location: IAutoMovieCompilerLocation = {
    file: "test_sdk_human_export.ts", line: 99, column: 3,
  };
  const edited: IAutoMovieHumanInput = {
    ...sdkBody(subject), location, parameters: restored.value.parameters,
  };
  const eyes = ["leftEye", "rightEye"] as const;
  const projection = (human: IAutoMovieHumanInput): IAutoMovieHumanPoseProjection => {
    const result: IAutoMovieResult<IAutoMovieHumanPoseProjection, IAutoMovieCompilerFinding, null> =
      compiler.model.product(human, { type: "kinematics", pose: {}, joints: eyes });
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    return result.value;
  };
  const original: IAutoMovieHumanPoseProjection = projection(sdkBody("original"));
  const rig: IAutoMovieHumanPoseProjection = projection(edited);
  // The registered anatomical frame has +Z toward the person's left.
  for (const bone of eyes) {
    const before: IAutoMovieHumanBonePlacement | undefined = original.posed.find((joint) => joint.bone === bone);
    const after: IAutoMovieHumanBonePlacement | undefined = rig.posed.find((joint) => joint.bone === bone);
    assert.ok(before && after);
    const shift: number = bone === "leftEye" ? 0.002 : -0.002;
    assert.ok(Math.abs(after.position.z - before.position.z - shift) < 1e-12);
  }
  const person: IAutoMovieResult<IAutoMovieModelProducts.IHumanoid, IAutoMovieCompilerFinding, null> =
    compiler.model.product(edited, { type: "humanoid" });
  if (!person.success) assert.fail(JSON.stringify(person.errors));
  assert.ok(person.value.skeleton);
  const take: ReturnType<typeof compiler.motion.author.prepare> = compiler.motion.author.prepare({
    type: "performance", id: "sdk-human-export", location,
    performers: [{
      id: subject, location, seed: "sdk-human-export",
      source: {
        type: "spawn", subject: edited,
        frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
      profile: { proficiency: { type: "level", level: "trained" } },
      actions: AutoMovieMotionHumanChain.subject(subject).play({
        id: "cross", location,
        ...AutoMovieMotionHumanGait.walk({ to: { x: 0, y: 0, z: 2 } }),
      }).actions,
    }],
  });
  if (!take.success) assert.fail(JSON.stringify(take.errors));
  const performance: IAutoMoviePerformanceReader = take.value;
  const duration: number = performance.interval.end;
  assert.ok(Number.isFinite(duration) && duration > 0);
  // The authored clip is the piecewise-linear root path through these frames.
  // Its export budget excludes any difference from the continuous gait law.
  const intervals: number = Math.ceil(60 * duration);
  const times: number[] = [];
  const values: number[] = [];
  for (let frame: number = 0; frame <= intervals; ++frame) {
    const seconds: number = duration * (frame / intervals);
    const sample: IAutoMovieResult<
      IAutoMoviePerformanceReader.ISample,
      IAutoMovieCompilerFinding,
      null
    > = performance.read({ filmSecond: seconds });
    if (!sample.success) assert.fail(JSON.stringify(sample.errors));
    const position: IAutoMovieVector3 = sample.value.performers[0]!.root.position;
    times.push(seconds);
    values.push(position.x, position.y, position.z);
  }
  assert.ok(
    Math.hypot(values[3 * intervals]!, values[3 * intervals + 2]! - 2) <=
      AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
    "The walk ends away from its goal",
  );
  const path: ReturnType<typeof compiler.motion.query.prepareClip> = compiler.motion.query.prepareClip(
    {
      id: "walk",
      name: "walk",
      duration,
      loop: "none",
      tracks: [
        {
          channel: { kind: "node", node: subject, path: "translation" },
          times,
          values,
          interpolation: "linear",
        },
      ],
    },
  );

  if (!path.success) assert.fail(JSON.stringify(path.errors));
  const asset: Omit<IAutoMovieModel, "id"> = {
    name: null,
    origin: "generated",
    skeleton: person.value.skeleton,
    body: null,
    materials: [],
    asset: null,
    parts: eyes.map(
      (bone: (typeof eyes)[number]): IAutoMovieModelPart => ({
        id: bone,
        name: null,
        attachedBone: bone,
        material: null,
        transform: null,
        geometry: {
          type: "primitive",
          shape: { type: "sphere", radius: 0.002 },
        },
      }),
    ),
  };
  const scene: IAutoMovieResult<IAutoMovieModel, IAutoMovieCompilerFinding, null> = compiler.model.product({
    type: "supplied-model",
    id: subject,
    location: { file: "test_sdk_human_export.ts", line: 184, column: 3 },
    source: { type: "asset", model: asset },
  }, { type: "scene" });
  compiler.close();
  assert.ok(scene.success);
  const model: IAutoMovieModel = scene.value;
  // Each endpoint has one inward limit, and every interior knot has two.
  const calls: number = 3 * times.length - 2;
  assert.ok(calls <= 1024);
  const request: IAutoMovieExportModel = {
    type: "model",
    model: subject,
    revision: "edited-walk",
    evaluation: {
      type: "clips",
      clips: [{ id: "walk", start: 0, end: duration }],
    },
    target: {
      format: "glb",
      recipient: "glTF 2.0",
      extensions: [],
      influences: 8,
    },
    limits: {
      captureBytes: 1024 * 1024,
      outputBytes: 1024 * 1024,
      samples: calls,
    },
    required: ["hierarchy", "geometry", "animation", "timing"],
    budgets: [
      {
        feature: "animation",
        metric: "position-m",
        maximum: 0.0001,
        coverage: "sampled",
      },
      {
        feature: "timing",
        metric: "time-s",
        maximum: duration * 2 ** -23,
        coverage: "continuous",
      },
    ],
    allow: [
      { feature: "timing", loss: "approximated", source: null },
      { feature: "animation", loss: "approximated", source: null },
      { feature: "geometry", loss: "approximated", source: null },
      { feature: "driver", loss: "unsupported", source: null },
    ],
  };
  let releases: number = 0;
  let samples: number = 0;
  const source: IAutoMovieExportSource = {
    acquire: (): IAutoMovieExportSource.IGeneration => ({
      revision: request.revision,
      basis: "right-handed-y-up",
      metersPerUnit: 1,
      captureBytes: 0,
      models: [model],
      scenes: [],
      production: null,
      clips: [
        {
          id: "walk",
          duration,
          channels: [
            {
              source: ["model", subject],
              path: "translation",
              interpolation: "LINEAR",
              times,
            },
          ],
          sample(seconds: number): readonly number[][] {
            ++samples;
            const row: ReturnType<typeof path.value.read> = path.value.read(seconds);
            if (!row.success) assert.fail(JSON.stringify(row.errors));
            return [row.value[0]!.value];
          },
        },
      ],
      resources: [],
      outcomes: [],
      release: (): void => {
        ++releases;
      },
    }),
  };
  const missing: ReturnType<typeof AutoMovieExport.admit> =
    AutoMovieExport.admit({
      request: {
        ...request,
        evaluation: {
          type: "clips",
          clips: [{ id: "absent", start: 0, end: duration }],
        },
      },
      source,
    });
  assert.ok(!missing.success);
  assert.equal(missing.errors.length, 1);
  assert.equal(missing.errors[0].domain, "export");
  assert.equal(missing.errors[0].kind, "binding");
  assert.equal(missing.errors[0].value, "absent");
  assert.equal(releases, 1);
  for (const budget of [times.length, calls - 1]) {
    const limited: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit(
      {
        request: { ...request, limits: { ...request.limits, samples: budget } },
        source,
      },
    );
    assert.ok(limited.success);
    const blocked: Awaited<ReturnType<IAutoMovieExportAdmission["prepare"]>> =
      await limited.value.prepare();
    assert.ok(!blocked.success);
    assert.equal(blocked.errors[0]!.kind, "capacity");
    assert.equal(blocked.errors[0]!.path, "limits.samples");
    assert.equal(blocked.errors[0]!.value, budget + 1);
    assert.equal(samples, budget);
    samples = 0;
  }
  assert.equal(releases, 3);
  const capture: ReturnType<typeof AutoMovieExport.admit> =
    AutoMovieExport.admit({ request, source });
  assert.ok(capture.success);
  try {
    assert.equal(capture.value.report.capture?.revision, request.revision);
    assert.equal(releases, 3);
    assert.equal(samples, 0);
    const prepared: Awaited<ReturnType<IAutoMovieExportAdmission["prepare"]>> =
      await capture.value.prepare();
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    try {
      assert.equal(releases, 3);
      const delivery: ReturnType<IAutoMovieExportPrepared["write"]> = prepared.value.write();
      assert.ok(delivery.success);
      assert.equal(releases, 4);
      assert.equal(samples, calls);
      assert.equal(delivery.value.files.length, 1);
      const inspection: IAutoMovieExternalModelInspection =
        AutoMovieIngestExternalModel.inspectBytes({
          path: delivery.value.files[0]!.name,
          bytes: delivery.value.files[0]!.bytes,
          profile: "gltf-motion-v1",
        });
      assert.equal(inspection.counts.animations, 1);
      const decoded: IAutoMovieClip | undefined = inspection.motion?.takes[0];
      assert.ok(decoded);
      assert.equal(decoded.name, "walk");
      assert.equal(decoded.tracks.length, 1);
      const track: IAutoMovieTrack = decoded.tracks[0]!;
      assert.equal(track.interpolation, "linear");
      assert.ok(
        track.channel.kind === "node" && track.channel.path === "translation",
      );
      const root: string = track.channel.node;
      const target: IAutoMovieExternalMotionNodeInspection | undefined =
        inspection.motion?.nodes.find(
          (node: IAutoMovieExternalMotionNodeInspection): boolean => node.id === root,
        );
      assert.equal(target?.parent, null);
      // These are the exact binary32 payloads. The separate budget bounds the
      // displacement caused by rounding both positions and their key times.
      assert.equal(track.times.length, times.length);
      assert.equal(track.values.length, values.length);
      for (const [i, time] of times.entries())
        assert.equal(track.times[i], Math.fround(time));
      for (const [i, value] of values.entries())
        assert.equal(track.values[i], Math.fround(value));
    } finally {
      prepared.value.dispose();
    }
  } finally {
    capture.value.dispose();
  }
  assert.equal(releases, 4);
}
