import { Fragment } from "react";
import type { Content } from "@/domain/content/Content";
import styles from "./WhatsNewBoard.module.css";

function Body({ block }: { block: Content }) {
  return block.runs.map(({ text, bold, href }, index) => {
    const label = bold ? <strong>{text}</strong> : text;
    return href ? <a key={index} href={href} rel="noreferrer">{label}</a>
      : <Fragment key={index}>{label}</Fragment>;
  });
}

function Blocks({ blocks }: { blocks: Content[] }) {
  const elements = [];
  for (let i = 0; i < blocks.length;) {
    const start = i;
    const block = blocks[i++];
    const Tag = block.tag;
    if (Tag === "ul" || Tag === "ol") {
      while (blocks[i]?.tag === Tag) i++;
      elements.push(<Tag key={start}>{blocks.slice(start, i).map((item, index) =>
        <li key={index}><Body block={item} /><Blocks blocks={item.children} /></li>
      )}</Tag>);
    } else {
      elements.push(<Fragment key={start}>
        <Tag><Body block={block} /></Tag>
        <Blocks blocks={block.children} />
      </Fragment>);
    }
  }
  return elements;
}

export default function WhatsNewBoard({ blocks }: { blocks: Content[] | null }) {
  return (
    <article className={styles.board}>
      <div className={styles.paper}>
        <h1 className={styles.title}>What’s New</h1>
        {blocks === null ? <p>お知らせを読み込めませんでした。しばらくしてから、もう一度お試しください。</p>
          : blocks.length ? <Blocks blocks={blocks} /> : <p>現在、お知らせはありません。</p>}
      </div>
    </article>
  );
}
