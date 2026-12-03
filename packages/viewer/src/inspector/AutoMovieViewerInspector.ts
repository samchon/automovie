import type {
  IAutoMovieCapturePlanRequest,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionPick,
  IAutoMovieInspectionPickPoint,
  IAutoMovieInspectionTrail,
} from "@automovie/interface";
import {
  AutoMovieRenderCapture,
  AutoMovieRenderDraw,
  AutoMovieRenderFrameGrid,
  AutoMovieRenderInspection,
  AutoMovieRenderInspectionCamera,
  AutoMovieRenderInspectionOverlay,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderDrawSubject,
  type IAutoMovieRenderInspectionHandle,
} from "@automovie/render";
import * as THREE from "three";

import type { AutoMovieViewerInspectorPlayhead } from "./AutoMovieViewerInspectorPlayhead";
import type { IAutoMovieViewerInspectorAction } from "./IAutoMovieViewerInspectorAction";
import type { IAutoMovieViewerInspectorPathNode } from "./IAutoMovieViewerInspectorPathNode";
import type { IAutoMovieViewerInspectorProps } from "./IAutoMovieViewerInspectorProps";
import type { IAutoMovieViewerInspectorScene } from "./IAutoMovieViewerInspectorScene";
import type { IAutoMovieViewerInspectorSceneHost } from "./IAutoMovieViewerInspectorSceneHost";
import type { IAutoMovieViewerInspectorState } from "./IAutoMovieViewerInspectorState";
import { AutoMovieInspectorBeauty } from "./internal/AutoMovieInspectorBeauty";
import { AutoMovieInspectorDiagnosticLog } from "./internal/AutoMovieInspectorDiagnosticLog";
import { AutoMovieInspectorTransition } from "./internal/AutoMovieInspectorTransition";
import type { IAutoMovieInspectorLive } from "./internal/IAutoMovieInspectorLive";
import { assertInspectorRaster } from "./internal/assertInspectorRaster";
import { changesObservedScene } from "./internal/changesObservedScene";
import { firstInspectorSecond } from "./internal/firstInspectorSecond";
import { followInspectorSize } from "./internal/followInspectorSize";
import { formatInspectorCommand } from "./internal/formatInspectorCommand";
import { inspectInspectorRequest } from "./internal/inspectInspectorRequest";
import { installInspectorRequest } from "./internal/installInspectorRequest";
import { locateInspectorFinding } from "./internal/locateInspectorFinding";
import { messageOfInspectorError } from "./internal/messageOfInspectorError";
import { mountInspectorPage } from "./internal/mountInspectorPage";
import { readInspectorFacts } from "./internal/readInspectorFacts";
import { readsInspectorPlacedScene } from "./internal/readsInspectorPlacedScene";
import { releaseInspectorSteps } from "./internal/releaseInspectorSteps";
import { reportInspectorLabels } from "./internal/reportInspectorLabels";
import { resolveInspectorCamera } from "./internal/resolveInspectorCamera";
import { writeInspectorInspection } from "./internal/writeInspectorInspection";

/*
 * Characters the grammar writes that a query keeps readable: list, view, path,
 * focus, colour pair and cut separators.
 */
const READABLE: ReadonlyMap<string, string> = new Map<string, string>([
  ["%2C", ","],
  ["%3A", ":"],
  ["%3B", ";"],
  ["%2F", "/"],
  ["%40", "@"],
  ["%3D", "="],
]);

/*
 * The elements that take a key themselves: fields, buttons, disclosure
 * summaries, links, editable text and the widgets that answer Space or arrows
 * by their role.
 */
const INTERACTIVE: string = [
  "input",
  "select",
  "textarea",
  "button",
  "summary",
  "a[href]",
  '[contenteditable]:not([contenteditable="false"])',
  "[role=button]",
  "[role=tab]",
  "[role=checkbox]",
  "[role=slider]",
  "[role=switch]",
].join(", ");

/*
 * The key each toggle edits.
 */
const LISTS: Record<IAutoMovieViewerInspectorAction.IToggle["type"], string> = {
  select: "parts",
  hide: "hide",
  label: "label",
  marks: "marks",
};

/**
 * Owns the imperative entry points for the Viewer inspector. Page and scene
 * mounts retain their React and renderer lifecycles; helper operations work
 * from explicit values and host dependencies.
 */
export namespace AutoMovieViewerInspector {
  /** Witness and drawn paths used to create a request edit for a finding. */
  export interface IFindingLocationRequest {
    /** The inspection observation whose witness should be shown. */
    observation: IAutoMovieInspectionDiagnostics.IObservation;
    /** The identity paths drawn by the mounted subject. */
    paths: readonly string[];
  }

