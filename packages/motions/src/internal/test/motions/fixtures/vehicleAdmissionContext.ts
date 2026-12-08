import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEntryState,
} from "@automovie/interface";

/** A seated entry for checking refusals before an action reads geometry. */
export function vehicleAdmissionContext<Params extends object>(
  params: Params,
  holds: IAutoMovieMotionHumanEntryState["holds"] = {},
): IAutoMovieMotionHumanActionContext<Params> {
  return {
    subject: "operator",
    params,
    offset: 0,
    entry: {
      time: 0,
      base: { kind: "seated" },
      supports: [],
      holds,
      uses: {},
      acceleration: { x: 0, y: 0, z: 0 },
      get pose(): never {
        return absent();
      },
      get posture(): never {
        return absent();
      },
      get velocity(): never {
        return absent();
      },
      get feet(): never {
        return absent();
      },
    },
    get body(): never {
      return absent();
    },
    get skill(): never {
      return absent();
    },
    prepareAim: absent,
    action: absent,
    performer: absent,
    prop: absent,
    meeting: absent,
    cue: absent,
    obstacles: absent,
    random: absent,
    series: absent,
  };
}

function absent(): never {
  throw new Error("The vehicle admission fixture supplies only entry state");
}
