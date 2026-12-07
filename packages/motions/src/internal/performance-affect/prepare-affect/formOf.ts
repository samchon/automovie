import type { IAutoMovieMotionHumanAffect } from "@automovie/interface";

import type { IDisplayForm } from "./IDisplayForm";
import { GASP_RISE } from "./GASP_RISE";
import { SNEEZE_BUILD } from "./SNEEZE_BUILD";
import { SNEEZE_BURST } from "./SNEEZE_BURST";
import { cough } from "./cough";
import { gasp } from "./gasp";
import { laugh } from "./laugh";
import { shiver } from "./shiver";
import { sigh } from "./sigh";
import { sneeze } from "./sneeze";
import { sob } from "./sob";
import { weep } from "./weep";
import { yawn } from "./yawn";

/**
 * A display's own length, the length it must exceed to fit, seconds, and its
 * pulses.
 */
export function formOf(kind: IAutoMovieMotionHumanAffect.Kind): IDisplayForm {
  switch (kind) {
    case "laugh":
      return { length: 1.5, least: 0, pulses: laugh };
    case "sigh":
      return { length: 3.5, least: 0, pulses: sigh };
    case "yawn":
      return { length: 6, least: 0, pulses: yawn };
    case "cough":
      return { length: 1.7, least: 0, pulses: cough };
    case "sneeze":
      return {
        length: 2,
        least: SNEEZE_BURST / (1 - SNEEZE_BUILD),
        pulses: sneeze,
      };
    case "shiver":
      return { length: 2, least: 0, pulses: shiver };
    case "sob":
      return { length: 4, least: 0, pulses: sob };
    case "weep":
      return { length: 6, least: 0, pulses: weep };
    case "gasp":
      return { length: 1.5, least: GASP_RISE, pulses: gasp };
  }
}
