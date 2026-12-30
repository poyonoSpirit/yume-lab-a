import { getTableOfContents } from "@/application/navigation/use-cases/getTableOfContents";
import type { PresetRequest, Reply, TableOfContentsItem } from "@/domain/conversation/Message";

export function respondToPreset(
  request: PresetRequest,
  contents: readonly TableOfContentsItem[],
): Reply {
  switch (request.presetId) {
    case "table-of-contents":
      return { role: "poyon", kind: "table-of-contents", items: getTableOfContents(contents) };
  }
}