  /** Finding navigation dependencies supplied by the diagnostics panel. */
  export interface IShowFindingRequest extends IFindingLocationRequest {
    /** The inspector playhead moved to the witness. */
    playhead: AutoMovieViewerInspectorPlayhead;
    /** Receives the location edit after the playhead is stopped. */
    dispatch: (action: IAutoMovieViewerInspectorAction) => void;
  }

  /** Keyboard values inspected by the inspector playback shortcut handler. */
  export interface IHandleKeyEvent {
    /** Pressed key as reported by `KeyboardEvent.key`. */
    key: string;
    /** Whether Control is held, which leaves the shortcut to the page. */
    ctrlKey: boolean;
    /** Whether Meta is held, which leaves the shortcut to the page. */
    metaKey: boolean;
    /** Whether Alt is held, which leaves the shortcut to the page. */
    altKey: boolean;
    /** Target used to detect interactive controls, or null for a non-element. */
    target: IHandleKeyEventTarget | null;
  }

  /** The target object of {@link IHandleKeyEvent}. */
  export type IHandleKeyEventTarget = { closest(selectors: string): unknown };

  /** Whether a key was consumed and the resulting seek second, if any. */
  export interface IHandleKeyResult {
    /** True when the caller should prevent the event's default action. */
    handled: boolean;
    /** The resulting playhead time after a seek or step, otherwise null. */
    seconds: number | null;
  }
  /** Host address dependencies used to write inspector request text. */
  export interface IAddressWriterProps {
    /** The page location, read for the current path, query and fragment. */
    location: Pick<Location, "pathname" | "search" | "hash">;
    /** The page's history, whose current entry is replaced when text changes. */
    history: Pick<History, "replaceState" | "state">;
  }

  /** Inputs the host supplies to mount the complete inspector page. */
  export interface IPageProps {
    /** The element the page renders into. */
    root: Element;
    /** The subjects offered by name; keep each subject identity stable. */
    subjects: Readonly<Record<string, IAutoMovieRenderDrawSubject>>;
    /** The page location; its query initializes the request. */
    location: Pick<Location, "pathname" | "search" | "hash">;
    /** The page history, whose current entry follows the request. */
    history: Pick<History, "replaceState" | "state">;
    /** Executable and fixed capture arguments from the host, when available. */
    captureCommand?: IAutoMovieViewerInspectorProps["captureCommand"];
  }

  /** Inputs the React inspector supplies to mount one subject scene. */
  export interface ISceneProps {
    /** The subject to build. */
    subject: IAutoMovieRenderDrawSubject;
    /** The subject name used by the request and refusal reports. */
    name: string;
    /** The request in force when mounting starts. */
    request: IAutoMovieCapturePlanRequest;
    /** The playhead borrowed for the mount's lifetime. */
    playhead: AutoMovieViewerInspectorPlayhead;
    /** Renderer, frame clock and size supplied by the host. */
    host: IAutoMovieViewerInspectorSceneHost;
    /** Receives facts, labels, errors, refusals and diagnostics. */
    report: IAutoMovieViewerInspectorScene.IReport;
  }

  /** Shell and host arguments for formatting a capture command. */
  export interface IFormatCommandProps {
    /** Executable and fixed arguments supplied by the capture host. */
    command?: readonly [string, ...string[]];
    /** Shell syntax for the copied text. Defaults to POSIX. */
    shell?: "posix" | "powershell";
  }

  /** Request options and shell-ready command text. */
  export interface IFormatCommandResult {
    /** Request options, one argument each. */
    options: string[];
    /** Command with host and request arguments quoted for the shell. */
    text: string;
  }

  /** Handle returned by `mountPage`, used to release the React root. */
  export interface IPageHandle {
    /** Unmount the page and release everything it holds. */
    unmount(): void;
  }

  /** Stop at a finding witness and dispatch its location edit. */
  export function showFinding(
    props: AutoMovieViewerInspector.IShowFindingRequest,
  ): void {
    const { observation, paths, playhead, dispatch }: AutoMovieViewerInspector.IShowFindingRequest = props;
    const action: IAutoMovieViewerInspectorAction.ILocate =
      locateInspectorFinding({ observation, paths });
    playhead.seek(action.seconds);
    playhead.pause();
    dispatch({
      ...action,
      seconds: playhead.getSnapshot().seconds,
    });
  }

