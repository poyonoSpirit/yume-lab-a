import Image from "next/image";
import { sceneImages } from "@/config/scene.config";
import styles from "./Scene.module.css";

export default function SkyBackground() {
  return (
    <picture>
      <source media="(orientation: portrait)" srcSet={sceneImages.mobileSky} />
      <Image className={styles.sky} src={sceneImages.desktopSky} alt="" fill unoptimized loading="eager" />
    </picture>
  );
}
