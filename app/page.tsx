import ConversationPanel from "@/presentation/conversation/ConversationPanel";
import Scene from "@/presentation/scene/Scene";

export const metadata = { title: "Yume Lab A" };

export default function Home() {
  return (
    <main>
      <Scene />
      <ConversationPanel />
    </main>
  );
}
