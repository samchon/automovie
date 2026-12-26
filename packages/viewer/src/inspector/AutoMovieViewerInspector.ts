import type {
  IAutoMovieCapturePlanRequest,
  IAutoMovieInspectionDiagnostics,
} from "@automovie/interface";
import {
  AutoMovieRenderCapture,
  type IAutoMovieRenderDrawSubject,
} from "@automovie/render";

import { createInspectorCanvasHost } from "../internal/inspection-ui/createInspectorCanvasHost";
import { handleInspectorKey } from "../internal/inspection-ui/handleInspectorKey";
import { mountInspectorPage } from "../internal/inspection-ui/mountInspectorPage";
import { useInspectorReport } from "../internal/inspection-ui/useInspectorReport";
import { INSPECTOR_REPORTS } from "../internal/inspection/INSPECTOR_REPORTS";
import { buildInspectorPathTree } from "../internal/inspection/buildInspectorPathTree";
import { createInspectorAddressWriter } from "../internal/inspection/createInspectorAddressWriter";
import { createInspectorSoundReader } from "../internal/inspection/createInspectorSoundReader";
import { createInspectorState } from "../internal/inspection/createInspectorState";
import { formatInspectorCommand } from "../internal/inspection/formatInspectorCommand";
import { mountInspectorScene } from "../internal/inspection/mountInspectorScene";
import { readInspectorAddress } from "../internal/inspection/readInspectorAddress";
import { reduceInspectorState } from "../internal/inspection/reduceInspectorState";
import { showInspectorFinding } from "../internal/inspection/showInspectorFinding";
import { stopInspectorTime } from "../internal/inspection/stopInspectorTime";
import { offerShellCommand } from "../internal/shell/offerShellCommand";
import type { AutoMovieViewerInspectorPlayhead } from "./AutoMovieViewerInspectorPlayhead";
import type { IAutoMovieViewerInspectorAction } from "./IAutoMovieViewerInspectorAction";
import type { IAutoMovieViewerInspectorPathNode } from "./IAutoMovieViewerInspectorPathNode";
import type { IAutoMovieViewerInspectorProps } from "./IAutoMovieViewerInspectorProps";
import type { IAutoMovieViewerInspectorReports } from "./IAutoMovieViewerInspectorReports";
import type { IAutoMovieViewerInspectorScene } from "./IAutoMovieViewerInspectorScene";
import type { IAutoMovieViewerInspectorSceneHost } from "./IAutoMovieViewerInspectorSceneHost";
import type { IAutoMovieViewerInspectorState } from "./IAutoMovieViewerInspectorState";

/** Mount the inspector and apply its request edits. */
export namespace AutoMovieViewerInspector {
  /** Witness and drawn paths used to create a request edit for a finding. */
  export interface IFindingLocationRequest {
    /** The inspection observation whose witness should be shown. */
    observation: IAutoMovieInspectionDiagnostics.IObservation;
    /** The inspection paths drawn by the mounted subject. */
    paths: readonly string[];
  }

  /** Dependencies for navigating to a finding. */
  export interface IShowFindingRequest extends IFindingLocationRequest {
    /** The inspector playhead moved to the witness. */
    playhead: AutoMovieViewerInspectorPlayhead;
    /** Receives the location edit after the playhead is stopped. */
    dispatch: (action: IAutoMovieViewerInspectorAction) => void;
  }

  /**
   * Host keyboard state for the inspector's commands.
   *
   * A key held with Meta, or with a modifier no command names, stays with the
   * page.
   */
  export interface IHandleKeyEvent {
    /** Use `KeyboardEvent.key`. */
    key: string;
    /** Whether Control is held. */
    ctrlKey: boolean;
    /** Whether Meta is held. */
    metaKey: boolean;
    /** Whether Alt is held. */
    altKey: boolean;
    /** Whether Shift is held; not by default. */
    shiftKey?: boolean;
    /** Whether something else answered the press; not by default. */
    defaultPrevented?: boolean;
    /** Whether an input method composes text; not by default. */
    isComposing?: boolean;
    /** Use null for a non-element target. */
    target: IHandleKeyEventTarget | null;
    /**
     * The inspector's own element. A control around it takes none of its keys;
     * without it, every control around the target does.
     */
    root?: IHandleKeyEventRoot | null;
  }

  /** The inspector's element in {@link IHandleKeyEvent}. */
  export type IHandleKeyEventRoot = Pick<Node, "contains">;

  /** The target object of {@link IHandleKeyEvent}. */
  export type IHandleKeyEventTarget = {
    /**
     * Find the nearest matching ancestor or self, as `Element.closest`. A key
     * whose target is inside a field, button or other control stays with the
     * page.
     */
    closest(selectors: string): unknown;
  };

