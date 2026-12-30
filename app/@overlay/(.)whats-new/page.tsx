import PageOverlay from "@/presentation/content/PageOverlay";
import WhatsNewBoard from "@/presentation/content/whats-new/WhatsNewBoard";
import { loadWhatsNew } from "@/app/whats-new/loadWhatsNew";

export default async function WhatsNewOverlay() {
  return <PageOverlay intercepted><WhatsNewBoard blocks={await loadWhatsNew()} /></PageOverlay>;
}
