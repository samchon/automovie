import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieDeliveryCrop,
  IAutoMovieFilmLayer,
  IAutoMovieProductionReader,
  IAutoMovieSequenceGap,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSampleBody,
} from "@automovie/interface";
import { statelessFilm } from "../compiler-services/statelessFilm";
import { compileTestProduction } from "../test/engine/compileTestProduction";
import { stageTestProduction } from "../test/engine/stageTestProduction";

import { planPoseKeypointSidecar } from "./planPoseKeypointSidecar";

describe("planPoseKeypointSidecar", (): void => {
  test("labels each output frame with the beats of the shots it shows", (): void => {
    const production: IAutoMovieProductionReader = compileTestProduction([
      { shot: "shot:a", duration: 1 },
      { shot: "shot:b", duration: 1 },
    ], 4);
    const sidecar = planPoseKeypointSidecar({ production });
    assert.deepEqual([sidecar.target, sidecar.fps, sidecar.frameCount], ["seq", 4, 8]);
    assert.deepEqual(
      sidecar.frames.map(({ frame, plays }) => [frame, plays.map(({ beat, weight, actors }) => [beat, weight, actors.map(({ node }) => node)])]),
      [0, 1, 2, 3, 4, 5, 6, 7].map((index: number) => [index, [[index < 4 ? "a" : "b", 1, ["ball"]]]]),
    );
  });

  test("samples each pictured frame exactly once across repeated plays", (): void => {
    const production: IAutoMovieProductionReader = compileTestProduction(
      ["shot:a", "shot:b", "shot:a"].map((shot) => ({ shot, duration: 1 })), 4,
    );
    const calls: number[] = [];
    const frame: IAutoMovieProductionReader["frame"] = (index) => {
      calls.push(index);
      return production.frame(index);
    };
    const sidecar = planPoseKeypointSidecar({
      production: Object.assign(Object.create(production) as IAutoMovieProductionReader, { frame }),
    });
    assert.deepEqual(calls, Array.from({ length: 12 }, (_, index) => index));
    assert.equal(sidecar.frameCount, 12);
    assert.deepEqual(sidecar.frames.map(({ frame, plays }) => [frame, plays[0]!.beat]),
      Array.from({ length: 12 }, (_, index) => [index, index >= 4 && index < 8 ? "b" : "a"]));
  });

  test("projects the links of every body that a staged play shows", (): void => {
    const production: IAutoMovieProductionReader = stageTestProduction(compileTestProduction([
      { shot: "shot:a", duration: 1 }, { shot: "shot:b", duration: 1 },
    ], 4), { "play-1": { bodies: ["cart", "horse", "dog"], gone: ["horse"] } });
    const { frames } = planPoseKeypointSidecar({ production });
    assert.deepEqual(frames.map(({ plays }) => plays[0]!.actors.map(({ node, keypoints }) => [node, keypoints.map(({ joint }) => joint)])), [
      ...Array.from({ length: 4 }, () => [["ball", ["ball"]]]),
      ...Array.from({ length: 4 }, () => [["cart", ["cart"]], ["dog", ["dog"]]]),
    ]);
    // The camera looks along -z, so x = 0 is the middle and the body goes to the right.
    const [first, second] = [frames[4]!, frames[5]!].map(({ plays }) => plays[0]!.actors[0]!.keypoints[0]!.x);
    assert.ok(Math.abs(first! - 0.5) < 1e-9 && second! > first!);
  });

  test("tells a frame without a picture, and writes the others", (): void => {
    const production: IAutoMovieProductionReader = stageTestProduction(
      compileTestProduction([{ shot: "shot:a", duration: 1 }], 4), { "play-0": { bodies: ["crane"] } },
    );
    const frame: IAutoMovieProductionReader["frame"] = (index) => index === 3
      ? { success: false, value: null, errors: [
          { kind: "range", path: "$", segments: [], sources: [], value: index, expected: "", reason: "No picture.", fix: "" },
        ] } as object as ReturnType<IAutoMovieProductionReader["frame"]>
      : production.frame(index);
    const { frames, misses } = planPoseKeypointSidecar({
      production: Object.assign(Object.create(production) as IAutoMovieProductionReader, { frame }),
    });
    assert.deepEqual(frames.map(({ plays }) => plays.flatMap(({ actors }) => actors.map(({ node }) => node))), [["crane"], ["crane"], ["crane"], []]);
    assert.deepEqual(misses.map(({ node, first, last, reason }) => [node, first, last, reason]), [[null, 3, 3, "No picture."]]);
  });

  test("preserves frame warnings and clipped-crop keypoint warnings in misses while retaining valid actors", (): void => {
    const production: IAutoMovieProductionReader = stageTestProduction(
      compileTestProduction([{ shot: "shot:a", duration: 1 }], 4),
      { "play-0": { bodies: ["crane"] } },
    );
    const frame: IAutoMovieProductionReader["frame"] = (index) => {
      const base = production.frame(index);
      if (!base.success || index !== 1) return base;
      return {
        ...base,
        warnings: [
          {
            producer: "film.focus",
            domain: "compiler",
            kind: "optics",
            severity: "warning",
            path: "focus",
            segments: ["focus"],
            sources: [],
            iterations: [],
            value: -1,
            expected: "Positive focus depth",
            reason: "Focus warning on frame 1.",
            fix: "Adjust focus.",
          },
        ],
      };
    };
    // Oversized crop reaching past the gate triggers a clipped-crop warning while still projecting keypoints.
    const { frames, misses } = planPoseKeypointSidecar({
      production: Object.assign(Object.create(production) as IAutoMovieProductionReader, { frame }),
      crop: { left: -0.2, top: 0, right: 1.0, bottom: 1.0 },
    });
    assert.equal(frames.length, 4);
    assert.ok(frames.every(({ plays }) => plays[0]!.actors.length === 1));
    assert.ok(misses.some(({ node, first, last, reason }) => node === null && first === 1 && last === 1 && reason === "Focus warning on frame 1."));
    assert.ok(misses.some(({ node }) => node === "crane"));
  });

  test("Project all present actors in a single traversal of each compiled view", (): void => {
    const film = statelessFilm();
    const gap: IAutoMovieSequenceGap = {
      type: "gap",
      id: "black",
      frames: 1,
      filler: { r: 0, g: 0, b: 0, a: 1, hex: null },
    };

    for (const count of [16, 32]) {
      const names: string[] = Array.from({ length: count }, (_, i: number) => `actor-${i}`);
      const base: IAutoMovieProductionReader = stageTestProduction(
        compileTestProduction([{ shot: "shot:a", duration: 0.5 }, gap], 2),
        { "play-0": { bodies: [...names, "missing-body"], gone: ["missing-body"] } },
      );

      let idReads: number = 0;
      let rotationReads: number = 0;
      const wrapped: IAutoMovieProductionReader = Object.assign(
        Object.create(base) as IAutoMovieProductionReader,
        {
          frame(index: number) {
            const read = base.frame(index);
            if (!read.success || read.value === null) return read;
            const wrapLayer = (layer: IAutoMovieFilmLayer): IAutoMovieFilmLayer => {
              const origBodies = layer.view.staged.motion.bodies;
              const countedBodies = origBodies.map(
                (body: IAutoMovieStagedMotion["bodies"][number], idx: number) => {
                  const bodyId: string = body.id;
                  return {
                    ...body,
                    get id(): string {
                      if (idx < count) ++idReads;
                      return bodyId;
                    },
                  };
                },
              );
              const origRot = layer.view.camera.rotation;
              const origSampleBodies = layer.view.staged.sample.bodies.map(
                (s: IAutoMovieStagedSampleBody, idx: number): IAutoMovieStagedSampleBody => {
                  if (s.type !== "present" || idx !== count - 1) return s;
                  const behind = Float64Array.from(s.frames);
                  // Put the last body strictly behind the camera (+z past camera.position.z while camera looks along -z).
                  behind[2] = layer.view.camera.position.z + 5;
                  return { ...s, frames: behind };
                },
              );
              return {
                ...layer,
                view: {
                  ...layer.view,
                  camera: {
                    ...layer.view.camera,
                    get rotation(): typeof origRot {
                      ++rotationReads;
                      return origRot;
                    },
                  },
                  staged: {
                    motion: { ...layer.view.staged.motion, bodies: countedBodies },
                    sample: { ...layer.view.staged.sample, bodies: origSampleBodies },
                  },
                },
              };
            };
            const pic = read.value.picture;
            return {
              ...read,
              value: {
                ...read.value,
                picture:
                  pic.type === "play"
                    ? wrapLayer(pic)
                    : pic.type === "blend"
                      ? {
                          ...pic,
                          outgoing: wrapLayer(pic.outgoing),
                          incoming: wrapLayer(pic.incoming),
                        }
                      : pic,
              },
            };
          },
        },
      );

      const sidecar = planPoseKeypointSidecar({ production: wrapped });
      assert.equal(sidecar.frameCount, 2);
      assert.equal(sidecar.frames[0]!.plays[0]!.actors.length, count);
      assert.deepEqual(sidecar.frames[1]!.plays, []);
      // Linear body-ID reads (N, not N*(N+1)/2) and exactly one camera inverse for frame 0, zero for gap frame 1.
      assert.equal(idReads, count);
      assert.equal(rotationReads, 1);
      // Point behind camera yields NaN and inFrame === false.
      const behindKey = sidecar.frames[0]!.plays[0]!.actors[count - 1]!.keypoints[0]!;
      assert.ok(Object.is(behindKey.x, NaN) && Object.is(behindKey.y, NaN) && !behindKey.inFrame);

      // Control: per-actor film.keypoints() on the same compiled view hits quadratic 136/528 ID reads and N inverses.
      idReads = 0;
      rotationReads = 0;
      const frame0 = wrapped.frame(0);
      assert.ok(frame0.success && frame0.value !== null && frame0.value.picture.type === "play");
      const view0 = frame0.value.picture.view;
      const controlActors = names.map((node: string) => {
        const res = film.keypoints(view0, node);
        assert.ok(res.success);
        return { node, keypoints: res.value };
      });
      assert.deepEqual(sidecar.frames[0]!.plays[0]!.actors, controlActors);
      assert.equal(idReads, (count * (count + 1)) / 2);
      assert.equal(rotationReads, count);

      // Invalid crop reports every present actor without inverting camera rotation.
      rotationReads = 0;
      const badCrop = planPoseKeypointSidecar({
        production: wrapped,
        crop: { left: 0.9, right: 0.1, top: 0, bottom: 1 },
      });
      assert.deepEqual(badCrop.frames[0]!.plays[0]!.actors, []);
      assert.equal(badCrop.misses.length, count);
      assert.equal(rotationReads, 0);

      // Crop edit and undo match fresh sidecar exactly.
      const cropEdit: IAutoMovieDeliveryCrop = { left: 0.25, right: 1, top: 0, bottom: 0.8 };
      const cropped = planPoseKeypointSidecar({ production: wrapped, crop: cropEdit });
      assert.notDeepEqual(cropped.frames[0]!.plays[0]!.actors, sidecar.frames[0]!.plays[0]!.actors);
      const undone = planPoseKeypointSidecar({ production: wrapped });
      assert.deepEqual(undone.frames[0]!.plays[0]!.actors, sidecar.frames[0]!.plays[0]!.actors);
    }

    // Repeated body IDs across outgoing and incoming plays of a dissolve keep distinct per-play projections.
    const dissolveCompiled: IAutoMovieProductionReader = compileTestProduction([
      { shot: "shot:a", duration: 1, dissolve: 0.5 },
      { shot: "shot:b", duration: 1 },
    ], 2);
    const shiftLayer = (layer: IAutoMovieFilmLayer, x: number): IAutoMovieFilmLayer => ({
      ...layer,
      view: {
        ...layer.view,
        staged: {
          ...layer.view.staged,
          sample: {
            ...layer.view.staged.sample,
            bodies: layer.view.staged.sample.bodies.map((body) => {
              if (body.type !== "present") return body;
              const frames = Float64Array.from(body.frames);
              frames[0] = x;
              return { ...body, frames };
            }),
          },
        },
      },
    });
    const dissolveBase: IAutoMovieProductionReader = Object.assign(
      Object.create(dissolveCompiled) as IAutoMovieProductionReader,
      {
        frame(index: number) {
          const read = dissolveCompiled.frame(index);
          if (!read.success || read.value === null || read.value.picture.type !== "blend") return read;
          return {
            ...read,
            value: {
              ...read.value,
              picture: {
                ...read.value.picture,
                outgoing: shiftLayer(read.value.picture.outgoing, -0.5),
                incoming: shiftLayer(read.value.picture.incoming, 0.5),
              },
            },
          };
        },
      },
    );
    const dissolveSidecar = planPoseKeypointSidecar({ production: dissolveBase });
    const mixedFrame = dissolveSidecar.frames.find(({ plays }) => plays.length === 2);
    assert.ok(mixedFrame !== undefined);
    assert.equal(mixedFrame.plays[0]!.actors[0]!.node, "ball");
    assert.equal(mixedFrame.plays[1]!.actors[0]!.node, "ball");
    assert.ok(
      mixedFrame.plays[0]!.actors[0]!.keypoints[0]!.x! <
        mixedFrame.plays[1]!.actors[0]!.keypoints[0]!.x!,
    );
  });
});