  /** A key and the modifiers held with it. */
  export interface ICommandKey {
    /** `KeyboardEvent.key`; a letter matches in either case. */
    readonly key: string;
    /** Whether Control is held; not by default. */
    readonly ctrl?: boolean;
    /** Whether Alt is held; not by default. */
    readonly alt?: boolean;
    /** Whether Shift is held; either way by default. */
    readonly shift?: boolean;
  }

  /** What a command runs on. */
  export interface ICommandContext {
    /** The playhead of the inspected subject. */
    readonly playhead: AutoMovieViewerInspectorPlayhead;
    /** The subject's frames per second, or null before a subject is ready. */
    readonly fps: number | null;
    /** The mounted scene's cameras; absent before a subject is ready. */
    readonly cameras?: Pick<
      IAutoMovieViewerInspectorScene,
      "holdView" | "frameView"
    >;
    /** The request in force; absent where only the playhead is driven. */
    readonly request?: IAutoMovieCapturePlanRequest;
    /** Index of the request's view the commands change; the first by default. */
    readonly view?: number;
    /** Edit the request. */
    readonly dispatch: (action: IAutoMovieViewerInspectorAction) => void;
  }

  /**
   * One thing the inspector does on a key or a button.
   *
   * Its own commands are `playback.toggle`, `playback.back`, `playback.on`,
   * `playback.start`, `playback.end`, `frame.back`, `frame.on` and
   * `view.frame`.
   */
  export interface ICommand {
    /** Names the command; a host's command with an own id replaces it. */
    readonly id: string;
    /** What it does, for a button's title and the keyboard help. */
    readonly label: string;
    /** Short text of its button; a command without one has no button. */
    readonly symbol?: string;
    /** The keys that run it. */
    readonly keys: readonly ICommandKey[];
    /** Why it is off now, or null; always on by default. */
    readonly refusal?: (context: ICommandContext) => string | null;
    /** Do it. */
    readonly run: (context: ICommandContext) => void;
  }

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

  /**
   * Inputs the host supplies to mount the complete inspector page: everything
   * the component takes, with the page's address in place of the first request
   * and its listener. The page's window gets the playback.
   */
  export interface IPageProps extends Omit<
    IAutoMovieViewerInspectorProps,
    "initialText" | "onRequestChange" | "onPlayback"
  > {
    /** The element the page renders into. */
    root: Element;
    /** Its query initializes the request. */
    location: Pick<Location, "pathname" | "search" | "hash">;
    /** The page history, whose current entry follows the request. */
    history: Pick<History, "replaceState" | "state">;
  }

  /** Inputs the React inspector supplies to mount one subject scene. */
  export interface ISceneProps {
    /** The subject to mount. */
    subject: IAutoMovieRenderDrawSubject;
    /** The subject name used by the request and refusal reports. */
    name: string;
    /** The request drawn first. */
    request: IAutoMovieCapturePlanRequest;
    /** The playhead borrowed for the mount's lifetime. */
    playhead: AutoMovieViewerInspectorPlayhead;
    /** Renderer, frame clock and size supplied by the host. */
    host: IAutoMovieViewerInspectorSceneHost;
    /** Receives facts, labels, errors, refusals and diagnostics. */
    report: IAutoMovieViewerInspectorScene.IReport;
    /** Read one production-relative sound file. */
    readSound?: ((path: string) => Promise<Uint8Array>) | undefined;
    /**
     * Pixels a paused picture is drawn with per side of a pixel shown, a whole
     * number; the delivery's own by default.
     */
    supersample?: number | undefined;
  }

  /** A shell the package writes commands for. */
  export type CommandShell = "posix" | "fish" | "powershell" | "cmd";

  /** A command as a person pastes it. */
  export interface ICommandText {
    /** The command, or null when the shell cannot pass one of its arguments. */
    readonly text: string | null;
    /** Why there is none, or what may be read wrongly; otherwise null. */
    readonly note: string | null;
  }

  /** One way to write the page's capture command. */
  export interface ICaptureCommandOffer {
    /** Names the offer among the others. */
    readonly id: string;
    /** Its text in the list. */
    readonly label: string;
    /** Write the command with the request's options, one argument each. */
    readonly format: (options: readonly string[]) => ICommandText;
  }

  /** Shell and host arguments for formatting a capture command. */
  export interface IFormatCommandProps {
    /** Executable and fixed arguments supplied by the capture host. */
    command?: readonly [string, ...string[]];
    /** Shell syntax for the copied text. Defaults to POSIX. */
    shell?: CommandShell;
  }

  /** Request options and shell-ready command text. */
  export interface IFormatCommandResult {
    /** Request options, one argument each. */
    options: string[];
    /** Command with host and request arguments quoted for the shell. */
    text: string;
  }

  /** Lifetime of the mounted React page. */
  export interface IPageHandle {
    /** Release the React root and scene. */
    unmount(): void;
  }

