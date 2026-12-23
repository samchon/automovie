import type {
  IAutoMovieCaptureAdmissionError,
  IAutoMovieCapturePlanRequest,
  IAutoMovieConstraintError,
  IAutoMovieFilmOptics,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionPick,
  IAutoMovieInspectionPickPoint,
  IAutoMovieInspectionTrail,
  IAutoMoviePlaybackLayer,
  IAutoMovieResult,
} from "@automovie/interface";
import {
  AutoMovieRenderCapture,
  AutoMovieRenderDraw,
  AutoMovieRenderFilmDisplay,
  AutoMovieRenderInspection,
  AutoMovieRenderInspectionCamera,
  AutoMovieRenderInspectionEffect,
  AutoMovieRenderInspectionOverlay,
  AutoMovieRenderPass,
  AutoMovieRenderVideo,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderInspectionHandle,
  type IAutoMovieRenderPass,
} from "@automovie/render";
import * as THREE from "three";

import type { AutoMovieViewerInspector } from "../../inspector/AutoMovieViewerInspector";
import type { AutoMovieViewerInspectorPlayhead } from "../../inspector/AutoMovieViewerInspectorPlayhead";
import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IAutoMovieViewerInspectorSceneHost } from "../../inspector/IAutoMovieViewerInspectorSceneHost";
import type { IInspectorDiagnosticLog } from "./IInspectorDiagnosticLog";
import type { IInspectorLive } from "./IInspectorLive";
import type { IInspectorSound } from "./IInspectorSound";
import type { IInspectorStages } from "./IInspectorStages";
import type { IInspectorTransition } from "./IInspectorTransition";
import { assertInspectorRaster } from "./assertInspectorRaster";
import { assertInspectorReports } from "./assertInspectorReports";
import { createInspectorDiagnosticLog } from "./createInspectorDiagnosticLog";
import { createInspectorSound } from "./createInspectorSound";
import { createInspectorStages } from "./createInspectorStages";
import { createInspectorTransition } from "./createInspectorTransition";
import { disposeInspectorDiagnosticLog } from "./disposeInspectorDiagnosticLog";
import { disposeInspectorStages } from "./disposeInspectorStages";
import { disposeInspectorTransition } from "./disposeInspectorTransition";
import { differsBeyondInspectorTrails } from "./differsBeyondInspectorTrails";
import { drawInspectorFiller } from "./drawInspectorFiller";
import { drawInspectorPass } from "./drawInspectorPass";
import { dropInspectorTrails } from "./dropInspectorTrails";
import { findInspectorPass } from "./findInspectorPass";
import { finishInspectorTransition } from "./finishInspectorTransition";
import { firstInspectorSecond } from "./firstInspectorSecond";
import { followInspectorSampling } from "./followInspectorSampling";
import { followInspectorSize } from "./followInspectorSize";
import { frameInspectorView } from "./frameInspectorView";
import { holdInspectorView } from "./holdInspectorView";
import { inspectInspectorRequest } from "./inspectInspectorRequest";
import { installInspectorRequest } from "./installInspectorRequest";
import { isInspectorTransitionByShot } from "./isInspectorTransitionByShot";
import { messageOfInspectorError } from "./messageOfInspectorError";
import { mixInspectorSound } from "./mixInspectorSound";
import { observeInspectorDiagnostics } from "./observeInspectorDiagnostics";
import { overInspectorTransition } from "./overInspectorTransition";
import { placeInspectorTransition } from "./placeInspectorTransition";
import { readInspectorAddress } from "./readInspectorAddress";
import { readInspectorFacts } from "./readInspectorFacts";
import { releaseInspectorSteps } from "./releaseInspectorSteps";
import { reportInspectorLabels } from "./reportInspectorLabels";
import { resolveInspectorCamera } from "./resolveInspectorCamera";
import { sampleInspectorFrame } from "./sampleInspectorFrame";
import { sizeInspectorRaster } from "./sizeInspectorRaster";
import { writeInspectorInspection } from "./writeInspectorInspection";

