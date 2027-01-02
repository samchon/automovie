/** Add a listener to a state's set and return the function that removes it. */
export function subscribeListener(
  state: { readonly listeners: Set<() => void> },
  listener: () => void,
): () => void {
  state.listeners.add(listener);
  return (): void => {
    state.listeners.delete(listener);
  };
}
