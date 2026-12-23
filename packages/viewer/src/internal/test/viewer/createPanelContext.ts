import type { IAutoMovieViewerInspectorPanel } from "../../../inspector/IAutoMovieViewerInspectorPanel";
import { AutoMovieViewerInspectorPlayhead } from "../../../inspector/AutoMovieViewerInspectorPlayhead";
import type { IAutoMovieViewerInspectorReports } from "../../../inspector/IAutoMovieViewerInspectorReports";
import { readInspectorAddress } from "../../inspection/readInspectorAddress";

/** What a panel works with before any subject is ready. */
export function createPanelContext(
  reports: IAutoMovieViewerInspectorReports,
  request: string = "",
  facts: IAutoMovieViewerInspectorPanel.IContext["facts"] = null,
): IAutoMovieViewerInspectorPanel.IContext {
  return {
    playhead: new AutoMovieViewerInspectorPlayhead(),
    fps: null,
    dispatch: (): void => {},
    request: readInspectorAddress(request),
    view: 0,
    chooseView: (): void => {},
    facts,
    reports,
    commands: [],
    captureOffers: [],
    witnesses: true,
    showWitnesses: (): void => {},
    refines: true,
    refine: (): void => {},
  };
}
