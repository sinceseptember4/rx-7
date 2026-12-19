import { getCollection } from "astro:content";
import { fromMarkdown } from "mdast-util-from-markdown";
import { toString } from "mdast-util-to-string";
import { offers } from "../config/site";
export async function posts() {
  const all = await getCollection("blog");
  return all
    .filter(
      (p) =>
        import.meta.env.DEV ||
        process.env.LOCAL_DRAFTS === "1" ||
        !p.data.draft,
    )
    .sort(
      (a, b) =>
        +b.data.publishedAt - +a.data.publishedAt || a.id.localeCompare(b.id),
    )
    .map((p) => {
      const first = fromMarkdown(p.body || "").children.find(
        (x) =>
          x.type === "paragraph" &&
          !toString(x).startsWith(":::") &&
          x.children[0]?.type !== "image",
      );
      const links = p.data.affiliateIds
        .map((id) => {
          if (!offers[id]?.url.startsWith("https://")) throw Error(id);
          return offers[id];
        })
        .filter((l) => l.enabled);
      return {
        ...p,
        links,
        summary:
          p.data.excerpt || (first && toString(first)) || p.data.description,
        date: p.data.publishedAt.toISOString().slice(0, 10),
        url: "/blog/" + p.id + "/",
      };
    });
}
export const slug = (s: string) =>
  s === "お知らせ" ? "news" : encodeURIComponent(s);
