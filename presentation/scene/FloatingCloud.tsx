import Image from "next/image";
import { sceneImages } from "@/config/scene.config";
import styles from "./Scene.module.css";

export default function FloatingCloud() {
  return (
    <Image
      className={styles.cloud}
      src={sceneImages.cloud}
      width={2560}
      height={1440}
      alt=""
      unoptimized
      loading="eager"
    />
  );
}
