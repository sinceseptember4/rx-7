import fs from "node:fs";
import { execFileSync } from "node:child_process";
const dir = process.env.LOCAL_DRAFTS === "1" ? ".local-dist" : "dist";
if (
  fs
    .readdirSync(dir + "/blog")
    .some((id) => !["search", "page", "index.html"].includes(id))
) {
  execFileSync("pagefind", ["--site", dir], { stdio: "inherit" });
} else console.log("公開記事0件のため検索インデックスを省略");
