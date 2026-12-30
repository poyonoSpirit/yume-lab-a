export type ConversationRequest =
  | { kind: "preset"; presetId: "table-of-contents" }
  | { kind: "free-text"; text: string };

export type PresetRequest = Extract<ConversationRequest, { kind: "preset" }>;
export type TableOfContentsItem = { readonly title: string; readonly href: string };

export type Reply =
  | { role: "poyon"; kind: "text"; text: string }
  | { role: "poyon"; kind: "table-of-contents"; items: readonly TableOfContentsItem[] };

export type Message = { id: number } & (
  | { role: "user"; kind: "text"; text: string }
  | Reply
);
