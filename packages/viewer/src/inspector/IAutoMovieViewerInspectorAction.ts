import type {
  AutoMovieInspectionShade,
  IAutoMovieCapturePlanRequest,
} from "@automovie/interface";

import type { IAutoMovieViewerInspectorEdit } from "./IAutoMovieViewerInspectorEdit";

/**
 * Edit an inspector request.
 *
 * `edit` changes any field of the request. The other edits are names for
 * common ones. New requests use the capture grammar, which identifies the
 * refused key.
 */
export type IAutoMovieViewerInspectorAction =
  | IAutoMovieViewerInspectorAction.IEdit
  | IAutoMovieViewerInspectorAction.IToggle
  | IAutoMovieViewerInspectorAction.IColor
  | IAutoMovieViewerInspectorAction.IShade
  | IAutoMovieViewerInspectorAction.ISwitch
  | IAutoMovieViewerInspectorAction.IView
  | IAutoMovieViewerInspectorAction.ITime
  | IAutoMovieViewerInspectorAction.ILocate
  | IAutoMovieViewerInspectorAction.ISubject
  | IAutoMovieViewerInspectorAction.IText
  | IAutoMovieViewerInspectorAction.IRestore
  | IAutoMovieViewerInspectorAction.IRefuse;

/** The inspector request edits. */
export namespace IAutoMovieViewerInspectorAction {
  /** Change fields of the request together, all or none. */
  export interface IEdit {
    /** Discriminates typed edits. */
    type: "edit";

    /** The changes in order. */
    edits: readonly IAutoMovieViewerInspectorEdit[];
  }

  /** Keep the request and say why an edit could not be made. */
  export interface IRefuse {
    /** Discriminates a refusal. */
    type: "refuse";

    /** Why nothing changed. */
    error: string;
  }

  /** Add a pattern to, or remove it from, one of the request's pattern lists. */
  export interface IToggle {
    /** `select` edits the `parts` request key. */
    type: "select" | "hide" | "label" | "marks";

    /** A path pattern, or a kind pattern for `marks`. */
    pattern: string;

    /** True puts the pattern in the list, false takes it out. */
    on: boolean;
  }

  /** Set or remove one colour override for a pattern. */
  export interface IColor {
    /** Discriminates a colour override. */
    type: "color";

    /** The path pattern the colour applies to. */
    pattern: string;

    /** sRGB hex colour, such as `0xff3b30`, or null to remove the override. */
    color: number | null;
  }

  /** Select a shade and clear the pass selection. */
  export interface IShade {
    /** Discriminates a shade selection. */
    type: "shade";

    /** The shade to draw. */
    shade: AutoMovieInspectionShade;
  }

  /** Turn one of the request's switches on or off. */
  export interface ISwitch {
    /** Discriminates a switch edit. */
    type: "switch";

    /**
     * `surface` draws the surfaces; `xray` draws marks over the surfaces that
     * would hide them.
     */
    key: "surface" | "xray";

    /** True turns the switch on, false turns it off. */
    on: boolean;
  }

  /** Draw through one view. */
  export interface IView {
    /** Discriminates a view selection. */
    type: "view";

    /** A view text such as `film`, `front@ortho` or `0,1.6,4:0,1,0`. */
    view: string;
  }

  /** Replace range or cue sampling with one displayed second. */
  export interface ITime {
    /** Discriminates a fixed time. */
    type: "time";

    /** Subject second, zero or more. */
    seconds: number;
  }

  /** Fix the time as in `ITime` and replace the labels with the finding's paths. */
  export interface ILocate {
    /** Discriminates a finding location. */
    type: "locate";

    /** Subject second of the finding's witness, zero or more. */
    seconds: number;

    /** Paths to label on the displayed subject. */
    label: string[];
  }

  /** Inspect another subject. */
  export interface ISubject {
    /** Discriminates a subject change. */
    type: "subject";

    /** The subject's name, or null for the only subject. */
    name: string | null;
  }

  /** Replace the request from address or command text. */
  export interface IText {
    /** Discriminates a text replacement. */
    type: "text";

    /** Address query or capture command text. */
    text: string;
  }

  /** Restore the request the scene still draws after refusing an edit. */
  export interface IRestore {
    /** Discriminates a restore. */
    type: "restore";

    /** The request the scene draws. */
    request: IAutoMovieCapturePlanRequest;

    /** Why the newer request was refused. */
    error: string;
  }
}
