import FloatingCloud from "./FloatingCloud";
import PoyonTwin from "./PoyonTwin";
import SkyBackground from "./SkyBackground";
import styles from "./Scene.module.css";

export default function Scene() {
  return (
    <div className={styles.scene}>
      <SkyBackground />
      <FloatingCloud />
      <PoyonTwin />
    </div>
  );
}
