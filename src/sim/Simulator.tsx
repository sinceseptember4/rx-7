import { useEffect, useState } from "react";
import { plans, type Field, type Row } from "./catalog";
import { calculate, check, initial, make, fmt, type Data } from "./calc";
import models from "./prices.json";
import "./sim.css";
function fields(fs: Field[], row: Row, update: (r: Row) => void) {
  return (
    <div className="inputs">
      {fs.map(([key, label, unit, , limit, options]) => {
        const change = (s: string) =>
          update({ ...row, [key]: s === "" ? NaN : Number(s) });
        const value = Number.isFinite(row[key]) ? row[key] : "";
        return (
          <label key={key}>
            {label} <small>{unit}</small>
            {options ? (
              <select value={value} onChange={(e) => change(e.target.value)}>
                {options.map((x, i) => (
                  <option key={x} value={i}>
                    {x}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="number"
                step={["years", "n", "days"].includes(key) ? 1 : "any"}
                min={["years", "n", "days"].includes(key) ? 1 : 0}
                max={limit ?? 1e10}
                required
                value={value}
                onChange={(e) => change(e.target.value)}
              />
            )}
          </label>
        );
      })}
    </div>
  );
}
function Result({ r }: { r: ReturnType<typeof calculate> }) {
  const max = Math.max(1, ...r.line.flat()),
    min = Math.min(0, ...r.line.flat());
  const scale = Math.max(1, ...r.bars.map((x) => x[1]));
  return (
    <>
      <small>{r.title}</small>
      <div className="figure">
        {fmt(r.total)} <span>{r.unit}</span>
      </div>
      {r.hint && <p>{r.hint}</p>}
      {r.line.length > 1 && (
        <>
          <h3>累積費用の推移</h3>
          <svg
            viewBox="0 0 300 120"
            role="img"
            aria-label="年度別の累積費用。数値は下の年別内訳に掲載"
          >
            {[10, 35, 60, 85, 110].map((y) => (
              <path key={y} d={"M5 " + y + " H295"} stroke="#ffffff26" />
            ))}
            {[0, 1].map((j) =>
              j === 1 && !r.hint ? null : (
                <polyline
                  key={j}
                  points={r.line
                    .map((a, i) =>
                      [
                        5 + (290 * i) / (r.line.length - 1),
                        110 - (100 * (a[j] - min)) / (max - min),
                      ].join(","),
                    )
                    .join(" ")}
                  stroke={j ? "#ffc18a" : "#66e4d1"}
                  strokeDasharray={j ? "5 3" : undefined}
                  strokeWidth="2.5"
                  fill="none"
                />
              ),
            )}
          </svg>
          <div className="between">
            <span>開始</span>
            <span>{r.line.length - 1}年後</span>
          </div>
          <p style={{ color: "#66e4d1" }}>
            ━ 見積額　
            {r.hint && <span style={{ color: "#ffc18a" }}>┄ 比較先</span>}
          </p>
          <details>
            <summary>年別内訳（円）</summary>
            {r.line.map(([a, b], i) => (
              <div key={i} className="between">
                {i}年{" "}
                <span>
                  {fmt(a)}
                  {r.hint ? " / " + fmt(b) : ""}
                </span>
              </div>
            ))}
          </details>
        </>
      )}
      {r.bars.map(([name, x]) => (
        <div key={name} className="bar">
          <div className="between">
            {name}
            <span>
              {fmt(x)}{" "}
              {r.line.length
                ? r.rows.find((row) => row[0] === name)?.[2]
                : "円"}
            </span>
          </div>
          <div>
            <b style={{ width: (100 * x) / scale + "%" }} />
          </div>
        </div>
      ))}
      <h3>計算の内訳</h3>
      {r.rows.map(([label, value, u], i) => (
        <div className="between" key={i}>
          {label}
          <span>
            {fmt(value)} {u}
          </span>
        </div>
      ))}
    </>
  );
}
export default function Simulator({ id }: { id: string }) {
  const p = plans[id],
    key = "sim-v1-" + id;
  const [data, set] = useState(() => initial(id)),
    [msg, notice] = useState("");
  const { v, g } = data;
  function update(d: Data) {
    set(d);
    notice("");
    if (location.hash) history.replaceState(null, "", location.pathname);
  }
  function restore(raw: string) {
    try {
      const next = JSON.parse(raw);
      if (!check(id, next)) throw Error();
      set(next);
      notice("条件を読み込みました");
    } catch {
      notice("有効な保存データがありません");
    }
  }
  useEffect(() => {
    if (location.hash.startsWith("#v1="))
      try {
        restore(decodeURIComponent(location.hash.slice(4)));
      } catch {
        notice("URLを確認してください");
      }
  }, []);
  function local(action: string) {
    try {
      if (action === "save") {
        localStorage.setItem(key, JSON.stringify(data));
        notice("この端末に保存しました");
      }
      if (action === "load") {
        history.replaceState(null, "", location.pathname);
        restore(localStorage.getItem(key) || "");
      }
      if (action === "delete") {
        localStorage.removeItem(key);
        notice("保存データを削除しました");
      }
    } catch {
      notice("ブラウザの保存設定を確認してください");
    }
  }
  async function share() {
    const url =
      location.origin +
      location.pathname +
      "#v1=" +
      encodeURIComponent(JSON.stringify(data));
    try {
      await navigator.clipboard.writeText(url);
      notice("入力値を含むURLをコピーしました");
    } catch {
      notice("コピーできませんでした。ブラウザの権限を確認してください");
    }
  }
  function group(k: string, rows: Row[]) {
    update({ v, g: { ...g, [k]: rows } });
  }
  let result: ReturnType<typeof calculate> | undefined,
    err = "";
  try {
    result = calculate(id, data);
  } catch (e) {
    err = (e as Error).message;
  }
  function csv() {
    if (!result) return;
    const lines: (string | number)[][] = [[p.title], ["条件", "値", "単位"]];
    function append(fs: Field[], r: Row, prefix = "") {
      for (const [k, l, u, , , opts] of fs)
        lines.push([prefix + l, opts?.[r[k]] ?? r[k], u]);
    }
    append(p.fields, v);
    Object.entries(p.groups).forEach(([k, s]) =>
      g[k].forEach((r, i) =>
        append(s.fields, r, (s.names?.[i] ?? s.name + (i + 1)) + " "),
      ),
    );
    lines.push(
      [result.title, result.total, result.unit],
      [result.hint],
      ...result.rows,
      ...result.bars,
      ["年", "累積額", "比較先"],
      ...result.line.map((a, i) => [i, ...a]),
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(
        [
          "\ufeff" +
            lines
              .map((r) =>
                r
                  .map((c) => '"' + String(c).replaceAll('"', '""') + '"')
                  .join(","),
              )
              .join("\r\n"),
        ],
        { type: "text/csv;charset=utf-8" },
      ),
    );
    a.download = id + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  return (
    <div className="sim">
      <div className="quick" aria-live="polite">
        {result ? (
          <>
            {result.title}
            <strong>
              {fmt(result.total)} {result.unit}
            </strong>
          </>
        ) : (
          "入力を確認してください"
        )}
        <a href="#estimate">内訳 ↓</a>
      </div>
      <div className="simgrid">
        <div>
          <section>
            <h2>試算条件</h2>
            <p>
              初期値は試算例です。実際の単価・利用量に合わせて変更してください。
            </p>
            {fields(p.fields, v, (r) => update({ v: r, g }))}
          </section>
          {Object.entries(p.groups).map(([k, s]) => (
            <section key={k}>
              <h2>
                {s.name} <small>{g[k].length}</small>
              </h2>
              {k === "disks" && (
                <div className="drives">
                  {g[k].map((r, i) => (
                    <button
                      key={i}
                      title="クリックで削除"
                      onClick={() =>
                        group(
                          k,
                          g[k].filter((_, j) => j !== i),
                        )
                      }
                    >
                      {r.tb || 0} TB ×
                    </button>
                  ))}
                </div>
              )}
              {g[k].map((row, i) => (
                <div className="item" key={i}>
                  <div className="between">
                    <strong>{s.names?.[i] ?? s.name + " " + (i + 1)}</strong>
                    {s.fixed ? (
                      <a
                        href={models[i].url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        公式料金 ↗
                      </a>
                    ) : (
                      <button
                        onClick={() =>
                          group(
                            k,
                            g[k].filter((_, j) => i !== j),
                          )
                        }
                      >
                        削除
                      </button>
                    )}
                  </div>
                  {fields(s.fields, row, (r) =>
                    group(
                      k,
                      g[k].map((x, j) => (j === i ? r : x)),
                    ),
                  )}
                </div>
              ))}
              {!s.fixed && (
                <button
                  disabled={g[k].length >= 24}
                  onClick={() =>
                    group(k, [...g[k], { ...(g[k].at(-1) ?? make(s.fields)) }])
                  }
                >
                  ＋ {s.name}を追加
                </button>
              )}
            </section>
          ))}
        </div>
        <div>
          <aside id="estimate" className="estimate">
            {result ? <Result r={result} /> : <p role="alert">{err}</p>}
          </aside>
          <section className="actions">
            <p>
              共有URLには全入力値が含まれます。機密情報は共有しないでください。
            </p>
            <div className="flex flex-wrap gap-2">
              <button disabled={!result} onClick={share}>
                URLをコピー
              </button>
              <button disabled={!result} onClick={csv}>
                CSV保存
              </button>
              <button disabled={!result} onClick={() => window.print()}>
                印刷・PDF
              </button>
              <button disabled={!result} onClick={() => local("save")}>
                端末に保存
              </button>
              <button onClick={() => local("load")}>読込</button>
              <button onClick={() => local("delete")}>保存を削除</button>
              <button onClick={() => update(initial(id))}>初期値に戻す</button>
            </div>
            <p role="status">{msg}</p>
          </section>
        </div>
      </div>
    </div>
  );
}
