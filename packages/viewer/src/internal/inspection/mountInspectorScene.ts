import type {
  IAutoMovieCaptureAdmissionError,
  IAutoMovieCapturePlanRequest,
  IAutoMovieConstraintError,
  IAutoMovieInspectionCamera,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionLegendEntry,
  IAutoMovieInspectionPass,
  IAutoMovieInspectionPick,
  IAutoMovieInspectionPickHit,
  IAutoMovieInspectionPickPoint,
  IAutoMovieInspectionTrail,
  IAutoMovieInspectionView,
  IAutoMovieResult,
} from "@automovie/interface";
import {
  AutoMovieRenderBudgetPreflight,
  AutoMovieRenderCapture,
  AutoMovieRenderDraw,
  AutoMovieRenderFilmDisplay,
  AutoMovieRenderInspection,
  AutoMovieRenderInspectionCamera,
  AutoMovieRenderInspectionEffect,
  AutoMovieRenderInspectionOverlay,
  AutoMovieRenderInspectionRequest,
  AutoMovieRenderPass,
  AutoMovieRenderVideo,
  type IAutoMovieRenderCost,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderInspectionHandle,
  type IAutoMovieRenderPass,
} from "@automovie/render";
import * as THREE from "three";

import type { AutoMovieViewerInspector } from "../../inspector/AutoMovieViewerInspector";
import type { AutoMovieViewerInspectorPlayhead } from "../../inspector/AutoMovieViewerInspectorPlayhead";
import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IAutoMovieViewerInspectorSceneHost } from "../../inspector/IAutoMovieViewerInspectorSceneHost";
import type { IInspectorCell } from "./IInspectorCell";
import type { IInspectorDiagnosticLog } from "./IInspectorDiagnosticLog";
import type { IInspectorLive } from "./IInspectorLive";
import type { IInspectorPicture } from "./IInspectorPicture";
import type { IInspectorSound } from "./IInspectorSound";
import type { IInspectorStages } from "./IInspectorStages";
import { assertInspectorRaster } from "./assertInspectorRaster";
import { assertInspectorSupersample } from "./assertInspectorSupersample";
import { assertInspectorReports } from "./assertInspectorReports";
import { chooseInspectorPass } from "./chooseInspectorPass";
import { createInspectorDiagnosticLog } from "./createInspectorDiagnosticLog";
import { createInspectorSound } from "./createInspectorSound";
import { createInspectorStages } from "./createInspectorStages";
import { differsBeyondInspectorTrails } from "./differsBeyondInspectorTrails";
import { disposeInspectorDiagnosticLog } from "./disposeInspectorDiagnosticLog";
import { disposeInspectorStages } from "./disposeInspectorStages";
import { drawInspectorFiller } from "./drawInspectorFiller";
import { dropInspectorTrails } from "./dropInspectorTrails";
import { equalsInspectorSize } from "./equalsInspectorSize";
import { findInspectorPass } from "./findInspectorPass";
import { firstInspectorSecond } from "./firstInspectorSecond";
import { followInspectorSampling } from "./followInspectorSampling";
import { followInspectorSize } from "./followInspectorSize";
import { frameInspectorView } from "./frameInspectorView";
import { holdInspectorView } from "./holdInspectorView";
import { inspectInspectorRequest } from "./inspectInspectorRequest";
import { installInspectorRequest } from "./installInspectorRequest";
import { isInspectorPictureByShot } from "./isInspectorPictureByShot";
import { joinInspectorLegends } from "./joinInspectorLegends";
import { messageOfInspectorError } from "./messageOfInspectorError";
import { mixInspectorSound } from "./mixInspectorSound";
import { nameInspectorPictures } from "./nameInspectorPictures";
import { observeInspectorDiagnostics } from "./observeInspectorDiagnostics";
import { placeInspectorLabels } from "./placeInspectorLabels";
import { placeInspectorPictures } from "./placeInspectorPictures";
import { prepareInspectorPasses } from "./prepareInspectorPasses";
import { readInspectorAddress } from "./readInspectorAddress";
import { readInspectorFacts } from "./readInspectorFacts";
import { refuseInspectorPass } from "./refuseInspectorPass";
import { releaseInspectorSteps } from "./releaseInspectorSteps";
import { reportInspectorLabels } from "./reportInspectorLabels";
import { resolveInspectorCamera } from "./resolveInspectorCamera";
import { showInspectorPass } from "./showInspectorPass";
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
 * refuses it is refused then. Every picture draws through
 * `AutoMovieRenderDrawFilm`, as the draw page does, by what its pass states: with
 * the subject's optics and indirect shading for the film's own picture.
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
 * that aspect. The mount draws through copies of the subject's camera, which
 * keeps its own aspect. The mount adds no listener and holds at most one pending frame,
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
 * and no report. The checks of a picture share its frame. What they do not reach
 * in their time is reported as not checked, and a paused picture is drawn again
 * until nothing is left over for want of time.
 *
 * `placeInspectorPictures` places the subject with the shown shot last, so
 * diagnostics, marks, camera and inspection pictures follow it as in the draw
 * page. A transition whose picture mixes shots paints and holds its other layers
 * first, each under the pass, and composites them by their `playbackLayersAt`
 * weights under the full-strength witness cubes, so a dissolve and a fade match
 * delivery. The report's `alone` names the shot of any other picture there.
 *
 * On a host that copies pictures to its page, every view of the request is drawn
 * in every pass, a row for each view, as `layOutInspectorPictures` places them.
 * The pictures of one second share one placement, whose observers and drawing
 * steps run once, and reach the page in one task, so they always show the same
 * second. For each other pass the inspection changes its shade and keeps its
 * selection and marks. A picture whose view or pass the subject refuses is told
 * in `pictures` with its reason while the others are drawn; when none can be
 * drawn, or the only one, the drawing fails. Paused pictures are then drawn as
 * delivered one after another.
 *
 * While paused, the inspection places the labels the request
 * asks for on the picture's pixels and reports them in CSS pixels, with the
 * stamp's font pixel at least one CSS pixel of the canvas, as a capture keeps
 * it at least one sheet pixel; a named view with a focus frames what the focus
 * selects. While paused, `AutoMovieRenderInspection.pick` answers the points
 * the request picks on the placed scene through each view's painted camera, with
 * a scene-changing inspection lifted around the query, and `picks` reports them.
 *
 * @param props The subject and its name, the first request, the borrowed
 *   playhead, the canvas host and the report.
 * @returns The mount's request, overlay and release controls.
 */
