export type Run = { text: string; bold: boolean; href?: string };
export type Content = {
  tag: "h1" | "h2" | "h3" | "p" | "ul" | "ol";
  runs: Run[];
  children: Content[];
};
