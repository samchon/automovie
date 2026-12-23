import {
  memo,
  useState,
  type JSX,
  type NamedExoticComponent,
  type SyntheticEvent,
} from "react";

import type { IAutoMovieViewerInspectorPanel } from "../../inspector/IAutoMovieViewerInspectorPanel";
import { InspectorPanelBoundary } from "./InspectorPanelBoundary";
import type { IInspectorHeading } from "./readInspectorHeading";
import { useInspectorHeading } from "./useInspectorHeading";

/**
 * One panel as a collapsible section: its title with its note, over its
 * content. The panel says whether it is open until the person opens or closes
 * it, and from then on the person's choice stays, also while the panel does not
 * apply.
 */
export const InspectorSection: NamedExoticComponent<IInspectorSectionProps> =
  memo(function InspectorSection(
    props: IInspectorSectionProps,
  ): JSX.Element | null {
    const { panel, context }: IInspectorSectionProps = props;
    const [chosen, choose] = useState<boolean | null>(null);
    const heading: IInspectorHeading = useInspectorHeading(panel, context);
    if (!heading.applies) return null;
    const open: boolean = chosen ?? heading.open;
    return (
      <details
        className="am-section"
        open={open}
        onToggle={(event: SyntheticEvent<HTMLDetailsElement>): void => {
          // The panel's own opening arrives here too and is no choice.
          if (event.currentTarget.open !== open)
            choose(event.currentTarget.open);
        }}
      >
        <summary>
          {panel.title}
          {heading.note === null ? null : (
            <span className="am-muted">: {heading.note}</span>
          )}
        </summary>
        <div>
          {heading.error === null ? (
            <InspectorPanelBoundary title={panel.title}>
              <panel.Component context={context} />
            </InspectorPanelBoundary>
          ) : (
            <p role="alert" className="am-error">
              The panel “{panel.title}” failed: {heading.error}
            </p>
          )}
        </div>
      </details>
    );
  });

interface IInspectorSectionProps {
  /** The panel shown. */
  readonly panel: IAutoMovieViewerInspectorPanel;

  /** What it works with. */
  readonly context: IAutoMovieViewerInspectorPanel.IContext;
}
