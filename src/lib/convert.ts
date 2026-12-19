export async function convert(id: string, a: string, b = "", mode = 0) {
  if (!a && id !== "diff") throw Error("値を入力してください");
  if (new Blob([a, b]).size > 1048576)
    throw Error("合計1 MiB以内で入力してください");
  switch (id) {
    case "json": {
      const j = await import("lossless-json");
      return j.stringify(j.parse(a), null, [2, 4, 0][mode])!;
    }
    case "sql":
      return (await import("sql-formatter")).format(a, {
        language: (["sql", "mysql", "postgresql"] as const)[mode],
      });
    case "diff": {
      if (!a && !b) throw Error("比較する文章を入力してください");
      if ([a, b].some((s) => s.split("\n").length > 10000))
        throw Error("1万行以内で比較してください");
      const norm = (s: string) => s.replace(/\r\n?/g, "\n");
      if (norm(a) === norm(b)) return "差分なし";
      const parts = (await import("diff")).diffLines(norm(a), norm(b), {
        timeout: 2500,
      });
      if (!parts) throw Error("比較範囲を小さくしてください");
      return parts
        .map((p) =>
          p.value
            .replace(/\n$/, "")
            .split("\n")
            .map((s) => (p.added ? "+ " : p.removed ? "- " : "  ") + s)
            .join("\n"),
        )
        .join("\n");
    }
    case "csv-json": {
      const papa = (await import("papaparse")).default;
      if (mode) {
        const rows = JSON.parse(a);
        if (
          !Array.isArray(rows) ||
          !rows.length ||
          rows.some(
            (r) =>
              !r ||
              typeof r !== "object" ||
              Array.isArray(r) ||
              Object.values(r).some((v) => v !== null && typeof v === "object"),
          )
        )
          throw Error("平坦なオブジェクトの配列を入力してください");
        const columns = [...new Set(rows.flatMap((r) => Object.keys(r)))];
        if (!columns.length || columns.length * rows.length > 250000)
          throw Error("列数や行数を確認してください");
        return papa.unparse(rows, { columns, escapeFormulae: mode === 1 });
      }
      const parsed = papa.parse<string[]>(a, {
        delimiter: ",",
        skipEmptyLines: true,
      });
      const [keys, ...rows] = parsed.data;
      if (
        parsed.errors.length ||
        !keys ||
        keys.includes("") ||
        new Set(keys).size !== keys.length ||
        rows.some((r) => r.length !== keys.length)
      )
        throw Error("見出しと列数を確認してください");
      return JSON.stringify(
        rows.map((r) => Object.fromEntries(keys.map((k, i) => [k, r[i]]))),
        null,
        2,
      );
    }
    case "base64":
      return mode
        ? new TextDecoder("utf-8", { fatal: true }).decode(
            Uint8Array.from(atob(a), (c) => c.charCodeAt(0)),
          )
        : btoa(
            Array.from(new TextEncoder().encode(a), (n) =>
              String.fromCharCode(n),
            ).join(""),
          );
    case "uuid":
      if (!/^([1-9]\d?|100)$/.test(a)) throw Error("1〜100を入力してください");
      return Array.from({ length: +a }, () => crypto.randomUUID()).join("\n");
    case "ip-cidr": {
      const [addr, p] = a.split("/");
      const oct = addr.split(".").map(Number);
      if (
        !/^\d{1,3}(\.\d{1,3}){3}\/\d{1,2}$/.test(a) ||
        oct.some((n) => n > 255) ||
        +p > 32
      )
        throw Error("IPv4/CIDRを確認してください");
      const count = 2 ** (32 - +p),
        start =
          Math.floor(oct.reduce((v, n) => 256 * v + n, 0) / count) * count;
      const ip = (n: number) =>
        [24, 16, 8, 0].map((k) => (n >>> k) & 255).join(".");
      return (
        "ネットワーク " +
        ip(start) +
        "/" +
        p +
        "\nマスク " +
        ip(2 ** 32 - count) +
        "\n範囲 " +
        ip(start) +
        " 〜 " +
        ip(start + count - 1) +
        "\n総数 " +
        count
      );
    }
    case "unix-time": {
      const offset = mode % 2 ? 0 : 32400000,
        unit = mode % 4 < 2 ? 1000 : 1;
      if (mode < 4 && /^-?\d+$/.test(a))
        return (
          new Date(Number(a) * unit + offset).toISOString().slice(0, -1) +
          (offset ? " JST" : " UTC")
        );
      if (mode >= 4 && /^\d{4}-\d\d-\d\d[T ]\d\d:\d\d:\d\d$/.test(a)) {
        const input = a.replace(" ", "T"),
          date = new Date(input + "Z");
        if (date.toISOString().slice(0, 19) === input)
          return String((+date - offset) / unit);
      }
      throw Error(
        "日時は YYYY-MM-DD HH:mm:ss、Unix時刻は整数で入力してください",
      );
    }
    case "url-encode":
      return mode ? decodeURIComponent(a) : encodeURIComponent(a);
    default:
      throw Error("未登録のツール");
  }
}
