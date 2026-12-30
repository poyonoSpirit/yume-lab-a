import styles from "./Conversation.module.css";

export default function PresetMenu({ label, onSelect, disabled }: { disabled: boolean; label: string; onSelect: () => void }) {
  return <button disabled={disabled} type="button" className={styles.preset} onClick={onSelect}>{label}</button>;
}
