import type { Document, State } from "../../../domain/ssot/FileSearch";

export type Index = {
  ensureActive(doc: Document): Promise<string>;
  remove(name: string): Promise<void>;
};
export type Save = (state: State) => void;