export function mountInspectorScene(
  props: AutoMovieViewerInspector.ISceneProps,
): IAutoMovieViewerInspectorScene {
  const { host, playhead, report } = props;
  const page: typeof report & {
    batchIncidents?: (work: () => void) => void;
  } = report;
  const batchIncidents = page.batchIncidents ?? ((work: () => void): void => work());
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
  let pendingDrawing: AutoMovieRenderDraw.IDrawing | undefined;
  // Whether the time of the last picture ran out before all its checks were done.
  let unfinished: boolean = false;
  let reportedChecks: boolean = false;
  // What the last picture was drawn with, while only its checks go on.
  let standing: IStandingPicture | undefined;
  const markFindings: IAutoMovieRenderDrawScene.MarkFinding[] = [];
  const recordMarkFindings: IAutoMovieRenderDrawScene.MarkReporter = (
    findings, projected,
  ): void => {
    markFindings.push(...findings);
    if (projected) markFindings.push(projected);
  };
  let reportedTrails = false;
  let reportedPicks: boolean = false;
  let reportedUnprepared: readonly string[] = [];
  let reportedAlone: string | null = null;
  let reportedSampling: boolean = false;
  let reportedPrecision: string | undefined;
  let reportedPictures: IAutoMovieViewerInspectorScene.IPictures | undefined;
  const arrivalFailures: unknown[] = [];

  /**
   * Release held arrival resources and report the failure once, preserving
   * both the triggering cause and any reporter or release failures for teardown.
   */
  function failArrival(
    steps: readonly (() => void)[],
    reportFailure: () => void,
    cause: unknown,
  ): void {
    const failures: unknown[] = [];
    for (const step of steps) {
      try {
        step();
      } catch (releaseError) {
        failures.push(releaseError);
      }
    }
    if (!disposed) {
      try {
        reportFailure();
      } catch (reportError) {
        failures.push(cause, reportError);
      }
    }
    if (failures.length > 0) arrivalFailures.push(...failures);
  }

  // The instance arrives later; one that arrives after dispose is released at once.
  void (async (): Promise<void> => {
    let instance: IAutoMovieRenderDrawScene;
    try {
      instance = await props.subject.create();
    } catch (error) {
      if (!disposed) {
        try {
          report.error(messageOfInspectorError(error));
        } catch (reportError) {
          arrivalFailures.push(error, reportError);
        }
      }
      return;
    }
    if (disposed) {
      instance.dispose();
      return;
    }
    await arrive(instance);
  })();

  /**
   * Take an arrived instance into use once it is ready at its first second,
   * releasing it if anything fails.
   */
  async function arrive(instance: IAutoMovieRenderDrawScene): Promise<void> {
    let seconds: number = 0;
    let failedFirst: ReturnType<typeof firstSecond> | undefined;
    try {
      assertInspectorRaster(props.name, instance);
      assertInspectorReports(props.name, instance.reports);
      assertInspectorSupersample(supersample);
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
          failedFirst = first;
          break;
        }
        followInspectorSampling(playhead, request);
        if (first.value === sought) continue;
        sought = first.value;
        playhead.seek(sought);
        seconds = playhead.getSnapshot().seconds;
        await instance.seek(seconds);
      } while (!disposed && wanted !== request);
    } catch (error) {
      failArrival(
        [(): void => instance.dispose()],
        (): void => report.error(messageOfInspectorError(error)),
        error,
      );
      return;
    }

    if (failedFirst !== undefined && !failedFirst.success) {
      const errors: readonly IAutoMovieCaptureAdmissionError[] =
        failedFirst.errors;
      const message: string = errors.map(({ reason }) => reason).join("\n");
      failArrival(
        [(): void => instance.dispose()],
        (): void => report.error(message, errors),
        new Error(message),
      );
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
        allocations,
        page,
      }: IAutoMovieViewerInspectorSceneHost.ICreated = host.createRenderer(
        instance.costLimits !== undefined,
      );
      held.push((): void => renderer.dispose());
      const stages: IInspectorStages =
        createInspectorStages(compositor);
      held.push((): void => disposeInspectorStages(stages));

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
      const firstPass: string = chooseInspectorPass(instance, applied);
      const preparedPasses = prepareInspectorPasses(instance.passes);
      live = {
        instance,
        renderer,
        compositor,
        ...(allocations && { allocations }),
        page: page ?? null,
        sheet: undefined,
        opened: undefined,
        cells: [],
        asked: undefined,
        passes: preparedPasses.byId,
        defaultPass: preparedPasses.defaultPass,
        appliedInspection: writeInspectorInspection(applied),
        missing: 0,
        stages,
        cameras: [],
        inspection,
        inspected: firstPass,
        applied,
        supplied: marks,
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
        sampleTrails: AutoMovieRenderDraw.prepareTrails(props.name, instance),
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
        const openedSound: IInspectorSound = createInspectorSound({
          playhead,
          open,
          mix: (): ReturnType<typeof mixInspectorSound> =>
            mixInspectorSound({ instance, read: props.readSound }),
          report: (state): void => report.sound?.(state),
        });
        sound = openedSound;
        held.push((): void => openedSound.dispose());
        openedSound.turn(audible);
      }
      report.ready(facts);
      if (refusal !== null) report.refused(applied, refusal);
      report.legend([...inspection.legend]);
      if (disposed || live === undefined) return;
      live.frame = host.requestFrame(frame);
    } catch (error) {
      const stillHeld: boolean = !disposed;
      live = undefined;
      sound = undefined;
      failArrival(
        stillHeld ? held.reverse() : [],
        (): void => report.error(messageOfInspectorError(error)),
        error,
      );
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
    // The pictures being placed keep their size; another one ends a fine picture.
    if (now.seeking) {
      if (!equalsInspectorSize(now.size, host.size())) now.dirty = true;
    } else if (follow(now, snapshot)) {
      const coarse: IInspectorCell | undefined =
        refining && !snapshot.playing && now.error === null
          ? now.cells.find((cell: IInspectorCell): boolean =>
              refinable(now, cell),
            )
          : undefined;
      // The checks of a standing picture go on where their time ran out.
      if (
        now.dirty ||
        snapshot !== now.drawn ||
        (unfinished && !snapshot.playing)
      )
        draw(now, snapshot, null);
      else if (coarse !== undefined) draw(now, snapshot, coarse);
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

  /** Whether delivery draws a standing picture with more samples than it has. */
  function refinable(now: IInspectorLive, cell: IInspectorCell): boolean {
    return (
      !cell.refined &&
      cell.error === null &&
      now.page !== null &&
      now.compositor !== null &&
      !cell.picture.filler &&
      averages(now, cell) &&
      (supersample > 1 || now.instance.optics !== undefined)
    );
  }

  /** Whether the pass of a picture averages the samples of a pixel. */
  function averages(
    now: IInspectorLive,
    cell: Pick<IInspectorCell, "pass">,
  ): boolean {
    const pass: IAutoMovieRenderPass | undefined = findInspectorPass(
      now.instance,
      cell.pass,
      now.passes,
    );
    return pass !== undefined && AutoMovieRenderPass.traits(pass).samples;
  }

  /**
   * Draw a picture beside others, keeping why it could not be; the only picture
   * fails with the drawing.
   */
  function attempt(
    now: IInspectorLive,
    cell: IInspectorCell,
    run: () => void,
  ): void {
    if (now.cells.length === 1) run();
    else if (cell.error === null)
      try {
        run();
      } catch (error: unknown) {
        cell.error = messageOfInspectorError(error);
      }
  }

  /** Follow the host's size, and tell whether there is something to draw on. */
  function follow(
    now: IInspectorLive,
    snapshot: AutoMovieViewerInspectorPlayhead.ISnapshot,
  ): boolean {
    const before: IInspectorLive["drawing"] = now.drawing;
    try {
      const drawable: boolean = followInspectorSize(now, host.size(), wanted);
      if (now.drawing !== undefined && now.drawing !== before) {
        report.drawing?.(now.drawing);
        tellPictures(now);
      }
      return drawable;
    } catch (error) {
      fail(now, snapshot, error);
      return false;
    }
  }

  /**
   * Place one second and draw its pictures once the subject is ready there;
   * frames skip drawing while a placement is pending. With `coarse`, a standing
   * picture, only that one is drawn again, with the delivery's samples.
   */
  function draw(
    now: IInspectorLive,
    snapshot: AutoMovieViewerInspectorPlayhead.ISnapshot,
    coarse: IInspectorCell | null,
  ): void {
    const fine: boolean = coarse !== null;
    const cells: readonly IInspectorCell[] =
      coarse === null ? now.cells : [coarse];
    const request: IAutoMovieCapturePlanRequest = wanted;
    // The trails of a standing picture were sampled for it, and neither its checks nor its size change them.
    const kept: IInspectorLive["traced"] =
      fine || (snapshot === now.drawn && now.traced?.request === request)
        ? now.traced
        : undefined;
    const checked: IStandingPicture | undefined =
      unfinished && !now.dirty && snapshot === now.drawn && !fine
        ? standing
        : undefined;
    standing = undefined;
    now.traced = kept;
    now.dirty = false;
    unfinished = false;
    now.drawn = snapshot;
    now.seeking = true;
    // No picture of a standing one was refused, and none is drawn as delivered before its checks end.
    for (const cell of cells) {
      cell.refined = fine;
      cell.error = null;
    }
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
    const drawing: AutoMovieRenderDraw.IDrawing =
      AutoMovieRenderDraw.beginDrawing(now.instance.scene);
    pendingDrawing = drawing;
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
        paint({
          ...{ now, snapshot, cells, fine, drawing, checked },
          traced: sampling ? { request, trails } : kept,
        });
      })
      .catch((error: unknown): void => {
        now.seeking = false;
        tellSampling(false);
        if (live === now && (!(sampling || fine) || current()))
          fail(now, snapshot, error);
      })
      .finally((): void => {
        drawing.dispose();
        if (pendingDrawing === drawing) pendingDrawing = undefined;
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

    /** Sample the trails, or refuse them alone and give null. */
    async function sampleTrails(): Promise<IAutoMovieInspectionTrail[] | null> {
      try {
        return await now.sampleTrails(
          request.inspection,
          snapshot.seconds,
          current,
        );
      } catch (error) {
        if (current()) refuseTrails(now, request, error);
        return null;
      }
    }

    async function placePicture(): Promise<IAutoMovieInspectionTrail[] | null> {
      sizeInspectorRaster(now, fine ? supersample : 1);
      // The subject is sampled, and another request's layers are painted, without the inspection in force.
      if (
        sampling ||
        fine ||
        kept !== undefined ||
        (request !== now.applied &&
          writeInspectorInspection(request) !==
            (now.appliedInspection ?? writeInspectorInspection(now.applied))) ||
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
      const { width, height, side } = now.raster!;
      await placeInspectorPictures(
        cells.map((cell: IInspectorCell) => {
          const pass: IAutoMovieRenderPass = drawnPass(now, cell);
          return {
            ...{ picture: cell.picture, pass },
            request: showInspectorPass(request.inspection, cell.pass),
            values: readValues(pass, request.inspection.settings[cell.pass]),
            surface: (camera: THREE.Camera): void =>
              // A layer drawn while the subject is placed is one of the request, and the shown one takes the inspection in force.
              drawSurface(now, pass, camera, now.seeking ? request : now.applied),
            camera: (at: number): THREE.Camera =>
              viewCamera(now, at, cell, "held").camera,
            failed: (error: unknown): void =>
              attempt(now, cell, (): void => {
                throw error;
              }),
          };
        }),
        {
          name: props.name,
          instance: now.instance,
          compositor: now.compositor,
          seconds: snapshot.seconds,
          ...{ width, height, side },
          delivered: fine,
          lift: (): void => {
            if (now.inspection.effects !== 0) lift(now);
          },
          // Moments are averaged in the film's own picture only, one a frame.
          ...(coarse !== null &&
          now.instance.optics !== undefined &&
          AutoMovieRenderDraw.blendsTransition(
            showInspectorPass(request.inspection, coarse.pass),
            now.instance.passes,
          )
            ? { placing: turn }
            : {}),
          placed: (): void => {
            if (live !== now || ((sampling || fine) && !current()))
              throw new Error("A newer picture replaced the one being placed.");
          },
          taken: (drawn: number, of: number): void =>
            tellPrecision(now, "drawing", { drawn, of }),
        },
      );
      return trails;
    }
  }

  /**
   * Draw the second the subject is now at in the given pictures and show them. A
   * fine picture tells nothing again that the standing one has told.
   */
  function paint(placed: IPaintProps): void {
    const { now, snapshot, cells, fine, traced, drawing, checked }: IPaintProps =
      placed;
    const { instance } = now;
    // A request for other pictures came while the subject was placed.
    if (nameInspectorPictures(wanted) !== now.asked) {
      now.dirty = true;
      return;
    }
    markFindings.length = 0;
    try {
      const { filler, shown: layer }: IInspectorCell["picture"] =
        now.cells[0]!.picture;
      if (filler) {
        for (const cell of cells) {
          if (cell.picture.draw !== null) cell.picture.draw(instance.camera);
          else
            drawInspectorFiller(
              now.renderer,
              AutoMovieRenderPass.traits(drawnPass(now, cell)).filler
                ? filler
                : { r: 0, g: 0, b: 0, a: 1, hex: null },
            );
          present(now, cell);
          cell.written = null;
        }
        tellPictures(now);
        tellPrecision(now, "delivery");
        tellAlone(null);
        if (reportedPicks) report.picks?.([], snapshot.seconds, [], []);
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
        // Reset active diagnostic episodes and replace stale packets on a gap.
        if (reportedChecks) {
          const gapFps: number =
            instance.production !== undefined
              ? instance.production.rate.numerator /
                instance.production.rate.denominator
              : instance.fps;
          tellChecks(
            {
              scope: "gap",
              time: {
                filmTime: snapshot.seconds,
                outputFrame: Math.round(snapshot.seconds * gapFps),
              },
              findings: [],
              coverage: [],
            },
            snapshot,
          );
        }
        if (now.error !== null) {
          now.error = null;
          report.error(null);
        }
        report.frame?.(snapshot.seconds);
        return;
      }
      const authoredDiagnostics: IAutoMovieInspectionDiagnostics | undefined =
        AutoMovieRenderDraw.observeAutoMoviePlacedInspection(
          instance,
          snapshot.seconds,
          "viewer",
          undefined,
          isInspectorPictureByShot({ shown: layer }),
          wanted.inspection.collisions,
        );
      const trailMarks:
        | ReturnType<typeof AutoMovieRenderInspection.markTrails>
        | undefined =
        traced === undefined
          ? undefined
          : AutoMovieRenderInspection.markTrails(
              traced.trails,
              snapshot.seconds,
            );
      // Checks that found nothing new leave the picture on the canvas as it is.
      // Only a picture whose checks go on is compared.
      if (
        checked !== undefined &&
        JSON.stringify(checked.findings) ===
          JSON.stringify(authoredDiagnostics?.findings ?? [])
      ) {
        if (now.lifted)
          installInspection(now, now.applied, snapshot.seconds, trailMarks, true);
        standing = checked;
        tellChecks(checked.complete(authoredDiagnostics), snapshot);
        return;
      }
      // The subject's own values are read with the scene as placed and told with its picture.
      const values: IAutoMovieViewerInspectorScene.IValue[] =
        report.value === undefined || fine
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
      let renamed: boolean = false;
      if (traced !== undefined) {
        if (
          installInspection(now, traced.request, snapshot.seconds, trailMarks)
        ) {
          now.applied = traced.request;
          now.appliedInspection = writeInspectorInspection(traced.request);
          now.traced = traced;
          if (report.motionTrails !== undefined)
            paintedTrails = traced.trails.filter(
              (trail) => trail.samples !== undefined,
            );
        } else if (nameInspectorPictures(now.applied) !== now.asked) return;
      } else {
        const next: IAutoMovieCapturePlanRequest = wanted;
        const nextWritten: string | undefined =
          next === now.applied ? undefined : writeInspectorInspection(next);
        const appliedWritten: string =
          now.appliedInspection ?? writeInspectorInspection(now.applied);
        const changed: boolean =
          nextWritten !== undefined && nextWritten !== appliedWritten;
        if (now.lifted || changed) {
          lift(now);
          if (installInspection(now, next, snapshot.seconds)) {
            now.applied = next;
            now.appliedInspection = nextWritten ?? appliedWritten;
          }
          // The refused request had other pictures, which the next frame lays out again.
          else if (nameInspectorPictures(now.applied) !== now.asked) return;
          // A paused picture reports its legend with its labels.
          renamed = changed && snapshot.playing;
        } else {
          now.applied = next;
          now.appliedInspection = nextWritten ?? appliedWritten;
          now.supplied = now.readMarks?.(snapshot.seconds);
          now.inspection.update(now.supplied);
        }
        if (next.inspection.trail.length !== 0) {
          now.ahead = next;
          now.dirty = true;
        }
      }
      // The pictures of one view share its camera.
      const viewed: Map<string, IViewed> = new Map();
      const viewFindings: IAutoMovieConstraintError[] = [];
      for (const cell of cells)
        if (!viewed.has(cell.view))
          attempt(now, cell, (): void => {
            viewed.set(
              cell.view,
              viewCamera(now, snapshot.seconds, cell, "shown", (
                finding,
              ): void => {
                viewFindings.push(finding);
              }),
            );
          });
      const drawnFindings: readonly IAutoMovieRenderDrawScene.MarkFinding[] = [
        ...viewFindings,
        ...markFindings,
      ];
      const at: IAutoMovieInspectionDiagnostics.ITime = {
        filmTime: snapshot.seconds,
      };
      const diagnostics: IAutoMovieInspectionDiagnostics | undefined =
        AutoMovieRenderDraw.reportMarkFindings(
          authoredDiagnostics,
          props.name,
          at,
          drawnFindings,
        );
      const cameras: readonly THREE.Camera[] = [...viewed.values()].map(
        ({ camera }: IViewed): THREE.Camera => camera,
      );
      const picks: IAutoMovieInspectionPick[] | null = fine
        ? null
        : pickPoints(now, snapshot, cameras, trailMarks);
      const legends: (readonly IAutoMovieInspectionLegendEntry[])[] = [];
      const costs: (readonly IAutoMovieRenderCost[])[] = [];
      const distinctPasses: string[] = [
        ...new Set(cells.map((cell) => cell.pass)),
      ];
      if (now.inspected !== undefined) {
        const currentIndex: number = distinctPasses.indexOf(now.inspected);
        if (currentIndex > 0) {
          distinctPasses.splice(currentIndex, 1);
          distinctPasses.unshift(now.inspected);
        }
      }
      for (const pass of distinctPasses)
        for (const cell of cells)
          if (cell.pass === pass)
            attempt(now, cell, (): void => {
              // Only stated limits have a picture measured.
              if (
                fine || instance.costLimits === undefined || now.compositor === null
              )
                paintCell(cell);
              else
                costs.push(
                  AutoMovieRenderBudgetPreflight.measurePicture({
                    renderer: now.compositor,
                    ...(now.allocations && { allocations: now.allocations }),
                    scene: instance.scene,
                    draw: (): void => paintCell(cell),
                  }).costs,
                );
            });
      // The pass an inspection failed in left it without a shade.
      if (now.inspected === undefined) lift(now);
      if (now.cells.every((cell) => cell.error !== null))
        throw new Error(now.cells[0]!.error!);

      /** Draw one picture in its pass and copy it to its place. */
      function paintCell(cell: IInspectorCell): void {
        // A picture whose view was refused is not drawn.
        const { camera }: IViewed = viewed.get(cell.view)!;
        showPass(now, cell.pass);
        legends.push([...now.inspection.legend]);
        const pass: IAutoMovieRenderPass = findInspectorPass(
          instance,
          cell.pass,
          now.passes,
        )!;
        const { beauty, composites, draw }: IInspectorPicture = cell.picture;
        function shown(): void {
          if (draw === null) now.renderer.render(instance.scene, camera);
          else draw(camera);
        }
        // A composited transition takes its witness cubes over the composite, at full strength.
        const composited: typeof beauty = composites ? beauty : null;
        if (composited !== null) shown();
        const { css }: NonNullable<IInspectorLive["drawing"]> = now.drawing!;
        const diagnosticLegend: ReturnType<typeof witnessCubes.render> =
          witnessCubes.render({
            scene: composited?.overlay ?? instance.scene,
            diagnostics:
              witnesses && AutoMovieRenderPass.traits(pass).overlay
                ? diagnostics
                : undefined,
            render: (): void => {
              if (composited !== null) composited.over(camera);
              else shown();
            },
            width: css.width,
            height: css.height,
            stroke: now.applied.inspection.stroke,
          });
        cell.undrawn =
          pass.report?.(
            instance.scene,
            AutoMovieRenderPass.read(
              pass,
              now.applied.inspection.settings[cell.pass],
            ),
          ).undrawn ?? [];
        present(now, cell);
        if (!fine && !snapshot.playing)
          cell.written = {
            legend: [...now.inspection.legend, ...diagnosticLegend],
            labels: placeInspectorLabels({
              inspection: now.inspection,
              camera,
              raster: instance,
              shown: css,
            }),
          };
      }

      tellPictures(now);
      tellPrecision(
        now,
        now.cells.every(
          (cell: IInspectorCell): boolean =>
            cell.refined || cell.error !== null || !averages(now, cell),
        )
          ? "delivery"
          : "preview",
      );
      if (fine) return;
      function complete(
        checks: IAutoMovieInspectionDiagnostics | undefined,
      ): IAutoMovieInspectionDiagnostics | undefined {
        // The checks this picture was painted with already carry its marks.
        const whole: IAutoMovieInspectionDiagnostics | undefined =
          drawing.report(
            checks === authoredDiagnostics
              ? diagnostics
              : AutoMovieRenderDraw.reportMarkFindings(
                  checks,
                  props.name,
                  at,
                  drawnFindings,
                ),
            props.name,
            at,
          );
        return costs.length === 0
          ? whole
          : AutoMovieRenderBudgetPreflight.tellCosts(
              whole,
              props.name,
              at,
              costs,
              instance.costLimits!,
            );
      }
      // A picture of one shot, with every pass of it on the canvas.
      if (
        !snapshot.playing &&
        layer === null &&
        cells.every((
        { error },
      ): boolean => error === null)
      )
        standing = {
          findings: [...(authoredDiagnostics?.findings ?? [])],
          complete,
        };
      for (const cell of cells) if (cell.error !== null) cell.written = null;
      now.viewed = new Map(
        [...viewed].map(
          ([view, { record }]): [string, IAutoMovieInspectionCamera] => [
            view,
            record,
          ],
        ),
      );
      tellAlone(
        cells.find((cell) => cell.picture.alone !== null)?.picture.alone ??
          null,
      );
      if (renamed) report.legend(joinInspectorLegends(legends));
      for (const value of values) report.value?.(value);
      tellChecks(complete(authoredDiagnostics), snapshot);
      reportInspectorLabels({ now, report, playing: snapshot.playing });
      if (picks !== null) {
        reportedPicks = picks.length !== 0;
        const points: number = picks.length / cameras.length;
        report.picks?.(
          picks,
          snapshot.seconds,
          [...viewed.keys()],
          picks.map(({ hits }: IAutoMovieInspectionPick, order: number) =>
            hits.map(({ point }: IAutoMovieInspectionPickHit): number =>
              AutoMovieRenderInspectionCamera.measurePixel(
                cameras[Math.floor(order / points)]!,
                point,
                now.drawing!.device.height,
              ),
            ),
          ),
        );
      }
      if (paintedTrails !== undefined && paintedTrails.length !== 0) {
        reportedTrails = true;
        report.motionTrails?.(paintedTrails, snapshot.seconds);
      } else clearTrails(snapshot.seconds);
      if (now.error !== null) {
        now.error = null;
        report.error(null);
      }
      report.frame?.(snapshot.seconds);
    } catch (error) {
      fail(now, snapshot, error);
    }
  }

  /** Tell what the checks of a picture found, and keep whether time ended them. */
  function tellChecks(
    told: IAutoMovieInspectionDiagnostics | undefined,
    snapshot: AutoMovieViewerInspectorPlayhead.ISnapshot,
  ): void {
    unfinished =
      told?.coverage.some(
        (row: IAutoMovieInspectionDiagnostics.ICoverage): boolean =>
          !row.success && row.code === "time-limit",
      ) ?? false;
    const supplied = told !== undefined;
    if (told === undefined) {
      if (!reportedChecks) return;
      // Absence breaks a run. No check has established coverage at this pose.
      told = {
        scope: "gap",
        time: { filmTime: snapshot.seconds },
        findings: [],
        coverage: [],
      };
    }
    reportedChecks = supplied;
    const packet = told;
    batchIncidents(() => observeInspectorDiagnostics(diagnosticLog, packet, snapshot));
    report.diagnostics?.(told);
  }

  const parsedViews: Map<string, IAutoMovieInspectionView> = new Map();
  function parseViewText(text: string): IAutoMovieInspectionView {
    let parsed: IAutoMovieInspectionView | undefined = parsedViews.get(text);
    if (parsed === undefined) {
      parsed = AutoMovieRenderInspectionRequest.parseView(text);
      if (parsedViews.size >= 64) parsedViews.clear();
      parsedViews.set(text, parsed);
    }
    return parsed;
  }

  /** A picture's view at a placed second, with its record. */
  function viewCamera(
    now: IInspectorLive,
    seconds: number,
    cell: Pick<IInspectorCell, "view" | "order">,
    purpose: "shown" | "held",
    unframed?: (finding: IAutoMovieConstraintError) => void,
  ): IViewed {
    function open(): (typeof now.cameras)[number]["shown"] {
      return {
        resolveView: AutoMovieRenderInspectionCamera.createViewResolver(),
        copyCamera: AutoMovieRenderInspectionCamera.createCopy(),
      };
    }
    now.cameras[cell.order] ??= { shown: open(), held: open() };
    return resolveInspectorCamera({
      ...now.cameras[cell.order]![purpose],
      instance: now.instance,
      text: cell.view,
      parsedView: parseViewText(cell.view),
      inspection: now.inspection,
      seconds,
      ...(unframed === undefined ? {} : { unframed }),
    });
  }

  /** Put the applied inspection in force in a pass. */
  function showPass(now: IInspectorLive, pass: string): void {
    if (now.inspected === pass) return;
    const refusal: string | null = refuseInspectorPass(
      now.instance,
      now.applied.inspection,
      pass,
      now.passes,
    );
    if (refusal !== null) throw new Error(refusal);
    now.inspected = undefined;
    now.inspection.shade(pass);
    now.inspected = pass;
  }

  /**
   * The pass a picture is prepared in. A request for a pass the scene lacks is
   * refused once its second is placed, and a film gap refuses none, so until then
   * the pass in force stands in.
   */
  function drawnPass(
    now: IInspectorLive,
    cell: Pick<IInspectorCell, "pass">,
  ): IAutoMovieRenderPass {
    if (now.passes !== undefined && now.defaultPass !== undefined)
      return (
        now.passes.get(cell.pass) ??
        now.passes.get(now.inspected ?? "") ??
        now.defaultPass
      );
    const first: IAutoMovieRenderPass = AutoMovieRenderPass.list()[0]!;
    return (
      findInspectorPass(now.instance, cell.pass) ??
      findInspectorPass(now.instance, now.inspected ?? "") ??
      first
    );
  }

  /** The values of a pass, or its defaults for settings that `showPass` refuses. */
  function readValues(
    pass: IAutoMovieRenderPass,
    settings: string | undefined,
  ): IAutoMovieInspectionPass.IValues {
    try {
      return AutoMovieRenderPass.read(pass, settings);
    } catch {
      return AutoMovieRenderPass.read(pass, undefined);
    }
  }

  /** Draw the placed scene in a pass that the film's response does not draw. */
  function drawSurface(
    now: IInspectorLive,
    pass: IAutoMovieRenderPass,
    camera: THREE.Camera,
    request: IAutoMovieCapturePlanRequest,
  ): void {
    const { instance, stages, raster }: IInspectorLive = now;
    const settings: string | undefined = request.inspection.settings[pass.id];
    stages.shade.draw({
      renderer: now.compositor!,
      webgl: true,
      ...{ scene: instance.scene, camera, shade: pass.id },
      ...(settings === undefined ? {} : { settings }),
      ...(instance.passes === undefined ? {} : { passes: instance.passes }),
      ...{ width: raster!.width, height: raster!.height },
    });
  }

  /**
   * Copy the finished picture from the canvas drawn on to its place on the page,
   * with one pixel for the block of pixels each was drawn with.
   */
  function present(now: IInspectorLive, cell: IInspectorCell): void {
    const { page, compositor } = now;
    if (page === null) return;
    const { device } = now.drawing!;
    if (now.raster!.side > 1 && compositor !== null)
      now.stages.display.reduce({
        renderer: compositor,
        factor: now.raster!.side,
        ...device,
      });
    if (now.opened !== now.sheet) {
      page.open(now.sheet!);
      now.opened = now.sheet;
    }
    page.place({ ...cell.corner, ...device });
  }

  /**
   * Answer the applied request's picked points on the placed scene through each
   * view's camera, one view after another, or null when nothing is to be
   * reported.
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
    cameras: readonly THREE.Camera[],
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
      return cameras.flatMap((camera: THREE.Camera) =>
        points.map(
          (point: IAutoMovieInspectionPickPoint): IAutoMovieInspectionPick =>
            AutoMovieRenderInspection.pick({
              scene: now.instance.scene,
              camera,
              point,
              ...(now.instance.pickDescribers === undefined
                ? {}
                : { describers: now.instance.pickDescribers }),
            }),
        ),
      );
    } finally {
      if (now.lifted)
        installInspection(now, now.applied, snapshot.seconds, trailMarks, true);
    }
  }

  /** Put the scene back as placed until an inspection is installed again. */
  function lift(now: IInspectorLive): void {
    now.inspection.restore();
    now.inspected = undefined;
    now.lifted = true;
  }

  /** Tell where the pictures lie and which could not be drawn, once per change. */
  function tellPictures(now: IInspectorLive): void {
    const { css }: NonNullable<IInspectorLive["drawing"]> = now.drawing!;
    if (
      reportedPictures !== undefined &&
      reportedPictures.missing === now.missing &&
      reportedPictures.pictures.length === now.cells.length &&
      now.cells.every((cell: IInspectorCell, index: number): boolean => {
        const prior: IAutoMovieViewerInspectorScene.IPictures["pictures"][number] =
          reportedPictures!.pictures[index]!;
        const priorUndrawn: readonly string[] = prior.undrawn ?? [];
        return (
          prior.view === cell.view &&
          prior.pass === cell.pass &&
          prior.left === cell.left &&
          prior.top === cell.top &&
          prior.width === css.width &&
          prior.height === css.height &&
          prior.error === cell.error &&
          priorUndrawn.length === cell.undrawn.length &&
          priorUndrawn.every(
            (item: string, k: number): boolean => item === cell.undrawn[k],
          )
        );
      })
    )
      return;
    const told: IAutoMovieViewerInspectorScene.IPictures = {
      pictures: now.cells.map(
        ({ view, pass, left, top, error, undrawn }: IInspectorCell) => ({
          ...{ view, pass, left, top },
          ...{ width: css.width, height: css.height },
          error,
          ...(undrawn.length === 0 ? {} : { undrawn: [...undrawn] }),
        }),
      ),
      missing: now.missing,
    };
    reportedPictures = told;
    report.pictures?.(told);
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
    error: unknown,
  ): void {
    wanted = dropInspectorTrails({
      request,
      marks: now.supplied,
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
    if (
      steps.length === reportedUnprepared.length &&
      steps.every((id, index) => id === reportedUnprepared[index])
    )
      return;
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
    reinstall: boolean = false,
  ): boolean {
    const accepted: boolean = installInspectorRequest({
      ...{ now, request, seconds, reinstall },
      reportMarkFindings: recordMarkFindings,
      ...(trailMarks === undefined ? {} : { trailMarks }),
      refused: (error: unknown): void => {
        now.dirty = true;
        // Without its samples a request with a trail is not judged yet, and one refused only with them keeps the rest.
        if (request.inspection.trail.length !== 0) {
          if (trailMarks === undefined) return;
          if (request === now.applied) {
            refuseTrails(now, request, error);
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
    const chosen: string = chooseInspectorPass(
      now.instance,
      accepted ? request : now.applied,
    );
    now.inspected = chosen;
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
    holdView: (view?: string): IAutoMovieViewerInspectorScene.IViewResult =>
      holdInspectorView(live, view),
    frameView: (view?: string): IAutoMovieViewerInspectorScene.IViewResult =>
      frameInspectorView(live, view),
    dispose: (): void => {
      if (disposed) return;
      disposed = true;
      const now: IInspectorLive | undefined = live;
      live = undefined;
      const activeSound: IInspectorSound | undefined = sound;
      sound = undefined;
      const pendingFailures: unknown[] = arrivalFailures.splice(0);
      resume();
      releaseInspectorSteps([
        ...pendingFailures.map(
          (failure: unknown) => (): void => {
            throw failure;
          },
        ),
        ...(now === undefined
          ? []
          : [
              (): void => pendingDrawing?.dispose(),
              (): void => clearTrails(playhead.getSnapshot().seconds),
              (): void => {
                if (now.frame !== undefined) host.cancelFrame(now.frame);
                now.frame = undefined;
              },
              (): void => activeSound?.dispose(),
              (): void => now.inspection.restore(),
              ...now.cells.map(
                ({ picture }: IInspectorCell) =>
                  (): void => picture.beauty?.dispose(),
              ),
              (): void => disposeInspectorStages(now.stages),
              (): void => now.renderer.dispose(),
              (): void => now.instance.dispose(),
            ]),
        (): void => batchIncidents(() => disposeInspectorDiagnosticLog(diagnosticLog)),
        (): void => witnessCubes.dispose(),
      ]);
    },
  };
}

/** The camera of a view with its record. */
type IViewed = AutoMovieRenderInspectionCamera.IResolveViewResult;

/** A picture on the canvas whose checks may go on without drawing it again. */
interface IStandingPicture {
  /** The findings of the checks it was drawn with. */
  readonly findings: readonly IAutoMovieInspectionDiagnostics.IFinding[];

  /** Add what its drawing told to the checks of its second. */
  readonly complete: (
    checks: IAutoMovieInspectionDiagnostics | undefined,
  ) => IAutoMovieInspectionDiagnostics | undefined;
}

/** What one placement of a subject is painted with. */
interface IPaintProps {
  /** The picture on the canvas when only its checks go on. */
  readonly checked: IStandingPicture | undefined;

  /** The drawing observation covering every held and shown layer of this output. */
  readonly drawing: AutoMovieRenderDraw.IDrawing;

  /** The mount. */
  readonly now: IInspectorLive;

  /** The playhead the second was placed for. */
  readonly snapshot: AutoMovieViewerInspectorPlayhead.ISnapshot;

  /** The pictures to draw. */
  readonly cells: readonly IInspectorCell[];

  /** Whether a standing picture is drawn again as delivered. */
  readonly fine: boolean;

  /** The trails sampled for the pictures' request, if any. */
  readonly traced: IInspectorLive["traced"];
}
