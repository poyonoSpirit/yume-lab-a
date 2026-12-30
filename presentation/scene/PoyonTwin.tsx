import Image from "next/image";
import { sceneImages } from "@/config/scene.config";
import styles from "./Scene.module.css";

export default function PoyonTwin() {
  return (
    <Image
      className={styles.poyon}
      src={sceneImages.poyon}
      width={1440}
      height={2560}
      alt="星空に浮かぶ三日月の上で横になるぽよんツイン"
      unoptimized
      loading="eager"
    />
  );
}
