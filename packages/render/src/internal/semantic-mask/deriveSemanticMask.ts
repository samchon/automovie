import type {
  IAutoMovieRenderContent,
  IAutoMovieResult,
  IAutoMovieSemanticMask,
  IAutoMovieSemanticMaskEntry,
  IAutoMovieSemanticMaskError,
} from "@automovie/interface";

import type { IClaim } from "./IClaim";
import { SEMANTIC_MASK_PROTOCOL } from "./SEMANTIC_MASK_PROTOCOL";
import { SEMANTIC_MASK_VERSION } from "./SEMANTIC_MASK_VERSION";
import { admitSemanticMaskCapacity } from "./admitSemanticMaskCapacity";
import { allocate } from "./allocate";
import { collectClaims } from "./collectClaims";
import { collectSlotClaims } from "./collectSlotClaims";
import { digestSemanticMask } from "./digestSemanticMask";

export function deriveSemanticMask(
  subject: IAutoMovieRenderContent,
): IAutoMovieResult<IAutoMovieSemanticMask, IAutoMovieSemanticMaskError, null> {
  const claims: IClaim[] = collectClaims(subject);
  // Two claimants of one semantic id would take two colours under one name, and
  // every reverse lookup of that name would answer with whichever entry the
  // index happened to keep. A mask that cannot say which thing a colour meant
  // is not evidence, so the ambiguity is refused where it is created.
  const claimed: Set<string> = new Set<string>();
  function duplicate(id: string): ReturnType<typeof deriveSemanticMask> {
    return {
      success: false,
      value: null,
      errors: [
        {
          domain: "semantic-mask",
          kind: "duplicate-identity",
          severity: "error",
          path: "$input",
          value: id,
          semanticId: id,
          expected: "One semantic claim per stable identity.",
          reason: `The semantic mask has two claimants of "${id}".`,
          fix: "Give each claimant a distinct authored identity.",
        },
      ],
    };
  }
  for (const { id } of claims) {
    if (claimed.has(id)) return duplicate(id);
    claimed.add(id);
  }
  const capacity = admitSemanticMaskCapacity(
    (subject.populations ?? []).reduce(
      (sum, { count, heroes }): number => sum + count - heroes.length,
      claims.length,
    ),
  );
  if (!capacity.success) return capacity;
  // Admit the population size before expanding it. Its slots share the
  // identity space of all previously collected drawables.
  for (const slot of collectSlotClaims(subject)) {
    if (claimed.has(slot.id)) return duplicate(slot.id);
    claimed.add(slot.id);
    claims.push(slot);
  }
  const entries: IAutoMovieSemanticMaskEntry[] = allocate(claims);
  const payload: Omit<IAutoMovieSemanticMask, "digest"> = {
    version: SEMANTIC_MASK_VERSION as IAutoMovieSemanticMask["version"],
    protocol: SEMANTIC_MASK_PROTOCOL as IAutoMovieSemanticMask["protocol"],
    background: "#000000",
    entries,
    unaddressed: [],
  };
  return {
    success: true,
    value: { ...payload, digest: digestSemanticMask(payload) },
  };
}
