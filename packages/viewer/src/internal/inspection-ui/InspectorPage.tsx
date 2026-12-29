import type {
  IAutoMovieCapturePlanRequest,
  IAutoMoviePlayback,
} from "@automovie/interface";
import {
  AutoMovieRenderCapture,
  AutoMovieRenderDraw,
  type IAutoMovieRenderDrawSubject,
} from "@automovie/render";
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type JSX,
  type KeyboardEvent,
  type RefObject,
} from "react";

import type { AutoMovieViewerInspector } from "../../inspector/AutoMovieViewerInspector";
import { AutoMovieViewerInspectorPlayhead } from "../../inspector/AutoMovieViewerInspectorPlayhead";
import type { IAutoMovieViewerInspectorPanel } from "../../inspector/IAutoMovieViewerInspectorPanel";
import type { IAutoMovieViewerInspectorProps } from "../../inspector/IAutoMovieViewerInspectorProps";
import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IAutoMovieViewerInspectorSceneHost } from "../../inspector/IAutoMovieViewerInspectorSceneHost";
import type { IInspectorReportStore } from "../inspection/IInspectorReportStore";
import { INSPECTOR_REPORTS } from "../inspection/INSPECTOR_REPORTS";
import { UNDRAWN_INSPECTOR_VIEW } from "../inspection/UNDRAWN_INSPECTOR_VIEW";
import { createInspectorReport } from "../inspection/createInspectorReport";
import { createInspectorReportStore } from "../inspection/createInspectorReportStore";
import { createInspectorState } from "../inspection/createInspectorState";
import { messageOfInspectorError } from "../inspection/messageOfInspectorError";
import { mountInspectorScene } from "../inspection/mountInspectorScene";
import { reduceInspectorState } from "../inspection/reduceInspectorState";
import { releaseInspectorSteps } from "../inspection/releaseInspectorSteps";
import { readCommandOffers } from "../shell/readCommandOffers";
import { InspectorAlerts } from "./InspectorAlerts";
import { InspectorDiagnosticStatus } from "./InspectorDiagnosticStatus";
import { InspectorPicture } from "./InspectorPicture";
import { InspectorPictureNotes } from "./InspectorPictureNotes";
import { InspectorSection } from "./InspectorSection";
import { InspectorSoundSwitch } from "./InspectorSoundSwitch";
import { InspectorSubjectField } from "./InspectorSubjectField";
import { PREVIEW_RATES } from "./PREVIEW_RATES";
import { adoptInspectorStyle } from "./adoptInspectorStyle";
import { createInspectorCanvasHost } from "./createInspectorCanvasHost";
import { createInspectorPlayback } from "./createInspectorPlayback";
import { joinInspectorCommands } from "./joinInspectorCommands";
import { joinInspectorPanels } from "./joinInspectorPanels";
import { measureInspectorPage } from "./measureInspectorPage";
import { InspectorTimePanel } from "./panels/InspectorTimePanel";
import { runInspectorKey } from "./runInspectorKey";
import { useInspectorReport } from "./useInspectorReport";

/**
 * Keep one mounted scene, the request and the page's panels together.
 *
 * The scene writes its reports into a store that knows no kind, and each part
 * of the page follows the kinds it shows. The page itself follows only what is
 * known of the subject, so a playing frame does not draw it again.
 */
