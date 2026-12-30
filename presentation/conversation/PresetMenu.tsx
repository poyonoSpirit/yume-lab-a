import styles from "./Conversation.module.css";

export default function PresetMenu({ label, onSelect }: { label: string; onSelect: () => void }) {
  return <button type="button" className={styles.preset} onClick={onSelect}>{label}</button>;
}