/**
 * Mount a subject on the inspector's canvas and draw it every animation frame.
 *
 * Frames draw the playhead's second through the request's first view. The
 * instance is created at once and arrives later. On arrival the mount checks
 * its clock and raster, seeks it to the request's first second and waits until
 * it is ready there, seeking again when a newer request starts at another
 * second, lists its paths and that second's marks, applies the
 * newest request's inspection, sets the playhead's duration and second,
 * reports `ready` and schedules the first frame. When the scene refuses the
 * inspection, the mount applies the inspection of the request that asks for
 * nothing and reports the refusal through `refused`.
 *
 * Each frame advances a playing playhead by the wall time since the last
 * frame, or by what its sound has played while the sound is on, follows the
 * host's size, and redraws when the playhead's snapshot or
 * the request changed. A redraw places the instance; once the instance is
 * ready, it runs the subject's steps on the placed scene, as the draw host
 * does, so a mirror or a surface feed shows the drawn second with the scene's
 * own materials, then installs or updates the inspection with the second's
 * marks, resolves the view and renders. A changed request is installed by the
 * same frame, whatever the subject does on its placed scene, and a scene that
 * refuses it is refused then. Every picture draws through `drawInspectorPass`, by
 * what its pass states: with the subject's optics and indirect shading for the
 * film's own picture.
 *
 * On a host that copies finished pictures to its page, a paused picture is first
 * drawn with one sample of each pixel and one moment, as playback is. When the
 * next frame finds nothing newer to draw, it draws the same second as delivery
 * does: with the delivery's pixels a side, and with every moment of the shutter
 * and point of the lens the optics average, one of them in each frame. The first
 * picture stays on the page until the finished one replaces it, and any change
 * ends the drawing. `refine(false)` leaves the first picture standing, and the
 * report's `precision` tells which one is shown.
 *
 * While a seek is pending no other starts, and the next frame seeks the newest
 * second, so a slow subject drops intermediate seconds. A request with a trail
 * is painted without it first, since only the trail needs the subject at other
 * seconds. The next frame samples it through Draw's bounded sampler while the
 * picture stays, places the drawn second again and paints both; a newer request
 * or playhead jump discards the pending samples. A trail that cannot be read is
 * refused alone, and the rest of the request stays. A drawing error pauses
 * playback and is reported once until a frame draws again.
 *
 * The picture's aspect is the subject's raster, not the canvas's, so a view
 * frames what a capture of the same subject frames; the page gives the canvas
 * that aspect. The mount adds no listener and holds at most one pending frame,
 * so mounting, disposing and mounting again on one canvas, as React's
 * StrictMode runs an effect, leaves one renderer and one frame loop. A mount
 * disposed before its instance arrives or is ready disposes the instance then
 * and creates no renderer, and a seek that resolves after dispose draws
 * nothing.
 *
 * A subject's steps read the second actually placed, before the inspection
 * changes the scene. An inspection whose stated effects disturb one of them is
 * restored before the seek and applied again after it; any other one, and
 * every one of a subject without steps, stays applied and only updates its
 * marks. A step that draws needs a WebGL renderer, and the report's
 * `unprepared` names those left out without one. An observed
 * subject's findings reach the report and the diagnostic log with the
 * playhead's playing flag and jump count, so uninterrupted playback can join
 * painted samples into an observed span. Its witness cubes are drawn over a pass
 * that takes them unless `overlay(false)` hid them; hiding them stops no check
 * and no report.
 *
 * `placeInspectorTransition` places the subject with the shown shot last, so
 * diagnostics, marks, camera and inspection pictures follow it as in the draw
 * page. A transition whose picture mixes shots paints and holds its other layers
 * first, each under the pass, and composites them by their `playbackLayersAt`
 * weights under the full-strength witness cubes, so a dissolve and a fade match
 * delivery. The report's `alone` names the shot of any other picture there.
 *
 * The page draws the request's first view and first pass; the capture command
 * draws them all. While paused, the inspection places the labels the request
 * asks for on the picture's pixels and reports them in CSS pixels, with the
 * stamp's font pixel at least one CSS pixel of the canvas, as a capture keeps
 * it at least one sheet pixel; a named view with a focus frames what the focus
 * selects. While paused, `AutoMovieRenderInspection.pick` answers the points
 * the request picks on the placed scene through the painted camera, with a
 * scene-changing inspection lifted around the query, and `picks` reports them.
 *
 * @param props The subject and its name, the first request, the borrowed
 *   playhead, the canvas host and the report.
 * @returns The mount's request, overlay and release controls.
 */