export function InspectorPage(
  props: IAutoMovieViewerInspectorProps,
): JSX.Element {
  const [state, dispatch] = useReducer(
    reduceInspectorState,
    props.initialText,
    createInspectorState,
  );
  const [playhead] = useState<AutoMovieViewerInspectorPlayhead>(
    (): AutoMovieViewerInspectorPlayhead =>
      new AutoMovieViewerInspectorPlayhead(),
  );
  const [reports] = useState<IInspectorReportStore>(createInspectorReportStore);
  const facts: IAutoMovieViewerInspectorScene.IFacts | null =
    useInspectorReport(reports, INSPECTOR_REPORTS.facts);
  const [witnesses, showWitnesses] = useState<boolean>(true);
  const [refines, refine] = useState<boolean>(true);
  const [chosenView, chooseView] = useState<number>(0);
  // The wish outlives the subject; what the sound does belongs to the mount.
  const [audible, setAudible] = useState<boolean>(false);
  const {
    readSound,
    supersample,
    captureCommand,
    onRequestChange,
  }: typeof props = props;
  const captureOffers: readonly AutoMovieViewerInspector.ICaptureCommandOffer[] =
    useMemo(
      (): readonly AutoMovieViewerInspector.ICaptureCommandOffer[] =>
        readCommandOffers(captureCommand),
      [captureCommand],
    );
  const [commands] = useState<AutoMovieViewerInspector.ICommand[]>(
    (): AutoMovieViewerInspector.ICommand[] =>
      joinInspectorCommands(props.commands),
  );
  const panels: readonly IAutoMovieViewerInspectorPanel[] = useMemo(
    (): readonly IAutoMovieViewerInspectorPanel[] =>
      joinInspectorPanels(props.panels),
    [props.panels],
  );
  const root: RefObject<HTMLDivElement | null> = useRef<HTMLDivElement>(null);
  const canvas: RefObject<HTMLCanvasElement | null> =
    useRef<HTMLCanvasElement>(null);
  const scene: RefObject<IAutoMovieViewerInspectorScene | null> =
    useRef<IAutoMovieViewerInspectorScene>(null);
  // The subjects shown one after another share the graphics context of one host.
  const host: RefObject<IAutoMovieViewerInspectorSceneHost | null> =
    useRef<IAutoMovieViewerInspectorSceneHost>(null);
  useLayoutEffect(
    (): (() => void) | undefined =>
      root.current === null ? undefined : adoptInspectorStyle(root.current),
    [],
  );
  const [playback] = useState<IAutoMoviePlayback>(
    (): IAutoMoviePlayback =>
      createInspectorPlayback({
        playhead,
        reports,
        seek: (seconds: number): void => {
          playhead.seek(seconds);
          dispatch({ type: "time", seconds: playhead.getSnapshot().seconds });
        },
        // The canvas is on the page as long as the inspector.
        page: (): ReturnType<typeof measureInspectorPage> =>
          measureInspectorPage(canvas.current!),
      }),
  );
  const { onPlayback }: typeof props = props;
  useEffect((): void => {
    onPlayback?.(playback);
    // The host takes it once.
  }, []);

  // A subject the request cannot name is shown as an error, with the subject choice still offered.
  const names: string[] = Object.keys(props.subjects);
  let name: string | null = null;
  let unnamed: string | null = null;
  try {
    name = AutoMovieRenderDraw.selectAutoMovieDrawSubject(
      names,
      state.request.subject,
    );
  } catch (error) {
    unnamed = messageOfInspectorError(error);
  }

  // The scene lives as long as its subject; the effect reruns only then, so the request it captures is the one in force at mount.
  const { request }: typeof state = state;
  const view: number = Math.min(chosenView, request.views.length - 1);
  const subject: IAutoMovieRenderDrawSubject | null =
    name === null ? null : props.subjects[name]!;
  useEffect((): (() => void) | undefined => {
    if (canvas.current === null || subject === null || name === null)
      return undefined;
    const mounted: IAutoMovieViewerInspectorScene = mountInspectorScene({
      subject,
      name,
      request,
      playhead,
      host: (host.current ??= createInspectorCanvasHost(canvas.current)),
      readSound,
      supersample,
      report: createInspectorReport({
        store: reports,
        // A sound that failed is off, and turning it on tries again.
        silenced: (): void => setAudible(false),
        refused: (
          drawn: IAutoMovieCapturePlanRequest,
          message: string,
        ): void =>
          dispatch({ type: "restore", request: drawn, error: message }),
      }),
    });
    scene.current = mounted;
    return (): void => {
      scene.current = null;
      releaseInspectorSteps([
        (): void => mounted.dispose(),
        // Nothing the ended mount reported describes the next subject.
        (): void => reports.clear(),
      ]);
    };
  }, [subject, name, playhead, reports, readSound, supersample]);

  // Declared after the mount, so the last mount ends before its host.
  useEffect(
    (): (() => void) => (): void => {
      const activeHost: IAutoMovieViewerInspectorSceneHost | null =
        host.current;
      host.current = null;
      activeHost?.dispose?.();
    },
    [],
  );

  // Witness visibility is a display choice the mount reads on its next frame.
  useEffect((): void => {
    scene.current?.overlay(witnesses);
  }, [witnesses, subject, readSound, supersample]);

  useEffect((): void => {
    scene.current?.refine(refines);
  }, [refines, subject, readSound, supersample]);

  // The first turn opens the audio device, which a browser allows once the
  // person has used the page, as the switch does.
  useEffect((): void => {
    scene.current?.sound(audible);
  }, [audible, subject, readSound, supersample]);

  // Every request reaches the scene and the page's address.
  useEffect((): void => {
    scene.current?.apply(request);
    onRequestChange?.(AutoMovieRenderCapture.formatPlanAddress(request));
  }, [request, onRequestChange]);

  const context: IAutoMovieViewerInspectorPanel.IContext = useMemo(
    (): IAutoMovieViewerInspectorPanel.IContext => ({
      playhead,
      fps: facts?.fps ?? null,
      ...(facts === null
        ? {}
        : {
            cameras: {
              holdView: (
                text?: string,
              ): IAutoMovieViewerInspectorScene.IViewResult =>
                scene.current?.holdView(text) ?? UNDRAWN_INSPECTOR_VIEW,
              frameView: (
                text?: string,
              ): IAutoMovieViewerInspectorScene.IViewResult =>
                scene.current?.frameView(text) ?? UNDRAWN_INSPECTOR_VIEW,
            },
          }),
      dispatch,
      request,
      view,
      chooseView,
      facts,
      reports,
      commands,
      captureOffers,
      witnesses,
      showWitnesses,
      refines,
      refine,
    }),
    [
      playhead,
      facts,
      request,
      view,
      reports,
      commands,
      captureOffers,
      witnesses,
      refines,
    ],
  );

  // The commands' keys, while focus is in the inspector; a press that a
  // control or the page answers itself stays with it.
  function keys(event: KeyboardEvent<HTMLDivElement>): void {
    const ran: boolean = runInspectorKey(
      {
        key: event.key,
        ctrlKey: event.ctrlKey,
        metaKey: event.metaKey,
        altKey: event.altKey,
        shiftKey: event.shiftKey,
        defaultPrevented: event.defaultPrevented,
        isComposing: event.nativeEvent.isComposing,
        // The key goes to the focused element, which is the event's target.
        target: event.currentTarget.ownerDocument.activeElement,
        root: event.currentTarget,
      },
      commands,
      context,
    );
    if (ran) event.preventDefault();
  }

  return (
    <div ref={root} className="automovie-inspector" onKeyDown={keys}>
      <div className="am-layout">
        <div>
          <InspectorPicture
            canvas={canvas}
            context={context}
            expected={subject !== null}
          />
          <InspectorPictureNotes reports={reports} request={request} />
          {witnesses ? (
            <InspectorDiagnosticStatus reports={reports} fps={context.fps} />
          ) : null}
          <InspectorTimePanel
            context={context}
            rates={props.rates ?? PREVIEW_RATES}
          >
            {facts?.sound === true ? (
              <InspectorSoundSwitch reports={reports} turn={setAudible} />
            ) : null}
          </InspectorTimePanel>
          <InspectorAlerts
            reports={reports}
            unnamed={unnamed}
            refusal={state.error}
          />
        </div>
        <div className="am-side">
          <InspectorSubjectField
            names={names}
            chosen={request.subject ?? ""}
            dispatch={dispatch}
          />
          {panels.map(
            (panel: IAutoMovieViewerInspectorPanel): JSX.Element => (
              <InspectorSection
                key={panel.id}
                panel={panel}
                context={context}
              />
            ),
          )}
        </div>
      </div>
    </div>
  );
}
