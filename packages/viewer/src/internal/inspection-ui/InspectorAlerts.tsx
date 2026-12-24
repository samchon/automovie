import type { JSX } from "react";

import type { IAutoMovieViewerInspectorReports } from "../../inspector/IAutoMovieViewerInspectorReports";
import { INSPECTOR_REPORTS } from "../inspection/INSPECTOR_REPORTS";
import { useInspectorReport } from "./useInspectorReport";

/** Each thing that went wrong, said once. */
export function InspectorAlerts(props: IInspectorAlertsProps): JSX.Element {
  const failure: string | null = useInspectorReport(
    props.reports,
    INSPECTOR_REPORTS.error,
  );
  const messages: Set<string> = new Set(
    [props.unnamed, failure, props.refusal].filter(
      (message: string | null): message is string => message !== null,
    ),
  );
  return (
    <>
      {[...messages].map(
        (message: string): JSX.Element => (
          <p key={message} role="alert" className="am-error">
            {message}
          </p>
        ),
      )}
    </>
  );
}

interface IInspectorAlertsProps {
  /** The subject's reports, whose error is why the picture was not drawn. */
  readonly reports: IAutoMovieViewerInspectorReports;

  /** Why the request names no subject, or null. */
  readonly unnamed: string | null;

  /** Why the last edit was refused, or null. */
  readonly refusal: string | null;
}
