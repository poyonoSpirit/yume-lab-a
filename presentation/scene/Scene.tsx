import PoyonTwin from "./PoyonTwin";
import SkyBackground from "./SkyBackground";
import styles from "./Scene.module.css";

export default function Scene() {
  return (
    <div className={styles.scene}>
      <SkyBackground />
      <PoyonTwin />
    </div>
  );
}
