import { unified } from "@astrojs/markdown-remark";
import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import tailwind from "@tailwindcss/vite";
import directive from "remark-directive";
import { visit } from "unist-util-visit";
function gallery() {
  return (tree) =>
    visit(tree, "containerDirective", (n) => {
      if (n.name !== "gallery") return;
      const images = n.children
        .flatMap((p) => p.children || [])
        .filter((x) => x.type !== "text" || x.value.trim());
      if (
        !images.length ||
        images.some(
          (x) => x.type !== "image" || !x.alt || !x.url.startsWith("./"),
        )
      )
        throw Error(
          "gallery: 画像とaltを確認してください " + n.position.start.line,
        );
      n.data = { hName: "div", hProperties: { className: ["gallery"] } };
      n.children = images.map((img) => ({
        type: "paragraph",
        data: { hName: "figure" },
        children: [
          img,
          ...(img.title
            ? [
                {
                  type: "paragraph",
                  data: { hName: "figcaption" },
                  children: [{ type: "text", value: img.title }],
                },
              ]
            : []),
        ],
      }));
    });
}
export default defineConfig({
  outDir: process.env.LOCAL_DRAFTS === "1" ? ".local-dist" : "dist",
  site: "https://sinceseptember4.net",
  integrations: [
    react(),
    mdx(),
    sitemap({ filter: (url) => !url.includes("/search/") }),
  ],
  markdown: { processor: unified({ remarkPlugins: [directive, gallery] }) },
  vite: { plugins: [tailwind()] },
});
