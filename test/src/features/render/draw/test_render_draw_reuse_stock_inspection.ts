import type {
  IAutoMovieDialogueMouths,
  IAutoMovieDrawnMouth,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionRequest,
  IAutoMoviePlaybackEntry,
} from "@automovie/interface";
import {
  AutoMovieRenderDrawPlacement,
  AutoMovieRenderFilm,
  AutoMovieRenderInspectionCamera,
  AutoMovieRenderInspectionRequest,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderFilmProduction,
  type IAutoMovieRenderInspectionHandle,
} from "@automovie/render";
import assert from "node:assert/strict";
import {
  BoxGeometry,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
} from "three";

import { createDrawInspection } from "../../../../../packages/render/src/internal/draw-session/createDrawInspection";

/**
 * Adjacent review views share a stock film's validated delivery inspection.
 *
 * Scenarios:
 *
 * 1. Two views at each of two exact instants bind four fresh inspections and
 *    seek all four pictures. The delivery-camera reader runs twice. Moving to
 *    the earlier instant again evaluates it again.
 * 2. Every picture records just its own final seek's mouth reads, including
 *    on a hit. A mutation of one returned packet leaves the next packet intact.
 * 3. A changed mode, delivery raster, delivery projection, camera layers,
 *    scene, shot clock, omitted audit or replaced speech input breaks reuse.
 * 4. An arbitrary draw callback and a film's authored diagnostics run again
 *    at the same time and refuse a mismatched packet on the second call.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines the adjacent draw boundary, exact camera invalidation, final mouth records and custom refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Mounts a stock film, places it through DrawPlacement and drives the draw page's inspection component for each review request. A real camera requirement counts observations and the resulting handles and mouth records identify the four placements.
 * @evidence contracts/development/testing.md#independent-expectations Two times need two stock observations and map to frame indices 2 and 3 at 4 fps. The track and fixture place a scratch-only speaker at frame 1, so frame 2 can retain only the actor's jaw. Source and camera changes and invalid custom packets have independently counted calls and refusal messages.
 */
