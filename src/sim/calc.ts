import { plans, type Field, type Row } from "./catalog";
export type Data = { v: Row; g: Record<string, Row[]> };
export function make(fields: Field[], values?: number[]): Row {
  return Object.fromEntries(
    fields.map(([key, , , d], i) => [key, values?.[i] ?? d]),
  );
}
export function initial(id: string): Data {
  const p = plans[id];
  return {
    v: make(p.fields),
    g: Object.fromEntries(
      Object.entries(p.groups).map(([k, s]) => [
        k,
        s.rows.map((r) => make(s.fields, r)),
      ]),
    ),
  };
}
export function check(id: string, data: Data) {
  const p = plans[id];
  function valid(fs: Field[], r: Row) {
    return (
      r &&
      Object.keys(r).length === fs.length &&
      fs.every(
        ([k, , , , max = 1e10, options]) =>
          Number.isFinite(r[k]) &&
          r[k] >= 0 &&
          r[k] <= max &&
          (!(options || ["n", "years", "days"].includes(k)) ||
            Number.isInteger(r[k])) &&
          (![
            "n",
            "years",
            "days",
            "eff",
            "speed",
            "size",
            "tb",
            "photo",
            "movie",
            "cpu",
            "ram",
            "gb",
            "fx",
          ].includes(k) ||
            r[k] > 0),
      )
    );
  }
  return (
    data &&
    valid(p.fields, data.v) &&
    data.g &&
    Object.keys(data.g).length === Object.keys(p.groups).length &&
    Object.entries(p.groups).every(
      ([k, s]) =>
        Array.isArray(data.g[k]) &&
        data.g[k].length <= 24 &&
        (!s.fixed || s.rows.length === data.g[k].length) &&
        data.g[k].every((r) => valid(s.fields, r)),
    )
  );
}
export const fmt = (x: number) =>
  x.toLocaleString("ja-JP", { maximumFractionDigits: 2 });
