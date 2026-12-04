import type { IAutoMovieRenderDrawActivity } from "./IAutoMovieRenderDrawActivity";
import type { IAutoMovieRenderDrawPage } from "./IAutoMovieRenderDrawPage";
import type { IAutoMovieRenderDrawProps } from "./IAutoMovieRenderDrawProps";

export { AutoMovieRenderDrawSession } from "../internal/draw-session/AutoMovieRenderDrawSession";

declare module "../internal/draw-session/AutoMovieRenderDrawSession" {
  namespace AutoMovieRenderDrawSession {
    /** The page and browser operations needed to open a draw session. */
    export interface IOpenProps {
      /** A fresh page. The caller retains it until `open` resolves. */
      page: IAutoMovieRenderDrawPage;

      /** Address of the page that installs the draw function. */
      url: string;

      /** Subject selection and data given to the page. */
      props: IAutoMovieRenderDrawProps;

      /** The host's selected backend and browser description. */
      backend: string;

      /** Per-call budget in milliseconds. */
      timeout: number;

      /** Receive requests and acknowledged completions during the session. */
      observe?: (activity: IAutoMovieRenderDrawActivity) => void;
    }
  }
}
