/** Ordered requests. Every independent control opens its own compiler. */
export function sessionRequests(scene: string): sessionRequests.IBatch[] {
  const limb = scene === "limb" || scene === "limb-return";
  const dog = scene === "dog";
  const edits = scene === "person-return" ? [1.01] : scene === "limb-return" ? [0.16] :
    scene === "person" ? [1.01, 1.02, 1.03, 1.04, 1.05] :
    scene === "limb" ? [0.15, 0.17, 0.16, 0.151, 0.171, 0.161, 0.152, 0.172] :
    dog ? [0.05] : [];
  const changes: sessionRequests.IRequest[] = edits.map((value, i) => ({
    label: (scene === "limb" && i < 3 ? "warmup-" : "edit-") + value,
    value,
  }));
  const history: sessionRequests.IRequest[] = [
    { label: "cold", value: "a" }, { label: "repeat", value: "a" },
    ...changes, { label: "undo", value: "a" }, { label: "missing", value: "missing" },
    { label: "return", value: "a" },
  ];
  const batches: sessionRequests.IBatch[] = [];
  const fresh = (label: string, value: sessionRequests.Value): void => {
    batches.push({ state: "cold", requests: [{ label, value }] });
  };
  if (limb || dog) {
    const choices: sessionRequests.Value[] = limb ? ["first", "other", "detached", "moved"] : [];
    fresh("fresh-a", "a");
    for (const [i, value] of edits.entries()) fresh(i ? "fresh-" + value : "fresh-b", value);
    fresh("fresh-missing", "missing");
    for (const value of choices) fresh("fresh-" + value, value);
    for (const prefix of ["", "replacement-"]) {
      const core: sessionRequests.IRequest[] = [
        { label: "start-a", value: "a" }, { label: "warm-a", value: "a" },
        { label: "a-to-b", value: edits[0]! }, { label: "b-to-a", value: "a" },
        ...choices.map(value => ({ label: "source-" + value, value })),
        { label: "failed-edit", value: "missing" }, { label: "recovery", value: "a" },
      ];
      batches.push({ state: "cold", requests: core.map(one => ({ ...one, label: prefix + one.label })) });
      fresh(prefix + "fresh-again", "a");
    }
  }
  batches.push({ state: "cold", requests: history });
  if (limb) {
    batches.push({ state: "declared", requests: [{ label: "unpublished", value: "unpublished" }] });
    batches.push({ state: "evicted", requests: [
      { label: "evict", value: "a" }, { label: "after-eviction", value: "a" },
    ] });
    batches.push(
      { state: "declared", requests: [{ label: "declared-a", value: "a" }] },
      { state: "declared", requests: [{ label: "declared-b", value: edits[0]! }] },
      { state: "populate", requests: [{ label: "store-populate", value: "a" }] },
      { state: "shared", requests: [
        { label: "store-shared", value: "a" }, { label: "store-edit", value: edits[0]! },
        { label: "store-undo", value: "a" },
      ] },
    );
    for (const state of ["mismatch", "closed", "disabled"] as const)
      batches.push({ state, requests: [{ label: "store-" + state, value: "a" }] });
    batches.push({ state: "restored", requests: [{ label: "archive", value: "a" }] });
  }
  return batches;
}

/** Requests in a batch share the same compiler and initial store state. */
export declare namespace sessionRequests {
  export type Value = number | "a" | "missing" | "unpublished" | "first" | "other" | "detached" | "moved";
  export interface IRequest {
    readonly label: string;
    readonly value: Value;
  }
  export interface IBatch {
    readonly state: "cold" | "evicted" | "declared" | "populate" | "shared" | "mismatch" | "closed" | "disabled" | "restored";
    readonly requests: readonly IRequest[];
  }
}
