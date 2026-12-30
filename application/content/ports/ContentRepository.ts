import type { Content } from "@/domain/content/Content";

export interface ContentRepository {
  readWhatsNew(): Promise<Content[]>;
}