  /** Build the ordered path tree used by the inspector selection panel. */
  export function buildPathTree(
    paths: readonly string[],
  ): IAutoMovieViewerInspectorPathNode[] {
    const roots: IAutoMovieViewerInspectorPathNode[] = [];
    const nodes: Map<string, IAutoMovieViewerInspectorPathNode> = new Map<
      string,
      IAutoMovieViewerInspectorPathNode
    >();
    for (const path of paths) {
      const names: string[] = path === "" ? [""] : path.split("/");
      let siblings: IAutoMovieViewerInspectorPathNode[] = roots;
      let node: IAutoMovieViewerInspectorPathNode | undefined;
      let prefix: string = "";
      for (let depth: number = 0; depth < names.length; depth++) {
        prefix = depth === 0 ? names[0]! : `${prefix}/${names[depth]!}`;
        node = nodes.get(prefix);
        if (node === undefined) {
          node = {
            name: names[depth]!,
            path: prefix,
            pattern: prefix === "" ? null : depth === 0 ? `${prefix}/**` : prefix,
            drawn: false,
            children: [],
          };
          nodes.set(prefix, node);
          siblings.push(node);
        }
        siblings = node.children;
      }
      node!.drawn = true;
    }
    return roots;
  }

  /**
   * Create a listener that writes request text through the supplied page
   * history.
   */
  export function createAddressWriter(
    props: AutoMovieViewerInspector.IAddressWriterProps,
  ): (text: string) => void {
    return (text: string): void => {
      const search: string = text === "" ? "" : `?${text}`;
      if (search === props.location.search) return;
      props.history.replaceState(
        props.history.state,
        "",
        `${props.location.pathname}${search}${props.location.hash}`,
      );
    };
  }

  /**
   * Create the inspector host for a canvas, preserving its owner-window frame
   * clock.
   */
  export function createCanvasHost(
    canvas: HTMLCanvasElement,
  ): IAutoMovieViewerInspectorSceneHost {
    const view: Window = canvas.ownerDocument.defaultView ?? window;
    return {
      createRenderer: (): IAutoMovieViewerInspectorSceneHost.ICreated => {
        const renderer: THREE.WebGLRenderer = new THREE.WebGLRenderer({
          canvas,
          antialias: true,
        });
        return { renderer, compositor: renderer };
      },
      requestFrame: (callback: (nowMs: number) => void): number =>
        view.requestAnimationFrame(callback),
      cancelFrame: (handle: number): void => view.cancelAnimationFrame(handle),
      size: (): IAutoMovieViewerInspectorSceneHost.ISize => ({
        width: canvas.clientWidth,
        height: canvas.clientHeight,
        pixelRatio: view.devicePixelRatio,
      }),
    };
  }

  /** Return the time edit implied when a previously playing playhead stops. */
  export function stopTime(
    playing: boolean,
    snapshot: AutoMovieViewerInspectorPlayhead.ISnapshot,
  ): IAutoMovieViewerInspectorAction.ITime | null {
    return playing && !snapshot.playing
      ? { type: "time", seconds: snapshot.seconds }
      : null;
  }

  /** Apply one action to inspector state, preserving refused requests. */
  export function reduceState(
    state: IAutoMovieViewerInspectorState,
    action: IAutoMovieViewerInspectorAction,
  ): IAutoMovieViewerInspectorState {
    if (action.type === "restore")
      return { request: action.request, error: action.error };
    if (action.type === "text")
      return read(
        state,
        (): IAutoMovieCapturePlanRequest =>
          AutoMovieViewerInspector.readAddress(action.text),
      );

    // Every other edit changes the text of the keys it names.
    const values: Map<string, string> = new Map<string, string>(
      AutoMovieRenderCapture.formatPlanRequest(state.request),
    );
    switch (action.type) {
      case "select":
      case "hide":
      case "label":
      case "marks":
        edit(values, LISTS[action.type], (items: string[]): string[] =>
          action.on
            ? items.includes(action.pattern)
              ? items
              : [...items, action.pattern]
            : items.filter((item: string): boolean => item !== action.pattern),
        );
        break;
      case "color":
        edit(values, "color", (items: string[]): string[] => [
          ...items.filter(
            (item: string): boolean => !item.startsWith(`${action.pattern}=`),
          ),
          ...(action.color === null
            ? []
            : [
                `${action.pattern}=${action.color.toString(16).padStart(6, "0")}`,
              ]),
        ]);
        break;
      case "shade":
        values.delete("passes");
        values.set("shade", action.shade);
        break;
      case "switch":
        values.set(action.key, action.on ? "1" : "0");
        break;
      case "view":
        values.set("views", action.view);
        break;
      case "time":
      case "locate":
        // A chosen time replaces a named cue or an even sampling.
        for (const key of ["from", "to", "rate", "cue", "entry"]) values.delete(key);
        values.set("at", String(action.seconds));
        if (action.type === "locate")
          edit(values, "label", (): string[] => [...action.label]);
        break;
      case "subject":
        if (action.name === null) values.delete("subject");
        else values.set("subject", action.name);
        break;
    }
    return read(state, (): IAutoMovieCapturePlanRequest =>
      AutoMovieRenderCapture.parsePlanRequest(values),
    );
  }

