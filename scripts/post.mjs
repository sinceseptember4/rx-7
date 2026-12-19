import fs from "node:fs";
const slug = process.argv[2];
if (
  !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug || "") ||
  ["search", "page"].includes(slug)
)
  throw Error("invalid slug");
const dir = "src/content/blog/" + slug;
fs.mkdirSync(dir);
fs.writeFileSync(
  dir + "/index.md",
  [
    "---",
    "title: 新しい記事",
    "description: 記事の説明",
    "category: お知らせ",
    "publishedAt: " +
      new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Tokyo" }),
    "thumbnailAlt: 記事の画像",
    "draft: true",
    "---",
    "",
    "本文",
  ].join("\n"),
);
