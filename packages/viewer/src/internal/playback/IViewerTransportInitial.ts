import type { AutoMovieViewerTransport } from "../../transport/AutoMovieViewerTransport";
import type { IViewerTransportState } from "./IViewerTransportState";

/** The detached review bounds and state created for one transport. */
export interface IViewerTransportInitial {
  available: Readonly<AutoMovieViewerTransport.IRange>;
  seconds: number;
  interval: AutoMovieViewerTransport.IRange;
  state: IViewerTransportState;
}
