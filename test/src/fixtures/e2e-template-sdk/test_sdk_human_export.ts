import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieKinematicsSequence } from "@automovie/kinematics";
import {
  AutoMovieExport,
  AutoMovieIngestExternalModel,
} from "@automovie/exchange";
import {
  AutoMovieHumanCanonicalBody,
  AutoMovieHumanParameters,
} from "@automovie/human";
import type {
  IAutoMovieClip,
  IAutoMovieExportAdmission,
  IAutoMovieExportModel,
  IAutoMovieExportPrepared,
  IAutoMovieExportSource,
  IAutoMovieExternalModelInspection,
  IAutoMovieExternalMotionNodeInspection,
  IAutoMovieHumanCanonicalBody,
  IAutoMovieHumanParameters,
  IAutoMovieCompilerFinding,
  IAutoMovieModel,
  IAutoMovieResult,
  IAutoMovieModelPart,
  IAutoMoviePose,
  IAutoMovieTrack,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanBody,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanGait,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import assert from "node:assert/strict";

import { M_AVERAGE } from "../../internal/people/M_AVERAGE";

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
  const rig: IAutoMovieHumanCanonicalBody.IBody =
    AutoMovieHumanCanonicalBody.prepare(restored.value.parameters, {
      id: subject,
      mass: M_AVERAGE.mass,
    });
  const original: IAutoMovieHumanCanonicalBody.IBody =
    AutoMovieHumanCanonicalBody.prepare(M_AVERAGE.params, {
      id: "original",
      mass: M_AVERAGE.mass,
    });
  // The symmetric edit moves each eye outward by 2 mm in the canonical frame.
  const eyes = ["leftEye", "rightEye"] as const;
  for (const bone of eyes) {
    const match = (joint: IAutoMovieHumanCanonicalBody.IJoint): boolean =>
      joint.bone === bone;
    const before: IAutoMovieHumanCanonicalBody.IJoint | undefined =
      original.joints.find(match);
    const after: IAutoMovieHumanCanonicalBody.IJoint | undefined =
      rig.joints.find(match);
    assert.ok(before && after);
    const shift: number = bone === "leftEye" ? 0.002 : -0.002;
    assert.ok(Math.abs(after.position[0] - before.position[0] - shift) < 1e-12);
  }

  const take: ReturnType<typeof AutoMovieMotionHumanPerformance.prepare> =
    AutoMovieMotionHumanPerformance.prepare({
      seed: "sdk-human-export",
      performers: [
        {
          subject,
          body: AutoMovieMotionHumanBody.create(
            rig.skeleton,
            rig.profile,
            rig.anthropometry,
          ),
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      composition: AutoMovieMotionHumanChain.subject(subject).play({
        name: "walk",
        template: AutoMovieMotionHumanGait.walk,
        params: { to: { x: 0, y: 0, z: 2 } },
      }).node,
    });
  assert.ok(take.success);
  const duration: number = take.value.end;
  assert.ok(Number.isFinite(duration) && duration > 0);
  const pose: (seconds: number) => IAutoMoviePose = take.value.pose(subject);
  // The authored clip is the piecewise-linear root path through these frames.
  // Its export budget excludes any difference from the continuous gait law.
  const intervals: number = Math.ceil(60 * duration);
  const times: number[] = [];
  const values: number[] = [];
  for (let frame: number = 0; frame <= intervals; ++frame) {
    const seconds: number = duration * (frame / intervals);
    const position: IAutoMovieVector3 | undefined = pose(
      seconds,
    ).root?.translation;
    assert.ok(position);
    times.push(seconds);
    values.push(position.x, position.y, position.z);
  }
  assert.ok(
    Math.hypot(values[3 * intervals]!, values[3 * intervals + 2]! - 2) < 0.2,
  );
  const path: AutoMovieKinematicsSequence.ISampleClip = AutoMovieKinematicsSequence.prepareSampleClip(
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

  const asset: Omit<IAutoMovieModel, "id"> = {
    name: null,
    origin: "generated",
    skeleton: rig.skeleton,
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
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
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
            return [path.sample(seconds)[0]!.value];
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