export function calculate(id: string, data: Data) {
  if (!check(id, data))
    throw Error(
      "空欄・範囲・数量を確認してください。容量や台数は正の値で入力します。",
    );
  const { v, g } = data;
  const rows: [string, number, string][] = [];
  const add = (name: string, x: number, u = "円") => {
    rows.push([name, x, u]);
  };
  const bars: [string, number][] = [];
  const line: [number, number][] = [];
  const sum = (k: string, f: (r: Row) => number) =>
    (g[k] || []).reduce((a, r) => a + f(r), 0);
  const finish = (title: string, total: number, unit = "円", hint = "") => {
    if (
      [total, ...rows.map((r) => r[1]), ...line.flat()].some(
        (x) => !isFinite(x) || Math.abs(x) > Number.MAX_SAFE_INTEGER,
      )
    )
      throw Error("計算範囲を超えました。値を小さくしてください。");
    return { title, total, unit, hint, rows, bars, line };
  };
  if (id === "transfer") {
    const speed = (v.speed * v.eff) / 100,
      sec = Math.ceil((v.gb * 8000) / speed);
    add("実効速度", speed, "Mbps");
    add("転送レート", speed / 8, "MB/s");
    return finish(
      "推定所要時間",
      sec,
      "秒",
      Math.floor(sec / 3600) +
        "時間 " +
        Math.floor((sec % 3600) / 60) +
        "分 " +
        (sec % 60) +
        "秒",
    );
  }
  if (id === "labor") {
    const m = sum("staff", (r) => (r.n * r.months * r.usage) / 100),
      c =
        sum("staff", (r) => (r.n * r.months * r.usage * r.fee) / 100) + v.extra,
      q = Math.ceil(c / (1 - v.margin / 100));
    add("工数", m, "人月");
    add("作業時間", m * v.days * v.hours, "時間");
    add("原価", c);
    add("粗利益", q - c);
    return finish("見積額（税別）", q);
  }
  if (id === "revenue") {
    const clicks = (v.pv * v.ctr) / 100,
      deals = (clicks * v.cvr) / 100,
      ad = (v.pv * v.rpm) / 1000,
      aff = ((deals * v.ok) / 100) * v.reward;
    add("クリック", clicks, "回");
    add("成約", deals, "件");
    add("承認", (deals * v.ok) / 100, "件");
    add("表示広告", ad);
    add("成果報酬", aff);
    add("月間売上", ad + aff);
    add("年間利益", (ad + aff - v.fee) * 12);
    return finish("月間利益", ad + aff - v.fee);
  }
  if (id === "web") {
    const traffic = (v.pv * v.mb) / 1000,
      fee = Math.max(0, traffic - v.free) * v.per,
      base = sum("services", (r) => r.fee * r.n);
    add("転送量", traffic, "GB/月");
    add("超過料金", fee);
    add("サービス月額", base);
    add("ドメイン月割", v.domain / 12);
    add("年間合計", 12 * (fee + base) + v.domain);
    return finish("月額換算", fee + base + v.domain / 12, "円/月");
  }
  if (id === "ai") {
    g.models.forEach((r, i) => {
      if (r.on) {
        const name = plans.ai.groups.models.names![i],
          x =
            ((v.input * r.i + v.output * r.o) * v.calls * v.days * v.fx) / 1e6;
        bars.push([name, x]);
        add(name, x, "円/月");
      }
    });
  } else if (g.storage || g.hosts) {
    (g.storage || g.hosts).forEach((r, i) => {
      const n = Math.ceil(
        Math.max(
          v.gb / r.size,
          g.hosts ? v.cpu / r.cpu : 0,
          g.hosts ? v.ram / r.ram : 0,
        ),
      );
      const label = "プラン " + (i + 1) + " × " + n + (g.hosts ? "台" : "口");
      add(label, n * r.fee, "円/月");
      add("初年度（初期費込）", n * (12 * r.fee + r.setup));
      bars.push([label, n * (r.setup + r.fee * 12 * v.years)]);
    });
  }
  if (["ai", "storage", "vps"].includes(id)) {
    if (!bars.length) throw Error("比較対象を選択してください");
    const best = bars.reduce((a, b) => (a[1] <= b[1] ? a : b));
    return finish(
      id === "ai" ? "最安月額" : v.years + "年間の最安総額",
      best[1],
      "円",
      best[0],
    );
  }
  let init = (v.box || 0) + (v.work || 0),
    daily = (v.nasW || 0) * 24,
    other = (v.vps || 0) + (v.cloud || 0);
  if (g.disks) {
    const count = g.disks.length,
      raid = v.raid;
    if (count < [2, 2, 3, 4, 4][raid] || (raid === 4 && count % 2))
      throw Error(
        "この構成にはHDDが" +
          [2, 2, 3, 4, 4][raid] +
          "台以上" +
          (raid === 4 ? "（偶数）" : "") +
          "必要です",
      );
    const min = Math.min(...g.disks.map((r) => r.tb)),
      raw = sum("disks", (r) => r.tb),
      usable = min * [count, 1, count - 1, count - 2, count / 2][raid];
    const factor = v.unit ? 1e12 / 2 ** 40 : 1,
      u = v.unit ? "TiB" : "TB";
    const cost = sum("disks", (r) => r.price);
    init += cost;
    add("HDD合計", cost);
    add("NAS本体", v.box);
    add("合計容量", raw * factor, u);
    for (const [label, x] of [
      ["実効容量", usable],
      ["冗長化", count * min - usable],
      ["未使用", raw - count * min],
    ] as const) {
      add(label, x * factor, u);
      bars.push([label, x * factor]);
    }
    add("利用率", (100 * usable) / raw, "%");
    add("故障許容（保証台数）", [0, count - 1, 1, 2, 1][raid], "台");
    add("購入費 / " + u, init / (usable * factor));
    add("写真のみ", Math.floor((usable * 1e6) / v.photo), "枚");
    add("動画のみ", Math.floor((usable * 1000) / v.movie), "本");
  }
  for (const k of ["machines", "gear", "parts"])
    if (g[k]) {
      const c = sum(k, (r) => r.price * r.n);
      init += c;
      add(plans[id].groups[k].name + "購入費", c);
      if (k === "parts") {
        const w = sum(k, (r) => r.w * r.n);
        add("最大電力", w, "W");
        add(
          "電源容量の目安",
          Math.ceil((w * (1 + v.margin / 100)) / 50) * 50,
          "W",
        );
        daily = ((w * v.load) / v.eff) * v.hours;
      } else daily += sum(k, (r) => r.w * (r.hours ?? 24) * r.n);
    }
  if (id === "upgrade") {
    init = v.price - v.sale;
    daily = v.new * v.hours;
    other = (v.old * v.hours * v.rate * 365) / 12000;
  }
  const annual = (daily * 365 * v.rate) / 1000,
    monthly = annual / 12 + (v.extra || 0);
  add("初期費用", init);
  add("電力使用量", (daily * 365) / 1000, "kWh/年");
  add("初年月間電気代", annual / 12);
  add("初年電気代", annual);
  add("初年月額（維持費込）", monthly);
  let total = init,
    match = init <= 0 ? 0 : -1;
  line.push([total, 0]);
  for (let y = 0; y < v.years; y++) {
    const fee = (annual * (1 + (v.rise || 0) / 100) ** y) / 12 + (v.extra || 0);
    for (let m = 1; m <= 12; m++) {
      total += fee;
      if (match < 0 && total <= other * (12 * y + m) + 1e-7) match = 12 * y + m;
    }
    line.push([total, other * 12 * (y + 1)]);
  }
  const compare = !!(g.disks || g.machines || id === "upgrade");
  let hint = "";
  if (compare) {
    const diff = other * 12 * v.years - total;
    add("比較先の総額", other * 12 * v.years);
    add("差額（＋は自宅・新PCが安い）", diff);
    hint =
      "累積費用が比較先以下になる最初の月：" +
      (match < 0 ? "期間内なし" : match === 0 ? "開始時" : match + "か月目");
  }
  return finish(v.years + "年間の総額", total, "円", hint);
}