  /** Initialize inspector request state from the page's address text. */
  export function createState(
    text: string,
  ): IAutoMovieViewerInspectorState {
    return AutoMovieViewerInspector.reduceState(
      { request: AutoMovieViewerInspector.readAddress(""), error: null },
      { type: "text", text },
    );
  }

  /**
   * Handle one inspector playback shortcut, preserving controls and browser
   * modifiers.
   */
  export function handleKey(
    event: AutoMovieViewerInspector.IHandleKeyEvent,
    playhead: AutoMovieViewerInspectorPlayhead,
    fps: number | null,
  ): AutoMovieViewerInspector.IHandleKeyResult {
    // A shortcut, or a key a control answers itself, stays with the page.
    if (event.ctrlKey || event.metaKey || event.altKey)
      return { handled: false, seconds: null };
    if (event.target !== null && event.target.closest(INTERACTIVE) !== null)
      return { handled: false, seconds: null };

    function seek(seconds: number): number {
      playhead.seek(seconds);
      return playhead.getSnapshot().seconds;
    }
    function step(direction: -1 | 1): number {
      playhead.pause();
      const {
        seconds,
        durationSeconds,
      }: AutoMovieViewerInspectorPlayhead.ISnapshot = playhead.getSnapshot();
      if (fps === null) return seek(seconds + direction / 24);

      const last: number = AutoMovieRenderFrameGrid.last(durationSeconds, fps);
      const frame: number = AutoMovieRenderFrameGrid.nearest(
        seconds,
        durationSeconds,
        fps,
        last,
      );
      return seek(
        AutoMovieRenderFrameGrid.time(frame + direction, durationSeconds, fps),
      );
    }
    function toggle(): null {
      if (playhead.getSnapshot().playing) playhead.pause();
      else playhead.play();
      return null;
    }
    const moves: Readonly<Record<string, () => number | null>> = {
      " ": toggle,
      k: toggle,
      K: toggle,
      j: (): number => seek(playhead.getSnapshot().seconds - 1),
      J: (): number => seek(playhead.getSnapshot().seconds - 1),
      l: (): number => seek(playhead.getSnapshot().seconds + 1),
      L: (): number => seek(playhead.getSnapshot().seconds + 1),
      ",": (): number => step(-1),
      ".": (): number => step(1),
      Home: (): number => seek(0),
      End: (): number => seek(playhead.getSnapshot().durationSeconds),
    };
    const move: (() => number | null) | undefined = moves[event.key];
    return move === undefined
      ? { handled: false, seconds: null }
      : { handled: true, seconds: move() };
  }
  /** Format an inspection request as readable address query text. */
  export function formatAddress(
    request: IAutoMovieCapturePlanRequest,
  ): string {
    return AutoMovieRenderCapture.formatPlanRequest(request)
      .map(([key, value]: [key: string, value: string]): string =>
        value === "" ? escape(key) : `${escape(key)}=${escape(value)}`,
      )
      .join("&");
  }

  /** Read address query text through the capture request grammar. */
  export function readAddress(
    text: string,
  ): IAutoMovieCapturePlanRequest {
    return AutoMovieRenderCapture.parsePlanRequest(
      new URLSearchParams(text.startsWith("?") ? text.slice(1) : text),
    );
  }

  /** Format request options and an optional host command for the selected shell. */
  export function formatCommand(
    request: IAutoMovieCapturePlanRequest,
    props: IFormatCommandProps = {},
  ): IFormatCommandResult {
    return formatInspectorCommand(request, props);
  }

  /** Mount the React inspector page; unmount releases its React root and scene. */
  export function mountPage(props: IPageProps): IPageHandle {
    return mountInspectorPage(props);
  }

