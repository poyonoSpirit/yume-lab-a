import Scene from "@/presentation/scene/Scene";
import PageOverlay from "@/presentation/content/PageOverlay";
import WhatsNewBoard from "@/presentation/content/whats-new/WhatsNewBoard";
import { loadWhatsNew } from "./loadWhatsNew";

export const metadata = { title: "What’s New | Yume Lab A" };

export default async function WhatsNewPage() {
  return <main>
    <Scene />
    <PageOverlay><WhatsNewBoard blocks={await loadWhatsNew()} /></PageOverlay>
  </main>;
}
