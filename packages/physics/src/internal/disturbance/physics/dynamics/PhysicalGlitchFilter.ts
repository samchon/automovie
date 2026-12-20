/** Types used by the disturbance solver. */
export namespace PhysicalGlitchFilter {

  /** A glitch-filtered boolean. */
  export interface IState {
    /** The filtered value. */
    value: boolean;

    /** How many successive updates the input has differed from the value. */
    count: number;
  }


  /** Inputs for one controller update. */
  export interface IInput {
    /** Previous controller state. */
    state: Readonly<PhysicalGlitchFilter.IState>;
    /** The new unfiltered Boolean input. */
    value: boolean;
    /** Required consecutive observations. */
    window: number;
  }
}