  /** Stop at a finding witness and dispatch its location edit. */
  export function showFinding(
    props: AutoMovieViewerInspector.IShowFindingRequest,
  ): void {
    return showInspectorFinding(props);
  }

  /** Build the ordered path tree used by the inspector selection panel. */
  export function buildPathTree(
    paths: readonly string[],
  ): IAutoMovieViewerInspectorPathNode[] {
    return buildInspectorPathTree(paths);
  }

  /** Replace the current page history entry when the request changes. */
  export function createAddressWriter(
    props: AutoMovieViewerInspector.IAddressWriterProps,
  ): (text: string) => void {
    return createInspectorAddressWriter(props);
  }

  /** Read sound files over HTTP, each path relative to the base address. */
  export function createSoundReader(
    base: string,
  ): (path: string) => Promise<Uint8Array> {
    return createInspectorSoundReader(base);
  }

  /**
   * Read the newest report of one kind in a panel. The panel is drawn again
   * when that kind changes and for no other.
   */
  export function useReport<T>(
    reports: IAutoMovieViewerInspectorReports,
    kind: IAutoMovieViewerInspectorReports.IKind<T>,
  ): T {
    return useInspectorReport(reports, kind);
  }

  /** The kinds of report the inspector gives for every subject. */
  export function ownReports(): IAutoMovieViewerInspectorReports.IOwn {
    return INSPECTOR_REPORTS;
  }

  /**
   * Use the canvas owner window's frame clock. Mounts that follow one another on
   * one host share its graphics context, and the caller disposes the host after
   * the last of them.
   */
  export function createCanvasHost(
    canvas: HTMLCanvasElement,
  ): IAutoMovieViewerInspectorSceneHost {
    return createInspectorCanvasHost(canvas);
  }

  /** Return the time edit implied when a previously playing playhead stops. */
  export function stopTime(
    playing: boolean,
    snapshot: AutoMovieViewerInspectorPlayhead.ISnapshot,
  ): IAutoMovieViewerInspectorAction.ITime | null {
    return stopInspectorTime(playing, snapshot);
  }

  /** Apply one action to inspector state, preserving refused requests. */
  export function reduceState(
    state: IAutoMovieViewerInspectorState,
    action: IAutoMovieViewerInspectorAction,
  ): IAutoMovieViewerInspectorState {
    return reduceInspectorState(state, action);
  }

  /** Initialize inspector request state from the page's address text. */
  export function createState(
    text: string,
  ): IAutoMovieViewerInspectorState {
    return createInspectorState(text);
  }

  /**
   * Run the command of a key pressed outside the inspector's controls.
   *
   * @param event The press.
   * @param playhead The playhead the commands move.
   * @param fps The subject's frames per second, or null without a subject.
   * @param commands A host's commands, joined to the inspector's own.
   * @param dispatch Receives every action a command dispatches; required when a
   *   command dispatches an action other than `"time"`.
   * @returns Whether a command ran and the second it asked to show.
   * @throws {Error} When two commands answer the same key or a command
   *   dispatches a non-time action without `dispatch`.
   */
  export function handleKey(
    event: AutoMovieViewerInspector.IHandleKeyEvent,
    playhead: AutoMovieViewerInspectorPlayhead,
    fps: number | null,
    commands?: readonly AutoMovieViewerInspector.ICommand[],
    dispatch?: (action: IAutoMovieViewerInspectorAction) => void,
  ): AutoMovieViewerInspector.IHandleKeyResult {
    return handleInspectorKey(event, playhead, fps, commands, dispatch);
  }
  /** Format an inspection request as readable address query text. */
  export function formatAddress(
    request: IAutoMovieCapturePlanRequest,
  ): string {
    return AutoMovieRenderCapture.formatPlanAddress(request);
  }

  /** Read address query text through the capture request grammar. */
  export function readAddress(
    text: string,
  ): IAutoMovieCapturePlanRequest {
    return readInspectorAddress(text);
  }

  /** Format request options and an optional host command for the selected shell. */
  export function formatCommand(
    request: IAutoMovieCapturePlanRequest,
    props: IFormatCommandProps | undefined = undefined,
  ): IFormatCommandResult {
    return formatInspectorCommand(request, props);
  }

  /**
   * Offer a capture command in the syntax of every shell the package knows,
   * the given one first.
   */
  export function offerCommand(
    command: readonly [string, ...string[]],
    first?: CommandShell,
  ): ICaptureCommandOffer[] {
    return offerShellCommand(command, first);
  }

  /** Mount the inspector with one React root. */
  export function mountPage(props: IPageProps): IPageHandle {
    return mountInspectorPage(props);
  }

  /** Mount one scene and own its frame scheduling, inspection and renderer. */
  export function mountScene(
    props: AutoMovieViewerInspector.ISceneProps,
  ): IAutoMovieViewerInspectorScene {
    return mountInspectorScene(props);
  }
}
