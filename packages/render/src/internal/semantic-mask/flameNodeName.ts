/** The last slash separates the node path from the escaped flame cue id. */
export function flameNodeName(node: string, cue: string): string {
  return `flame:${node}/${cue.replaceAll("%", "%25").replaceAll("/", "%2F")}`;
}
