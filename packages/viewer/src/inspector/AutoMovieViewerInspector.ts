import type {
  IAutoMovieCapturePlanRequest,
  IAutoMovieInspectionDiagnostics,
} from "@automovie/interface";
import { type IAutoMovieRenderDrawSubject } from "@automovie/render";

import { createInspectorCanvasHost } from "../internal/inspection-ui/createInspectorCanvasHost";
import { handleInspectorKey } from "../internal/inspection-ui/handleInspectorKey";
import { mountInspectorPage } from "../internal/inspection-ui/mountInspectorPage";
import { buildInspectorPathTree } from "../internal/inspection/buildInspectorPathTree";
import { createInspectorAddressWriter } from "../internal/inspection/createInspectorAddressWriter";
import { createInspectorState } from "../internal/inspection/createInspectorState";
import { formatInspectorAddress } from "../internal/inspection/formatInspectorAddress";
import { formatInspectorCommand } from "../internal/inspection/formatInspectorCommand";
import { mountInspectorScene } from "../internal/inspection/mountInspectorScene";
import { readInspectorAddress } from "../internal/inspection/readInspectorAddress";
import { reduceInspectorState } from "../internal/inspection/reduceInspectorState";
import { showInspectorFinding } from "../internal/inspection/showInspectorFinding";
import { stopInspectorTime } from "../internal/inspection/stopInspectorTime";
import type { AutoMovieViewerInspectorPlayhead } from "./AutoMovieViewerInspectorPlayhead";
import type { IAutoMovieViewerInspectorAction } from "./IAutoMovieViewerInspectorAction";
import type { IAutoMovieViewerInspectorPathNode } from "./IAutoMovieViewerInspectorPathNode";
import type { IAutoMovieViewerInspectorProps } from "./IAutoMovieViewerInspectorProps";
import type { IAutoMovieViewerInspectorScene } from "./IAutoMovieViewerInspectorScene";
import type { IAutoMovieViewerInspectorSceneHost } from "./IAutoMovieViewerInspectorSceneHost";
import type { IAutoMovieViewerInspectorState } from "./IAutoMovieViewerInspectorState";

/** Mount the inspector and apply its request edits. */
export namespace AutoMovieViewerInspector {
  /** Witness and drawn paths used to create a request edit for a finding. */
  export interface IFindingLocationRequest {
    /** The inspection observation whose witness should be shown. */
    observation: IAutoMovieInspectionDiagnostics.IObservation;
    /** The identity paths drawn by the mounted subject. */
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
   * Host keyboard state for playback shortcuts.
   *
   * Control, Meta and Alt leave the shortcut to the page.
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
    /** Use null for a non-element target. */
    target: IHandleKeyEventTarget | null;
  }

  /** The target object of {@link IHandleKeyEvent}. */
  export type IHandleKeyEventTarget = {
    /**
     * Find the nearest matching ancestor or self, as `Element.closest`. A key
     * whose target is inside a field, button or other control stays with the
     * page.
     */
    closest(selectors: string): unknown;
  };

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
    /** Keep each uniquely named subject's identity stable. */
    subjects: Readonly<Record<string, IAutoMovieRenderDrawSubject>>;
    /** Its query initializes the request. */
    location: Pick<Location, "pathname" | "search" | "hash">;
    /** The page history, whose current entry follows the request. */
    history: Pick<History, "replaceState" | "state">;
    /**
     * Executable and fixed arguments for capture from the host's working
     * directory. Omit when the host only offers an address.
     */
    captureCommand?: IAutoMovieViewerInspectorProps["captureCommand"];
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

  /** Use the canvas owner window's frame clock. */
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

  /** Handle playback shortcuts outside interactive controls and browser modifiers. */
  export function handleKey(
    event: AutoMovieViewerInspector.IHandleKeyEvent,
    playhead: AutoMovieViewerInspectorPlayhead,
    fps: number | null,
  ): AutoMovieViewerInspector.IHandleKeyResult {
    return handleInspectorKey(event, playhead, fps);
  }
  /** Format an inspection request as readable address query text. */
  export function formatAddress(
    request: IAutoMovieCapturePlanRequest,
  ): string {
    return formatInspectorAddress(request);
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
