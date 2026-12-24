import { Component, type JSX, type ReactNode } from "react";

import { messageOfInspectorError } from "../inspection/messageOfInspectorError";

/** Keep a panel that throws from the rest of the page, and offer to try it again. */
export class InspectorPanelBoundary extends Component<
  IInspectorPanelBoundaryProps,
  IInspectorPanelBoundaryState
> {
  /** Nothing failed yet. */
  public override readonly state: IInspectorPanelBoundaryState = {
    error: null,
  };

  /** Keep what the panel threw. */
  public static getDerivedStateFromError(
    error: unknown,
  ): IInspectorPanelBoundaryState {
    return { error: messageOfInspectorError(error) };
  }

  /** Draw the panel, or its error. */
  public override render(): ReactNode {
    const { error }: IInspectorPanelBoundaryState = this.state;
    if (error === null) return this.props.children;
    const again: JSX.Element = (
      <button
        type="button"
        onClick={(): void => this.setState({ error: null })}
      >
        Try again
      </button>
    );
    return (
      <div role="alert">
        <p className="am-error">
          The panel “{this.props.title}” failed: {error}
        </p>
        {again}
      </div>
    );
  }
}

interface IInspectorPanelBoundaryProps {
  /** The panel's title. */
  readonly title: string;

  /** The panel's content. */
  readonly children: ReactNode;
}

interface IInspectorPanelBoundaryState {
  /** What the panel threw, or null. */
  readonly error: string | null;
}