export function mountInspectorScene(
  props: AutoMovieViewerInspector.ISceneProps,
): IAutoMovieViewerInspectorScene {
  const { host, playhead, report } = props;
  const diagnosticLog: IInspectorDiagnosticLog =
    createInspectorDiagnosticLog(report);
  const witnessCubes: ReturnType<
    typeof AutoMovieRenderInspectionOverlay.createDiagnosticOverlay
  > = AutoMovieRenderInspectionOverlay.createDiagnosticOverlay();
  let disposed: boolean = false;
  let witnesses: boolean = true;
  let refining: boolean = true;
  let audible: boolean = false;
  const supersample: number =
    props.supersample ?? AutoMovieRenderFilmDisplay.SUPERSAMPLE;
  // Resumes a paused picture that waits for the next frame to draw a sample.
  let wake: (() => void) | undefined;
  let sound: IInspectorSound | undefined;
  let wanted: IAutoMovieCapturePlanRequest = props.request;
  let live: IInspectorLive | undefined;
  let markFindings: readonly IAutoMovieConstraintError[] = [];
  function recordMarkFindings(
    findings: readonly IAutoMovieConstraintError[],
  ): void {
    markFindings = findings;
  }
  let reportedTrails = false;
  let reportedPicks: boolean = false;
  let reportedUnprepared: readonly string[] = [];
  let reportedAlone: string | null = null;
  let reportedSampling: boolean = false;
  let reportedPrecision: string | undefined;

  // The instance arrives later; one that arrives after dispose is released at once.
  props.subject
    .create()
    .then(async (instance: IAutoMovieRenderDrawScene): Promise<void> => {
      if (disposed) instance.dispose();
      else await arrive(instance);
    })
    .catch((error: unknown): void => {
      if (!disposed) report.error(messageOfInspectorError(error));
    });

  /**
   * Take an arrived instance into use once it is ready at its first second,
   * releasing it if anything fails.
   */
  async function arrive(instance: IAutoMovieRenderDrawScene): Promise<void> {
    let seconds: number = 0;
    try {
      assertInspectorRaster(props.name, instance);
      assertInspectorReports(props.name, instance.reports);
      if (supersample < 1 || supersample % 1 !== 0)
        throw new RangeError(
          `A pixel has a whole number of samples a side, 1 or more, but got ${supersample}`,
        );
      playhead.setDuration(instance.durationSeconds);
      // Playback shows the frames delivery draws; a rate no encoder can carry
      // has no such frames, and its subject plays every instant.
      const rate: ReturnType<typeof AutoMovieRenderVideo.frameRate> =
        AutoMovieRenderVideo.frameRate(instance.fps);
      playhead.set({
        grid: rate.success ? { rate: rate.value, origin: 0 } : null,
      });
      let sought: number | undefined;
      let request: IAutoMovieCapturePlanRequest;
      // A request applied while the subject gets ready moves its first second.
      do {
        request = wanted;
        const first: ReturnType<typeof firstSecond> = firstSecond(
          request,
          instance,
        );
        if (!first.success) {
          report.error(first.errors.map(({ reason }) => reason).join("\n"), first.errors);
          instance.dispose();
          return;
        }
        followInspectorSampling(playhead, request);
        if (first.value === sought) continue;
        sought = first.value;
        playhead.seek(sought);
        seconds = playhead.getSnapshot().seconds;
        await instance.seek(seconds);
      } while (!disposed && wanted !== request);
    } catch (error) {
      if (!disposed) report.error(messageOfInspectorError(error));
      instance.dispose();
      return;
    }

    // A mount disposed while the subject got ready releases it unused.
    if (disposed) {
      instance.dispose();
      return;
    }
    const held: (() => void)[] = [(): void => instance.dispose()];
    try {
      // Facts are read before the inspection adds its own objects to the scene.
      const facts: IAutoMovieViewerInspectorScene.IFacts = readInspectorFacts({
        instance,
        seconds,
      });
      const { marks } = facts;

      const {
        renderer,
        compositor,
        page,
      }: IAutoMovieViewerInspectorSceneHost.ICreated = host.createRenderer();
      held.push((): void => renderer.dispose());
      const stages: IInspectorStages = createInspectorStages();
      held.push((): void => disposeInspectorStages(stages));
      const transition: IInspectorTransition = createInspectorTransition();
      held.push((): void => disposeInspectorTransition(transition));

      // The newest request, or the one that asks for nothing when the scene refuses it. A request that names its trail's marks can be judged only with their samples, so its refusal waits for them.
      let applied: IAutoMovieCapturePlanRequest = wanted;
      let inspection: IAutoMovieRenderInspectionHandle;
      let refusal: string | null = null;
      try {
        inspection = inspectInspectorRequest({
          ...{ instance, renderer, marks },
          request: applied,
        });
      } catch (error) {
        applied = {
          ...readInspectorAddress(""),
          subject: wanted.subject,
        };
        if (wanted.inspection.trail.length === 0) {
          refusal = messageOfInspectorError(error);
          wanted = applied;
        }
        inspection = inspectInspectorRequest({
          ...{ instance, renderer, marks },
          request: applied,
        });
      }
      held.push((): void => inspection.restore());
      live = {
        instance,
        renderer,
        compositor,
        page: page ?? null,
        opened: undefined,
        stages,
        transition,
        resolveView: AutoMovieRenderInspectionCamera.createViewResolver(),
        resolveHeldView: AutoMovieRenderInspectionCamera.createViewResolver(),
        inspection,
        applied,
        readMarks: AutoMovieRenderDraw.prepareInspectionMarks(
          instance,
          applied.inspection,
          recordMarkFindings,
        ),
        frame: undefined,
        lastMs: undefined,
        drawn: undefined,
        viewed: undefined,
        size: undefined,
        drawing: undefined,
        raster: undefined,
        refined: false,
        traced: undefined,
        dirty: true,
        seeking: false,
        lifted: false,
        ahead: undefined,
        error: null,
        labelled: false,
      };
      if (facts.sound && host.openAudio !== undefined) {
        const open: () => AudioContext = host.openAudio.bind(host);
        sound = createInspectorSound({
          playhead,
          open,
          mix: (): ReturnType<typeof mixInspectorSound> =>
            mixInspectorSound({ instance, read: props.readSound }),
          report: (state): void => report.sound?.(state),
        });
        held.push((): void => sound?.dispose());
        sound.turn(audible);
      }
      report.ready(facts);
      if (refusal !== null) report.refused(applied, refusal);
      report.legend([...inspection.legend]);
      live.frame = host.requestFrame(frame);
    } catch (error) {
      live = undefined;
      report.error(messageOfInspectorError(error));
      releaseInspectorSteps(held.reverse());
    }
  }

  /**
   * One animation frame: advance, follow the size, redraw when something
   * changed or draw a standing picture as delivery does, schedule the next.
   */
  function frame(nowMs: number): void {
    const now: IInspectorLive | undefined = live;
    if (disposed || now === undefined) return;
    now.frame = undefined;
    const wall: number =
      now.lastMs === undefined ? 0 : (nowMs - now.lastMs) / 1000;
    now.lastMs = nowMs;
    if (sound === undefined) playhead.advance(wall);
    else sound.advance(wall);

    const snapshot: AutoMovieViewerInspectorPlayhead.ISnapshot =
      playhead.getSnapshot();
    const drawable: boolean = follow(now, snapshot);
    if (drawable && !now.seeking) {
      if (now.dirty || snapshot !== now.drawn) draw(now, snapshot, false);
      else if (
        refining &&
        !now.refined &&
        !snapshot.playing &&
        now.error === null &&
        refinable(now)
      )
        draw(now, snapshot, true);
    }
    now.frame = host.requestFrame(frame);
    resume();
  }

  /** Let a picture that waits for a frame go on. */
  function resume(): void {
    const waiting: typeof wake = wake;
    wake = undefined;
    waiting?.();
  }

  /** Whether delivery draws the standing picture with more than one sample. */
  function refinable(now: IInspectorLive): boolean {
    return (
      now.page !== null &&
      now.compositor !== null &&
      !now.transition.filler &&
      averages(now, now.applied) &&
      (supersample > 1 || now.instance.optics !== undefined)
    );
  }

  /** Whether the pass of a request averages the samples of a pixel. */
  function averages(
    now: IInspectorLive,
    request: IAutoMovieCapturePlanRequest,
  ): boolean {
    const pass: IAutoMovieRenderPass | undefined = findInspectorPass(
      now.instance,
      request.inspection.shade,
    );
    return pass !== undefined && AutoMovieRenderPass.traits(pass).samples;
  }

  /** Follow the host's size, and tell whether there is something to draw on. */
  function follow(
    now: IInspectorLive,
    snapshot: AutoMovieViewerInspectorPlayhead.ISnapshot,
  ): boolean {
    const before: IInspectorLive["drawing"] = now.drawing;
    try {
      const drawable: boolean = followInspectorSize(now, host.size());
      if (now.drawing !== undefined && now.drawing !== before)
        report.drawing?.(now.drawing);
      return drawable;
    } catch (error) {
      fail(now, snapshot, error);
      return false;
    }
  }

  /**
   * Place one second and draw it once the subject is ready there; frames skip
   * drawing while a placement is pending. A fine picture is a standing one drawn
   * again with the delivery's samples.
   */
  function draw(
    now: IInspectorLive,
    snapshot: AutoMovieViewerInspectorPlayhead.ISnapshot,
    fine: boolean,
  ): void {
    now.dirty = false;
    now.drawn = snapshot;
    now.seeking = true;
    now.refined = fine;
    const request: IAutoMovieCapturePlanRequest = wanted;
    // The trails of a standing picture were sampled for it.
    const kept: IInspectorLive["traced"] = fine ? now.traced : undefined;
    if (!fine) now.traced = undefined;
    // Trails are sampled once the rest of their request is on the canvas.
    const sampling: boolean =
      kept === undefined &&
      request.inspection.trail.length !== 0 &&
      (now.ahead === request ||
        (now.viewed !== undefined &&
          !differsBeyondInspectorTrails(request, now.applied)));
    if (sampling && !snapshot.playing) tellSampling(true);
    function current(): boolean {
      const wantedPosition = playhead.getSnapshot();
      return (
        live === now &&
        wanted === request &&
        wantedPosition.jump === snapshot.jump &&
        wantedPosition.playing === snapshot.playing &&
        !(fine && now.dirty)
      );
    }
    // The optics of the samples the layer placed last was drawn with.
    let sampled: IAutoMovieFilmOptics | undefined;
    placePicture()
      .then((trails): void => {
        now.seeking = false;
        tellSampling(false);
        if (
          live !== now ||
          trails === null ||
          ((sampling || fine) && !current())
        )
          return;
        paint(now, snapshot, sampling ? { request, trails } : kept, sampled);
      })
      .catch((error: unknown): void => {
        now.seeking = false;
        tellSampling(false);
        if (live === now && (!(sampling || fine) || current()))
          fail(now, snapshot, error);
      });

    /** Wait for the next frame, and end a picture that is no longer wanted. */
    async function turn(): Promise<void> {
      await new Promise<undefined>(
        (resolve: (value: undefined) => void): void => {
          wake = (): void => resolve(undefined);
        },
      );
      if (!current())
        throw new Error("A newer picture replaced the one being sampled.");
    }

    /** Place a layer and draw the samples its optics average, one a frame. */
    async function sampleLayer(
      layer: Pick<IAutoMoviePlaybackLayer, "entry" | "shot"> | null,
    ): Promise<void> {
      sampled = await sampleInspectorFrame(now.stages, {
        renderer: now.renderer,
        instance: now.instance,
        seconds: snapshot.seconds,
        width: now.raster!.width,
        height: now.raster!.height,
        seek: async (at: number): Promise<void> => {
          await turn();
          await AutoMovieRenderDraw.placeAutoMovieDrawLayer(
            props.name,
            now.instance,
            layer,
            at,
          );
          AutoMovieRenderDraw.preparePlacedScene(
            now.instance,
            now.compositor,
            at,
          );
        },
        camera: (at: number): THREE.Camera =>
          viewCamera(now, at, request, now.resolveHeldView).camera,
        taken: (drawn: number, of: number): void =>
          tellPrecision(now, "drawing", { drawn, of }),
      });
    }

    /** Sample the trails, or refuse them alone and give null. */
    async function sampleTrails(): Promise<IAutoMovieInspectionTrail[] | null> {
      try {
        return await AutoMovieRenderDraw.samplePlayedTrails(
          props.name,
          now.instance,
          request.inspection,
          snapshot.seconds,
          current,
        );
      } catch (error) {
        if (current()) refuseTrails(now, request, snapshot.seconds, error);
        return null;
      }
    }

    async function placePicture(): Promise<IAutoMovieInspectionTrail[] | null> {
      sizeInspectorRaster(
        now,
        fine && averages(now, request) ? supersample : 1,
      );
      // The subject is sampled, and another request's layers are painted, without the inspection in force.
      if (
        sampling ||
        fine ||
        (request !== now.applied &&
          writeInspectorInspection(request) !==
            writeInspectorInspection(now.applied)) ||
        AutoMovieRenderDraw.disturbsPlacedSteps(
          now.instance,
          now.inspection.effects,
        )
      )
        lift(now);
      const trails: IAutoMovieInspectionTrail[] | null = sampling
        ? await sampleTrails()
        : [];
      if (trails === null || (sampling && !current())) return null;
      // This last placement restores the actual playhead pose and any transition.
      await placeInspectorTransition(now.transition, {
        name: props.name,
        instance: now.instance,
        request: request.inspection,
        compositor: now.compositor,
        seconds: snapshot.seconds,
        lift: (): void => {
          if (now.inspection.effects !== 0) lift(now);
        },
        paint: (): void => {
          if (!sampling || current())
            paintLayer(
              now,
              viewCamera(now, snapshot.seconds, request, now.resolveHeldView)
                .camera,
              snapshot.seconds,
              request,
              sampled,
            );
        },
        // Moments are averaged in the film's own picture only, as a capture does.
        ...(fine &&
        now.instance.optics !== undefined &&
        averages(now, request) &&
        AutoMovieRenderDraw.blendsTransition(
          request.inspection,
          now.instance.passes,
        )
          ? { sample: sampleLayer }
          : {}),
      });
      return trails;
    }
  }

  /**
   * Draw the second the subject is now at through the applied request's first
   * view, from the samples of `sampled` when it is given, and show it.
   */
  function paint(
    now: IInspectorLive,
    snapshot: AutoMovieViewerInspectorPlayhead.ISnapshot,
    traced?: IInspectorLive["traced"],
    sampled?: IAutoMovieFilmOptics,
  ): void {
    const { instance } = now;
    markFindings = [];
    try {
      if (now.transition.filler) {
        // A gap installs no request, so one the scene lacks a pass for waits.
        const pass: IAutoMovieRenderPass =
          findInspectorPass(instance, wanted.inspection.shade) ??
          findInspectorPass(instance, now.applied.inspection.shade)!;
        if (!finishInspectorTransition(now.transition, pass, (): void => {}))
          drawInspectorFiller(
            now.renderer,
            AutoMovieRenderPass.traits(pass).filler
              ? now.transition.filler
              : { r: 0, g: 0, b: 0, a: 1, hex: null },
          );
        present(now);
        tellPrecision(now, "delivery");
        tellAlone(null);
        if (reportedPicks) report.picks?.([], snapshot.seconds);
        reportedPicks = false;
        clearTrails(snapshot.seconds);
        // A gap shows no shot whose values could be told.
        for (const { id } of instance.reports ?? [])
          report.value?.({ id, seconds: snapshot.seconds, value: undefined });
        report.legend([]);
        if (now.labelled) {
          report.labels({ labels: [], dropped: 0, droppedLabels: [] });
          now.labelled = false;
        }
        if (now.error !== null) {
          now.error = null;
          report.error(null);
        }
        return;
      }
      const authoredDiagnostics: IAutoMovieInspectionDiagnostics | undefined =
        AutoMovieRenderDraw.observeAutoMoviePlacedInspection(
          instance,
          snapshot.seconds,
          "viewer",
          undefined,
          isInspectorTransitionByShot(now.transition),
        );
      // The subject's own values are read with the scene as placed and told with its picture.
      const values: IAutoMovieViewerInspectorScene.IValue[] =
        report.value === undefined
          ? []
          : (instance.reports ?? []).map(
              ({
                id,
                read,
              }: IAutoMovieRenderDrawScene.IReport): IAutoMovieViewerInspectorScene.IValue => ({
                id,
                seconds: snapshot.seconds,
                value: read(snapshot.seconds),
              }),
            );
      // The subject's drawing work, such as surface feeds, runs once on the placed scene's own materials before any shade applies, as the draw host runs it.
      tellUnprepared(
        AutoMovieRenderDraw.preparePlacedScene(
          instance,
          now.compositor,
          snapshot.seconds,
        ),
      );
      let paintedTrails: readonly IAutoMovieInspectionTrail[] | undefined;
      const trailMarks:
        | ReturnType<typeof AutoMovieRenderInspection.markTrails>
        | undefined =
        traced === undefined
          ? undefined
          : AutoMovieRenderInspection.markTrails(
              traced.trails,
              snapshot.seconds,
            );
      if (traced !== undefined) {
        if (
          installInspection(now, traced.request, snapshot.seconds, trailMarks)
        ) {
          now.applied = traced.request;
          now.traced = traced;
          if (report.motionTrails !== undefined)
            paintedTrails = traced.trails.filter(
              (trail) => trail.samples !== undefined,
            );
        }
      } else {
        const next: IAutoMovieCapturePlanRequest = wanted;
        const changed: boolean =
          next !== now.applied &&
          writeInspectorInspection(next) !==
            writeInspectorInspection(now.applied);
        if (now.lifted || changed) {
          lift(now);
          if (installInspection(now, next, snapshot.seconds))
            now.applied = next;
          // A paused picture reports its legend with its labels.
          if (changed && snapshot.playing)
            report.legend([...now.inspection.legend]);
        } else {
          now.applied = next;
          now.inspection.update(now.readMarks?.(snapshot.seconds));
        }
        if (next.inspection.trail.length !== 0) {
          now.ahead = next;
          now.dirty = true;
        }
      }
      const diagnostics: IAutoMovieInspectionDiagnostics | undefined =
        AutoMovieRenderDraw.reportMarkFindings(
          authoredDiagnostics,
          props.name,
          { filmTime: snapshot.seconds },
          markFindings,
        );

      const viewed: AutoMovieRenderInspectionCamera.IResolveViewResult =
        viewCamera(now, snapshot.seconds);
      const { camera }: typeof viewed = viewed;
      const picks: IAutoMovieInspectionPick[] | null = pickPoints(
        now,
        snapshot,
        camera,
        trailMarks,
      );
      const pass: IAutoMovieRenderPass = findInspectorPass(
        instance,
        now.applied.inspection.shade,
      )!;
      function shown(): void {
        drawPicture(now, camera, snapshot.seconds, now.applied, sampled);
      }
      // A composited transition takes its witness cubes over the composite, at full strength.
      const composited: boolean = finishInspectorTransition(
        now.transition,
        pass,
        shown,
      );
      const diagnosticLegend: ReturnType<typeof witnessCubes.render> =
        witnessCubes.render({
          scene: composited ? now.transition.displays.overlay : instance.scene,
          diagnostics:
            witnesses && AutoMovieRenderPass.traits(pass).overlay
              ? diagnostics
              : undefined,
          render: (): void => {
            if (composited) overInspectorTransition(now.transition, camera);
            else shown();
          },
          width: now.size!.width,
          height: now.size!.height,
          stroke: now.applied.inspection.stroke,
        });
      present(now);
      tellPrecision(
        now,
        now.refined || !averages(now, now.applied) ? "delivery" : "preview",
      );
      now.viewed = viewed.record;
      tellAlone(now.transition.alone);
      for (const value of values) report.value?.(value);
      if (diagnostics !== undefined) {
        observeInspectorDiagnostics(diagnosticLog, diagnostics, snapshot);
        report.diagnostics?.(diagnostics);
      }
      reportInspectorLabels({
        ...{ now, report, camera, diagnosticLegend },
        playing: snapshot.playing,
      });
      if (picks !== null) {
        reportedPicks = picks.length !== 0;
        report.picks?.(picks, snapshot.seconds);
      }
      if (paintedTrails !== undefined && paintedTrails.length !== 0) {
        reportedTrails = true;
        report.motionTrails?.(paintedTrails, snapshot.seconds);
      } else clearTrails(snapshot.seconds);
      if (now.error !== null) {
        now.error = null;
        report.error(null);
      }
    } catch (error) {
      fail(now, snapshot, error);
    }
  }

  /**
   * A request's view at a placed second, the applied one's by default, with
   * its record.
   */
  function viewCamera(
    now: IInspectorLive,
    seconds: number,
    request: IAutoMovieCapturePlanRequest = now.applied,
    resolveView: typeof AutoMovieRenderInspectionCamera.resolveView =
      now.resolveView,
  ): AutoMovieRenderInspectionCamera.IResolveViewResult {
    return resolveInspectorCamera({
      resolveView,
      instance: now.instance,
      text: request.views[0]!,
      inspection: now.inspection,
      seconds,
    });
  }

  /**
   * Draw the placed scene, with the request's pass applied to it, through the
   * stages delivery draws with.
   */
  function drawPicture(
    now: IInspectorLive,
    camera: THREE.Camera,
    seconds: number,
    request: IAutoMovieCapturePlanRequest,
    sampled: IAutoMovieFilmOptics | undefined,
  ): void {
    const { shade, settings } = request.inspection;
    const { side, width, height } = now.raster!;
    drawInspectorPass(now.stages, {
      renderer: now.renderer,
      compositor: now.compositor,
      instance: now.instance,
      pass: findInspectorPass(now.instance, shade)!,
      settings: settings[shade],
      ...{ camera, seconds, width, height },
      ...(side === 1 ? {} : { supersample: side }),
      ...(sampled === undefined ? {} : { sampled }),
    });
  }

  /**
   * Copy the finished picture from the canvas drawn on to the page, with one
   * pixel for the block of pixels each was drawn with.
   */
  function present(now: IInspectorLive): void {
    const { page, compositor } = now;
    if (page === null) return;
    const { device } = now.drawing!;
    if (now.raster!.side > 1 && compositor !== null)
      now.stages.display.reduce({
        renderer: compositor,
        factor: now.raster!.side,
        ...device,
      });
    if (now.opened !== device) {
      page.open(device);
      now.opened = device;
    }
    page.place({ x: 0, y: 0, ...device });
  }

  /** Paint a transition's held layer, placed without any inspection, in the request's pass. */
  function paintLayer(
    now: IInspectorLive,
    camera: THREE.Camera,
    seconds: number,
    request: IAutoMovieCapturePlanRequest,
    sampled: IAutoMovieFilmOptics | undefined,
  ): void {
    const { shade, settings } = request.inspection;
    const applied: AutoMovieRenderInspection.IApplyShadeResult =
      AutoMovieRenderInspection.applyShade({
        scene: now.instance.scene,
        shade,
        settings: settings[shade],
        passes: now.instance.passes,
      });
    try {
      drawPicture(now, camera, seconds, request, sampled);
    } finally {
      applied.restore();
    }
  }

  /**
   * Answer the applied request's picked points on the placed scene through the
   * painted camera, or null when nothing is to be reported.
   *
   * Picks are read while paused only, as labels are, since each one snapshots
   * the meshes its ray meets. They describe the delivered surfaces, so an
   * inspection that changed how the placed scene looks is lifted around the
   * query and installed again with the same marks. While playing,
   * or once the request picks nothing, a prior report is cleared once with an
   * empty list.
   */
  function pickPoints(
    now: IInspectorLive,
    snapshot: AutoMovieViewerInspectorPlayhead.ISnapshot,
    camera: THREE.Camera,
    trailMarks:
      | ReturnType<typeof AutoMovieRenderInspection.markTrails>
      | undefined,
  ): IAutoMovieInspectionPick[] | null {
    const points: IAutoMovieCapturePlanRequest["inspection"]["pick"] =
      now.applied.inspection.pick;
    if (report.picks === undefined) return null;
    if (snapshot.playing || points.length === 0)
      return reportedPicks ? [] : null;
    if (
      (now.inspection.effects & AutoMovieRenderInspectionEffect.APPEARANCE) !==
      0
    )
      lift(now);
    try {
      return points.map(
        (point: IAutoMovieInspectionPickPoint): IAutoMovieInspectionPick =>
          AutoMovieRenderInspection.pick({
            scene: now.instance.scene,
            camera,
            point,
            ...(now.instance.pickDescribers === undefined
              ? {}
              : { describers: now.instance.pickDescribers }),
          }),
      );
    } finally {
      if (now.lifted)
        installInspection(now, now.applied, snapshot.seconds, trailMarks);
    }
  }

  /** Put the scene back as placed until an inspection is installed again. */
  function lift(now: IInspectorLive): void {
    now.inspection.restore();
    now.lifted = true;
  }

  /** Tell whether the picture waits for its trails, once per change. */
  function tellSampling(active: boolean): void {
    if (active === reportedSampling) return;
    reportedSampling = active;
    report.sampling?.(active);
  }

  /** Tell with how many samples the picture is drawn, once per change. */
  function tellPrecision(
    now: IInspectorLive,
    status: IAutoMovieViewerInspectorScene.IPrecision["status"],
    moments: IAutoMovieViewerInspectorScene.IPrecision["moments"] = null,
  ): void {
    const { side, asked } = now.raster!;
    const text: string = `${status} ${side}/${asked} ${moments?.drawn}/${moments?.of}`;
    if (text === reportedPrecision) return;
    reportedPrecision = text;
    report.precision?.({ status, side: { drawn: side, asked }, moments });
  }

  /** Go on without a request's trails, and tell why they are missing. */
  function refuseTrails(
    now: IInspectorLive,
    request: IAutoMovieCapturePlanRequest,
    seconds: number,
    error: unknown,
  ): void {
    wanted = dropInspectorTrails({
      request,
      marks: now.instance.marks?.(seconds),
      markKinds: now.instance.markKinds,
    });
    now.dirty = true;
    report.refused(wanted, messageOfInspectorError(error));
  }

  /** Tell which shot a picture inside a transition shows alone, once per change. */
  function tellAlone(shot: string | null): void {
    if (shot === reportedAlone) return;
    reportedAlone = shot;
    report.alone?.(shot);
  }

  /** Tell which drawing steps the picture lacks, once per change. */
  function tellUnprepared(steps: readonly string[]): void {
    if (steps.join("\n") === reportedUnprepared.join("\n")) return;
    reportedUnprepared = steps;
    report.unprepared?.(steps);
  }

  /** Clear the previous painted trace once when the selection loses it. */
  function clearTrails(seconds: number): void {
    if (!reportedTrails) return;
    reportedTrails = false;
    report.motionTrails?.([], seconds);
  }

  /**
   * Report a drawing error once until a frame draws again, and stop playback on
   * it.
   */
  function fail(
    now: IInspectorLive,
    snapshot: AutoMovieViewerInspectorPlayhead.ISnapshot,
    error: unknown,
  ): void {
    clearTrails(snapshot.seconds);
    if (snapshot.playing) playhead.pause();
    const message: string = messageOfInspectorError(error);
    if (message !== now.error) {
      now.error = message;
      report.error(message);
    }
  }

  /**
   * Install a request on the live subject; on refusal keep the applied one in
   * force and report the refusal.
   */
  function installInspection(
    now: IInspectorLive,
    request: IAutoMovieCapturePlanRequest,
    seconds: number,
    trailMarks?: ReturnType<typeof AutoMovieRenderInspection.markTrails>,
  ): boolean {
    const accepted: boolean = installInspectorRequest({
      ...{ now, request, seconds },
      reportMarkFindings: recordMarkFindings,
      ...(trailMarks === undefined ? {} : { trailMarks }),
      refused: (error: unknown): void => {
        now.dirty = true;
        // Without its samples a request with a trail is not judged yet, and one refused only with them keeps the rest.
        if (request.inspection.trail.length !== 0) {
          if (trailMarks === undefined) return;
          if (request === now.applied) {
            refuseTrails(now, request, seconds, error);
            return;
          }
        }
        wanted = now.applied;
        // The playhead goes back with the request to the second it samples.
        const asked: ReturnType<typeof firstSecond> = firstSecond(
          request,
          now.instance,
        );
        const kept: ReturnType<typeof firstSecond> = firstSecond(
          now.applied,
          now.instance,
        );
        if (asked.success && kept.success && asked.value !== kept.value)
          playhead.seek(kept.value);
        report.refused(now.applied, messageOfInspectorError(error));
      },
    });
    now.lifted = false;
    return accepted;
  }

  function firstSecond(
    request: IAutoMovieCapturePlanRequest,
    instance: IAutoMovieRenderDrawScene,
  ): IAutoMovieResult<number, IAutoMovieCaptureAdmissionError, null> {
    if (request.cue === undefined)
      return { success: true, value: firstInspectorSecond(request) };
    const cue: ReturnType<typeof AutoMovieRenderCapture.resolveCue> = AutoMovieRenderCapture.resolveCue(
      {
        name: props.name,
        durationSeconds: instance.durationSeconds,
        ...(instance.playedCues === undefined
          ? {}
          : { playedCues: instance.playedCues }),
      },
      request.cue,
    );
    return cue.success ? { ...cue, value: cue.value.globalTime } : cue;
  }
  return {
    apply: (request: IAutoMovieCapturePlanRequest): void => {
      if (disposed || request === wanted) return;
      const previous: IAutoMovieCapturePlanRequest = wanted;
      wanted = request;
      const now: IInspectorLive | undefined = live;
      if (now === undefined) return;

      const next: ReturnType<typeof firstSecond> = firstSecond(request, now.instance);
      if (!next.success) {
        wanted = now.applied;
        const findings: readonly IAutoMovieCaptureAdmissionError[] = next.errors;
        report.refused(now.applied, findings.map(({ reason }) => reason).join("\n"), findings);
        return;
      }
      const prior: ReturnType<typeof firstSecond> = firstSecond(previous, now.instance);

      if (request.inspection.trail.length === 0)
        clearTrails(playhead.getSnapshot().seconds);

      if (request.sampling !== previous.sampling)
        followInspectorSampling(playhead, request);

      // The next frame places the subject and installs the request then.
      if (!prior.success || next.value !== prior.value)
        playhead.seek(next.value);
      now.dirty = true;
    },
    overlay: (show: boolean): void => {
      if (disposed || show === witnesses) return;
      witnesses = show;
      if (live !== undefined) live.dirty = true;
    },
    refine: (on: boolean): void => {
      if (disposed || on === refining) return;
      refining = on;
      if (live !== undefined) live.dirty = true;
    },
    sound: (on: boolean): void => {
      if (disposed) return;
      audible = on;
      sound?.turn(on);
    },
    holdView: (): IAutoMovieViewerInspectorScene.IViewResult =>
      holdInspectorView(live),
    frameView: (): IAutoMovieViewerInspectorScene.IViewResult =>
      frameInspectorView(live),
    dispose: (): void => {
      if (disposed) return;
      disposed = true;
      const now: IInspectorLive | undefined = live;
      live = undefined;
      if (now === undefined) return;
      resume();
      releaseInspectorSteps([
        (): void => clearTrails(playhead.getSnapshot().seconds),
        (): void => {
          if (now.frame !== undefined) host.cancelFrame(now.frame);
          now.frame = undefined;
        },
        (): void => sound?.dispose(),
        (): void => now.inspection.restore(),
        (): void => disposeInspectorTransition(now.transition),
        (): void => disposeInspectorStages(now.stages),
        (): void => now.renderer.dispose(),
        (): void => now.instance.dispose(),
        (): void => disposeInspectorDiagnosticLog(diagnosticLog),
        (): void => witnessCubes.dispose(),
      ]);
    },
  };
}
