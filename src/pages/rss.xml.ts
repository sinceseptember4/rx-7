import rss from "@astrojs/rss";
import { posts } from "../lib/posts";
import { name } from "../config/site";
export async function GET() {
  return rss({
    site: "https://sinceseptember4.net",
    title: name,
    description: "技術ブログ",
    items: (await posts()).map((p) => ({
      title: p.data.title,
      link: p.url,
      description: p.summary,
      pubDate: p.data.publishedAt,
    })),
  });
}