  /**
   * Mount one scene; disposal cancels frames, restores inspection and releases
   * its renderer.
   */
  export function mountScene(
    props: AutoMovieViewerInspector.ISceneProps,
  ): IAutoMovieViewerInspectorScene {
    /*
     * Mount a subject on the inspector's canvas: build an instance, apply the
     * request's inspection, and draw it every animation frame at the playhead's
     * second through the request's first view.
     *
     * The instance is created at once and arrives later. When it arrives the mount
     * checks its clock and raster, seeks it to the request's first second and waits
     * until it is ready there, lists its paths and the marks of its first second,
     * applies the inspection of the newest request (or, when the scene refuses it,
     * of the request that asks for nothing, reported through `refused`), sets the
     * playhead's duration and second, reports `ready` and schedules the first
     * frame. Each frame advances a playing playhead by the wall time since the last
     * frame, follows the host's size, and redraws when the playhead's snapshot or
     * the request changed: place the instance and, once it is ready, run the
     * subject's `beforeDraw` on a WebGL renderer, as the draw host does, so its
     * surface feeds show the second drawn with the scene's own materials, then
     * update the inspection with the second's marks, resolve the view and render.
     * An inspection that changes the scene's materials or layers is lifted around
     * the seek of a subject with `beforeDraw` or `inspectPlaced` and applied again
     * after them. Beauty pictures draw through `AutoMovieInspectorBeauty`, the
     * subject's optics and indirect shading as delivery draws one sample. While a
     * seek is pending no other is started, and the next frame seeks the newest
     * second, so a slow subject drops intermediate seconds instead of queueing
     * them. A trail request shares Draw's bounded sampler. After sampling the host
     * restores the requested pose, and a newer request or playhead jump discards
     * the pending trace before paint. A drawing error pauses playback and is
     * reported once until a frame
     * draws again.
     *
     * The picture's aspect is the subject's raster, not the canvas's, so a view
     * frames what a capture of the same subject frames; the page gives the canvas
     * that aspect. The mount adds no listener and holds at most one pending frame,
     * so a mount, dispose and mount again on one canvas, as React's StrictMode runs
     * an effect, leaves one renderer and one frame loop; a mount disposed before
     * its instance arrives or is ready disposes the instance then and creates no
     * renderer, and a seek that resolves after dispose draws nothing.
     *
     * An opted-in subject is observed at the second actually placed, before the
     * inspection changes the scene: an inspection that changes layers, materials,
     * mark geometry or clipping is restored before the seek and re-applied after
     * the observation, while one that changes none of them, as the default request,
     * stays applied and only updates its marks, as for any subject. Its findings
     * reach the report and the diagnostic log with the playhead's playing flag and
     * jump count, so uninterrupted playback can join painted samples into an
     * observed span. Its witness cubes are drawn under the beauty shade unless
     * `overlay(false)` hid them; hiding them stops no check and no report.
     *
     * `AutoMovieInspectorTransition` places the subject, the shown shot last, so
     * diagnostics, marks, camera and inspection pictures follow it as in the draw
     * page; a plain beauty transition paints and holds its other layers first and
     * composites them by their `playbackLayersAt` weights, under the witness cubes
     * at full strength, so a dissolve and a fade match delivery.
     *
     * The page draws the first view and the first pass of the request; the capture
     * command draws them all. While paused, the labels the request asks for are
     * placed by the inspection on the picture's pixels, with the stamp's font pixel
     * at least one CSS pixel of the canvas as a capture keeps it at least one sheet
     * pixel, and reported in CSS pixels; a named view with a focus is framed on
     * what the focus selects. While paused, the points the request picks are
     * answered by `AutoMovieRenderInspection.pick` on the placed scene through the
     * painted camera, an inspection that changes the scene lifted around the
     * query, and reported through `picks`.
     */
    const { host, playhead, report } = props;
    const diagnosticLog: AutoMovieInspectorDiagnosticLog =
      new AutoMovieInspectorDiagnosticLog(report);
    const witnessCubes: ReturnType<
      typeof AutoMovieRenderInspectionOverlay.createDiagnosticOverlay
    > = AutoMovieRenderInspectionOverlay.createDiagnosticOverlay();
    let disposed: boolean = false;
    let witnesses: boolean = true;
    let wanted: IAutoMovieCapturePlanRequest = props.request;
    let live: IAutoMovieInspectorLive | undefined;
    let reportedTrails = false;
    let reportedPicks: boolean = false;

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

    /*
     * Take an arrived instance into use once it is ready at its first second,
     * releasing it if anything fails.
     */
    async function arrive(instance: IAutoMovieRenderDrawScene): Promise<void> {
      let seconds: number;
      try {
        assertInspectorRaster(props.name, instance);
        playhead.setDuration(instance.durationSeconds);
        playhead.seek(firstSecond(wanted, instance));
        seconds = playhead.getSnapshot().seconds;
        await instance.seek(seconds);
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
        const facts: IAutoMovieViewerInspectorScene.IFacts = readInspectorFacts(
          {
            instance,
            seconds,
          },
        );
        const { marks } = facts;

        const {
          renderer,
          compositor,
        }: IAutoMovieViewerInspectorSceneHost.ICreated = host.createRenderer();
        held.push((): void => renderer.dispose());
        const beauty: AutoMovieInspectorBeauty = new AutoMovieInspectorBeauty();
        held.push((): void => beauty.dispose());
        const transition: AutoMovieInspectorTransition =
          new AutoMovieInspectorTransition();
        held.push((): void => transition.dispose());

        // The newest request, or the one that asks for nothing when the scene refuses it.
        let applied: IAutoMovieCapturePlanRequest =
          wanted.inspection.trail.length === 0
            ? wanted
            : {
                ...wanted,
                inspection: AutoMovieViewerInspector.readAddress("").inspection,
              };
        let inspection: IAutoMovieRenderInspectionHandle;
        let refusal: string | null = null;
        try {
          inspection = inspectInspectorRequest({
            ...{ instance, renderer, marks },
            request: applied,
          });
        } catch (error) {
          refusal = messageOfInspectorError(error);
          applied = {
            ...AutoMovieViewerInspector.readAddress(""),
            subject: wanted.subject,
          };
          wanted = applied;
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
          beauty,
          transition,
          resolveView: AutoMovieRenderInspectionCamera.createViewResolver(),
          resolveHeldView: AutoMovieRenderInspectionCamera.createViewResolver(),
          inspection,
          applied,
          readMarks: AutoMovieRenderDraw.prepareInspectionMarks(
            instance,
            applied.inspection,
          ),
          frame: undefined,
          lastMs: undefined,
          drawn: undefined,
          size: undefined,
          dirty: true,
          seeking: false,
          trailRequestPending: false,
          error: null,
          labelled: false,
        };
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

    /*
     * One animation frame: advance, follow the size, redraw when something
     * changed, schedule the next.
     */
    function frame(nowMs: number): void {
      const now: IAutoMovieInspectorLive | undefined = live;
      if (disposed || now === undefined) return;
      now.frame = undefined;
      const wall: number =
        now.lastMs === undefined ? 0 : (nowMs - now.lastMs) / 1000;
      now.lastMs = nowMs;
      playhead.advance(wall);

      const drawable: boolean = followInspectorSize(now, host.size());

      const snapshot: AutoMovieViewerInspectorPlayhead.ISnapshot =
        playhead.getSnapshot();
      if (drawable && !now.seeking && (now.dirty || snapshot !== now.drawn))
        draw(now, snapshot);
      now.frame = host.requestFrame(frame);
    }

    /*
     * Place one second and draw it once the subject is ready there; frames skip
     * drawing while a placement is pending.
     */
    function draw(
      now: IAutoMovieInspectorLive,
      snapshot: AutoMovieViewerInspectorPlayhead.ISnapshot,
    ): void {
      now.dirty = false;
      now.drawn = snapshot;
      now.seeking = true;
      const request: IAutoMovieCapturePlanRequest = wanted;
      const bindingTrails: boolean =
        now.trailRequestPending ||
        request.inspection.trail.length !== 0 ||
        now.applied.inspection.trail.length !== 0;
      function current(): boolean {
        const wantedPosition = playhead.getSnapshot();
        return (
          live === now &&
          wanted === request &&
          wantedPosition.jump === snapshot.jump &&
          wantedPosition.playing === snapshot.playing
        );
      }
      placePicture()
        .then((trails): void => {
          now.seeking = false;
          if (live !== now || (bindingTrails && !current())) return;
          paint(now, snapshot, bindingTrails ? { request, trails } : undefined);
        })
        .catch((error: unknown): void => {
          now.seeking = false;
          if (live === now && (!bindingTrails || current()))
            fail(now, snapshot, error);
        });

      async function placePicture(): Promise<IAutoMovieInspectionTrail[]> {
        // Sample the subject's objects before the previous inspection changes them.
        if (
          bindingTrails ||
          (readsInspectorPlacedScene(now.instance) &&
            changesObservedScene(now.applied.inspection))
        )
          now.inspection.restore();
        const trails: IAutoMovieInspectionTrail[] =
          request.inspection.trail.length === 0
            ? []
            : await AutoMovieRenderDraw.samplePlayedTrails(
                props.name,
                now.instance,
                request.inspection,
                snapshot.seconds,
                current,
              );
        if (bindingTrails && !current()) return [];
        // This last placement restores the actual playhead pose and any transition.
        await now.transition.place({
          name: props.name,
          instance: now.instance,
          request: bindingTrails ? request.inspection : now.applied.inspection,
          compositor: now.compositor,
          seconds: snapshot.seconds,
          paint: (): void => {
            if (!bindingTrails || current())
              beauty(
                now,
                filmCamera(now, snapshot.seconds, now.resolveHeldView),
                snapshot.seconds,
              );
          },
        });
        return trails;
      }
    }

    /*
     * Draw the second the subject is now at through the applied request's first
     * view.
     */
    function paint(
      now: IAutoMovieInspectorLive,
      snapshot: AutoMovieViewerInspectorPlayhead.ISnapshot,
      traced?: IMountInspectorScenePaintTraced,
    ): void {
      const { instance } = now;
      try {
        const diagnostics: IAutoMovieInspectionDiagnostics | undefined =
          AutoMovieRenderDraw.observeAutoMoviePlacedInspection(
            instance,
            snapshot.seconds,
            "viewer",
            undefined,
            now.transition.byShot,
          );
        // The subject's render-target work, such as surface feeds, runs once on the placed scene's own materials before any shade applies, as the draw host runs it; only a WebGL renderer has render targets.
        if (now.compositor !== null)
          instance.beforeDraw?.(now.compositor, snapshot.seconds);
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
            if (report.motionTrails !== undefined)
              paintedTrails = traced.trails.filter(
                (trail) => trail.motion !== undefined,
              );
          }
          now.trailRequestPending = false;
        } else if (
          readsInspectorPlacedScene(instance) &&
          (changesObservedScene(now.applied.inspection) ||
            changesObservedScene(wanted.inspection) ||
            writeInspectorInspection(wanted) !==
              writeInspectorInspection(now.applied))
        ) {
          now.inspection.restore();
          if (installInspection(now, wanted, snapshot.seconds))
            now.applied = wanted;
        } else now.inspection.update(now.readMarks?.(snapshot.seconds));

        const camera: THREE.Camera = filmCamera(now, snapshot.seconds);
        const picks: IAutoMovieInspectionPick[] | null = pickPoints(
          now,
          snapshot,
          camera,
          trailMarks,
        );
        const shaded: boolean = now.applied.inspection.shade === "beauty";
        function shown(): void {
          return beauty(now, camera, snapshot.seconds);
        }
        // A composited transition takes its witness cubes over the composite, at full strength.
        const composited: boolean = shaded && now.transition.finish(shown);
        const diagnosticLegend: ReturnType<typeof witnessCubes.render> =
          witnessCubes.render({
            scene: composited ? now.transition.overlay : instance.scene,
            diagnostics: witnesses && shaded ? diagnostics : undefined,
            render: (): void => {
              // The beauty shade shows the delivered picture: the subject's optics, through the stage delivery draws with.
              if (composited) now.transition.over(camera);
              else if (shaded) shown();
              else now.renderer.render(instance.scene, camera);
            },
            width: now.size!.width,
            height: now.size!.height,
            stroke: now.applied.inspection.stroke,
          });
        if (diagnostics !== undefined) {
          diagnosticLog.observe(diagnostics, snapshot);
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

    /*
     * The applied view's camera at a placed second.
     */
    function filmCamera(
      now: IAutoMovieInspectorLive,
      seconds: number,
      resolveView: typeof AutoMovieRenderInspectionCamera.resolveView =
        now.resolveView,
    ): THREE.Camera {
      return resolveInspectorCamera({
        resolveView,
        instance: now.instance,
        text: now.applied.views[0]!,
        inspection: now.inspection,
        seconds,
      });
    }

    /*
     * Paint the placed scene's beauty picture through the stages delivery draws
     * one sample with.
     */
    function beauty(
      now: IAutoMovieInspectorLive,
      camera: THREE.Camera,
      seconds: number,
    ): void {
      now.beauty.draw({
        renderer: now.renderer,
        instance: now.instance,
        camera,
        seconds,
        width: Math.floor(now.size!.width * now.size!.pixelRatio),
        height: Math.floor(now.size!.height * now.size!.pixelRatio),
      });
    }

    /*
     * Answer the applied request's picked points on the placed scene through the
     * painted camera, or null when nothing is to be reported.
     *
     * Picks are read while paused only, as labels are, since each one snapshots
     * the meshes its ray meets. They describe the delivered surfaces, so an
     * inspection that changes layers, materials or the scene's meshes is lifted
     * around the query and installed again with the same marks. While playing,
     * or once the request picks nothing, a prior report is cleared once with an
     * empty list.
     */
    function pickPoints(
      now: IAutoMovieInspectorLive,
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
      const lifted: boolean = changesObservedScene(now.applied.inspection);
      if (lifted) now.inspection.restore();
      try {
        return points.map(
          (point: IAutoMovieInspectionPickPoint): IAutoMovieInspectionPick =>
            AutoMovieRenderInspection.pick({
              scene: now.instance.scene,
              camera,
              point,
            }),
        );
      } finally {
        if (lifted)
          installInspection(now, now.applied, snapshot.seconds, trailMarks);
      }
    }

    /* Clear the previous painted trace once when the selection loses it. */
    function clearTrails(seconds: number): void {
      if (!reportedTrails) return;
      reportedTrails = false;
      report.motionTrails?.([], seconds);
    }

    /*
     * Report a drawing error once until a frame draws again, and stop playback on
     * it.
     */
    function fail(
      now: IAutoMovieInspectorLive,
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

    /*
     * Install a request on the live subject; on refusal keep the applied one in
     * force and report the refusal.
     */
    function installInspection(
      now: IAutoMovieInspectorLive,
      request: IAutoMovieCapturePlanRequest,
      seconds: number,
      trailMarks?: ReturnType<typeof AutoMovieRenderInspection.markTrails>,
    ): boolean {
      return installInspectorRequest({
        ...{ now, request, seconds },
        ...(trailMarks === undefined ? {} : { trailMarks }),
        refused: (error: unknown): void => {
          wanted = now.applied;
          report.refused(now.applied, messageOfInspectorError(error));
        },
      });
    }

    function firstSecond(
      request: IAutoMovieCapturePlanRequest,
      instance: IAutoMovieRenderDrawScene,
    ): number {
      if (request.cue === undefined) return firstInspectorSecond(request);
      return AutoMovieRenderCapture.resolveCue(
        {
          name: props.name,
          durationSeconds: instance.durationSeconds,
          ...(instance.playedCues === undefined
            ? {}
            : { playedCues: instance.playedCues }),
        },
        request.cue,
      ).globalTime;
    }
    return {
      apply: (request: IAutoMovieCapturePlanRequest): void => {
        if (disposed || request === wanted) return;
        const previous: IAutoMovieCapturePlanRequest = wanted;
        wanted = request;
        const now: IAutoMovieInspectorLive | undefined = live;
        if (now === undefined) return;

        let nextSecond: number;
        let previousSecond: number;
        try {
          nextSecond = firstSecond(request, now.instance);
          previousSecond = firstSecond(now.applied, now.instance);
        } catch (error) {
          wanted = now.applied;
          report.refused(now.applied, messageOfInspectorError(error));
          return;
        }

        if (request.inspection.trail.length === 0)
          clearTrails(playhead.getSnapshot().seconds);

        // Wait for the placed scene before binding a trail or observing an opted-in subject.
        now.trailRequestPending =
          now.trailRequestPending ||
          request.inspection.trail.length !== 0 ||
          previous.inspection.trail.length !== 0 ||
          now.applied.inspection.trail.length !== 0;
        if (now.instance.inspectPlaced !== undefined || now.trailRequestPending) {
          if (nextSecond !== previousSecond) playhead.seek(nextSecond);
          now.dirty = true;
          return;
        }

        // A generic subject keeps its inspection until its request changes.
        if (
          writeInspectorInspection(request) !==
          writeInspectorInspection(now.applied)
        ) {
          now.inspection.restore();
          const accepted: boolean = installInspection(
            now,
            request,
            playhead.getSnapshot().seconds,
          );
          if (!accepted) {
            now.dirty = true;
            return;
          }
          report.legend([...now.inspection.legend]);
        }
        if (nextSecond !== previousSecond) playhead.seek(nextSecond);
        now.applied = request;
        now.dirty = true;
      },
      overlay: (show: boolean): void => {
        if (disposed || show === witnesses) return;
        witnesses = show;
        if (live !== undefined) live.dirty = true;
      },
      dispose: (): void => {
        if (disposed) return;
        disposed = true;
        const now: IAutoMovieInspectorLive | undefined = live;
        live = undefined;
        if (now === undefined) return;
        releaseInspectorSteps([
          (): void => clearTrails(playhead.getSnapshot().seconds),
          (): void => {
            if (now.frame !== undefined) host.cancelFrame(now.frame);
            now.frame = undefined;
          },
          (): void => now.inspection.restore(),
          (): void => now.transition.dispose(),
          (): void => now.beauty.dispose(),
          (): void => now.renderer.dispose(),
          (): void => now.instance.dispose(),
          (): void => diagnosticLog.dispose(),
          (): void => witnessCubes.dispose(),
        ]);
      },
    };
  }
}

/*
 * The state a reading gives: its request, or the previous request with the
 * refusal.
 */
function read(
  state: IAutoMovieViewerInspectorState,
  reading: () => IAutoMovieCapturePlanRequest,
): IAutoMovieViewerInspectorState {
  try {
    return { request: reading(), error: null };
  } catch (error) {
    return {
      request: state.request,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/*
 * Rewrite one comma-separated key; an empty list removes the key.
 */
function edit(
  values: Map<string, string>,
  key: string,
  change: (items: string[]) => string[],
): void {
  const items: string[] = change(
    (values.get(key) ?? "")
      .split(",")
      .map((item: string): string => item.trim())
      .filter((item: string): boolean => item !== ""),
  );
  if (items.length === 0) values.delete(key);
  else values.set(key, items.join(","));
}

/*
 * `encodeURIComponent` with the readable separators put back.
 */
function escape(text: string): string {
  return encodeURIComponent(text).replace(
    /%2C|%3A|%3B|%2F|%40|%3D/gu,
    (code: string): string => READABLE.get(code)!,
  );
}

interface IMountInspectorScenePaintTraced {
  request: IAutoMovieCapturePlanRequest;
  trails: readonly IAutoMovieInspectionTrail[];
}
