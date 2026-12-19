import { useState, useRef, useEffect } from "react";
const settings: Record<string, [string, string[]]> = {
  json: ['{"name":"東京","items":[1,2]}', ["2スペース", "4スペース", "圧縮"]],
  sql: [
    "select id,name from users where id=1",
    ["標準SQL", "MySQL", "PostgreSQL"],
  ],
  diff: ["東京\n大阪", []],
  "csv-json": [
    "name,id\n東京,001",
    ["CSV → JSON", "JSON → CSV（数式対策）", "JSON → CSV（原文）"],
  ],
  base64: ["こんにちは", ["エンコード", "デコード"]],
  uuid: ["1", []],
  "ip-cidr": ["192.168.1.10/24", []],
  "unix-time": [
    "0",
    [
      "秒 → JST",
      "秒 → UTC",
      "ミリ秒 → JST",
      "ミリ秒 → UTC",
      "JST → 秒",
      "UTC → 秒",
      "JST → ミリ秒",
      "UTC → ミリ秒",
    ],
  ],
  "url-encode": ["東京 駅", ["エンコード", "デコード"]],
};
export default function Tool({ id }: { id: string }) {
  const [example, choices] = settings[id];
  const [a, A] = useState(id === "uuid" ? "1" : ""),
    [b, B] = useState(""),
    [mode, M] = useState(0),
    [result, R] = useState(""),
    [status, S] = useState("");
  const worker = useRef<Worker | null>(null);
  useEffect(() => () => worker.current?.terminate(), []);
  function reset() {
    worker.current?.terminate();
    R("");
    S("");
  }
  function run() {
    reset();
    S("処理中…");
    const w = new Worker(new URL("../lib/worker.ts", import.meta.url), {
      type: "module",
    });
    worker.current = w;
    w.onmessage = (e) => {
      R(e.data.result ?? "");
      S(e.data.error || "完了");
      w.terminate();
    };
    w.onerror = () => S("処理に失敗しました");
    w.postMessage({ id, a, b, mode });
  }
  function save() {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([result], { type: "text/plain;charset=utf-8" }),
    );
    link.download = mode ? "data.csv" : "data.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  return (
    <div className="panel">
      {choices.length > 0 && (
        <select
          aria-label="処理方法"
          value={mode}
          onChange={(e) => {
            reset();
            M(+e.target.value);
          }}
        >
          {choices.map((c, i) => (
            <option key={c} value={i}>
              {c}
            </option>
          ))}
        </select>
      )}
      <label className="block">
        {id === "uuid" ? "生成数（1〜100）" : id === "diff" ? "変更前" : "入力"}
        <textarea
          spellCheck={false}
          placeholder={example}
          value={a}
          onChange={(e) => {
            reset();
            A(e.target.value);
          }}
        />
      </label>
      {id === "diff" && (
        <label>
          変更後
          <textarea
            value={b}
            onChange={(e) => {
              reset();
              B(e.target.value);
            }}
          />
        </label>
      )}
      <div className="flex flex-wrap gap-2">
        <button onClick={run}>実行</button>
        <button
          onClick={() => {
            reset();
            M(0);
            A(example);
            B(id === "diff" ? "東京\n京都" : "");
          }}
        >
          サンプル
        </button>
        <button
          onClick={() => {
            reset();
            A("");
            B("");
          }}
        >
          クリア
        </button>
      </div>
      <p role="status">{status}</p>
      <label>
        結果
        <textarea readOnly value={result} />
      </label>
      <div className="flex gap-3">
        <button
          disabled={!result}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(result);
              S("コピーしました");
            } catch {
              S("結果を選択してコピーしてください");
            }
          }}
        >
          コピー
        </button>
        {id === "csv-json" && (
          <button disabled={!result} onClick={save}>
            保存
          </button>
        )}
      </div>
    </div>
  );
}
