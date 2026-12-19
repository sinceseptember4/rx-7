import fs from "node:fs";
const root = "src/content/blog";
for (const id of fs.readdirSync(root)) {
  if (id.startsWith(".")) continue;
  if (
    !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id) ||
    ["page", "search"].includes(id) ||
    fs.readdirSync(root + "/" + id).filter((n) => /^index\.mdx?$/.test(n))
      .length !== 1
  )
    throw Error("記事URLまたはファイルの重複を確認してください " + id);
}
