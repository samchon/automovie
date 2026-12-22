/** Nested string-segment trie recording already-claimed export channel paths. */
export interface IExportChannelPathTrie {
  readonly children: Map<string, IExportChannelPathTrie>;
  readonly paths: Set<string>;
}