export async function test_render_draw_reuse_stock_inspection(): Promise<void> {
  const scene: Scene = new Scene();
  const camera: PerspectiveCamera = new PerspectiveCamera(60, 2, 0.1, 100);
  const actor: Mesh<BoxGeometry, MeshBasicMaterial> = new Mesh(
    new BoxGeometry(1, 1, 1),
    new MeshBasicMaterial(),
  );
  actor.name = "actor";
  actor.position.z = -4;
  scene.add(actor);
  const audits: number[] = [];
  const seeks: number[] = [];
  let mouths: IAutoMovieDialogueMouths | undefined;
  const production: IAutoMovieRenderFilmProduction = {
    scene,
    camera,
    speak: (source: IAutoMovieDialogueMouths): void => {
      mouths = source;
    },
    seek: (seconds: number): void => {
      seeks.push(seconds);
      mouths?.jaw(seconds === 0.25 ? "scratch" : "actor", seconds);
    },
    inspectionCamera: (
      sample: IAutoMovieRenderDrawScene.IPlacedSample,
    ): IAutoMovieRenderFilmProduction.IInspectionCamera => {
      audits.push(sample.time.filmTime);
      return { targets: [{ path: "actor", target: actor }] };
    },
    dispose: (): void => {
      actor.geometry.dispose();
      actor.material.dispose();
    },
  };
  const subject: IAutoMovieRenderDrawScene = await AutoMovieRenderFilm.subject(
    "stock",
    {
      durationSeconds: 2,
      fps: 4,
      width: 32,
      height: 16,
      create: async () => production,
    },
  ).create();
  const placement: AutoMovieRenderDrawPlacement = new AutoMovieRenderDrawPlacement(
    "stock",
    subject,
    { localClippingEnabled: false },
  );
  const inspection = createDrawInspection();
  const request: IAutoMovieInspectionRequest = AutoMovieRenderInspectionRequest.parseRequest(
    (): undefined => undefined,
  );
  const selected: IAutoMovieInspectionRequest = {
    ...request,
    parts: ["actor"],
  };
  const track = {
    fps: 4,
    lines: [
      {
        line: "line",
        actor: "actor",
        startFrame: 1,
        endFrame: 4,
        jaw: [1, 2, 3],
        ranges: null,
      },
    ],
  };
  placement.speak(track);

  const pictures: number[] = [];
  try {
    const first = await draw(0.5, request);
    assert.equal(first.packet?.time.outputFrame, 2);
    assert.equal(
      first.packet?.coverage.some(
        (row) => row.check === "camera-framing" && row.success,
      ),
      true,
    );
    Object.assign(first.packet!.time, { filmTime: 1.5 });
    const side = await draw(0.5, selected);
    assert.equal(side.packet?.time.filmTime, 0.5);
    assert.equal(side.packet?.time.outputFrame, 2);
    assert.notEqual(first.handle, side.handle);
    assert.equal(first.camera, camera);
    assert.notEqual(side.camera, camera);
    const later = await draw(0.75, request);
    const laterSide = await draw(0.75, selected);
    assert.notEqual(later.handle, laterSide.handle);
    assert.equal(laterSide.packet?.time.outputFrame, 3);
    assert.deepEqual(audits, [0.5, 0.75]);
    assert.deepEqual(pictures, [0.5, 0.5, 0.75, 0.75]);
    assert.equal(seeks.includes(0.25), true);
    assert.deepEqual(first.mouths, [{ actor: "actor", jaw: 2 }]);
    assert.deepEqual(side.mouths, first.mouths);
    assert.deepEqual(later.mouths, [{ actor: "actor", jaw: 3 }]);
    assert.deepEqual(laterSide.mouths, later.mouths);

    await draw(0.5, request);
    await draw(0.5, selected, "delivery");
    subject.width = 64;
    await draw(0.5, request, "delivery");
    camera.zoom = 2;
    camera.updateProjectionMatrix();
    await draw(0.5, request, "delivery");
    camera.layers.enable(1);
    await draw(0.5, request, "delivery");
    assert.equal(audits.length, 7);

    assert.equal(
      (await draw(0.5, selected, "delivery", true)).packet,
      undefined,
    );
    await draw(0.5, request, "delivery");
    inspection.clear();
    placement.speak({ fps: 4, lines: [] });
    const replaced = await draw(0.5, request, "delivery");
    assert.equal(replaced.mouths?.[0]?.jaw, 0);
    assert.equal(audits.length, 9);

    const entry: IAutoMoviePlaybackEntry = {
      entry: 0,
      shot: "first",
      start: 0,
      played: 2,
      offset: 0,
    };
    placement.restore();
    const replacement: Scene = new Scene();
    replacement.add(actor);
    subject.scene = replacement;
    await draw(0.5, request, "delivery");
    subject.cut = { entries: [entry], runtime: 2 };
    await draw(0.5, request, "delivery");
    entry.offset = 0.25;
    await draw(0.5, selected, "delivery");
    await draw(0.5, request, "delivery");
    assert.equal(audits.length, 12);

    for (const film of [false, true]) {
      let calls: number = 0;
      const inspectPlaced: NonNullable<IAutoMovieRenderDrawScene["inspectPlaced"]> =
        (sample): IAutoMovieInspectionDiagnostics => ({
          scope: "custom",
          time: ++calls === 1 ? sample.time : { filmTime: 0 },
          findings: [],
          coverage: [],
        });
      const custom: IAutoMovieRenderDrawScene = film
        ? await AutoMovieRenderFilm.subject("custom", {
            durationSeconds: 2,
            fps: 4,
            create: async () => ({ ...production, inspectPlaced }),
          }).create()
        : { ...subject, inspectPlaced };
      const start = inspection.begin();
      assert.equal(
        start.observe(custom, 0.5, "capture", undefined, false, null, () => {})
          ?.time.outputFrame,
        2,
      );
      start.complete();
      assert.throws(
        () =>
          inspection
            .begin()
            .observe(custom, 0.5, "capture", undefined, false, null, () => {}),
        /Inspection diagnostics do not match the placed sample/,
      );
      assert.equal(calls, 2);
    }
  } finally {
    placement.restore();
    subject.dispose();
  }

  async function draw(
    seconds: number,
    review: IAutoMovieInspectionRequest,
    mode: "capture" | "delivery" = "capture",
    omit: boolean = false,
  ): Promise<{
    handle: IAutoMovieRenderInspectionHandle;
    packet: IAutoMovieInspectionDiagnostics | undefined;
    camera: AutoMovieRenderInspectionCamera.IResolveViewResult["camera"];
    mouths: IAutoMovieDrawnMouth[] | undefined;
  }> {
    const sample = inspection.begin();
    let packet: IAutoMovieInspectionDiagnostics | undefined;
    const lastSeek: number = seeks.length;
    const handle: IAutoMovieRenderInspectionHandle = await placement.inspect(
      review,
      seconds,
      (placed, clearMouths): void => {
        assert.deepEqual(seeks.slice(lastSeek), [seconds]);
        if (!omit)
          packet = sample.observe(
            subject,
            seconds,
            mode,
            undefined,
            false,
            placed,
            clearMouths,
          );
      },
    );
    const text: string = review === request ? "film" : "4,0,-4:0,0,-4";
    const resolved: AutoMovieRenderInspectionCamera.IResolveViewResult =
      AutoMovieRenderInspectionCamera.resolveView({
        text,
        view: AutoMovieRenderInspectionRequest.parseView(text),
        bounds: null,
        camera,
        seconds,
        width: subject.width,
        height: subject.height,
      });
    pictures.push(seconds);
    sample.complete();
    return {
      handle,
      packet,
      camera: resolved.camera,
      mouths: placement.mouths(),
    };
  }
}
