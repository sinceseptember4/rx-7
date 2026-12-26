import models from "./prices.json";
export type Field = [string, string, string, number, number?, string[]?];
export type Row = Record<string, number>;
export type Group = {
  name: string;
  fields: Field[];
  rows: number[][];
  names?: string[];
  fixed?: boolean;
};
export type Plan = {
  title: string;
  desc: string;
  fields: Field[];
  groups: Record<string, Group>;
  note: string;
};
const yen = "円",
  monthly = "円/月";
const years: Field = ["years", "比較期間", "年", 5, 30];
const power: Field = ["rate", "電気料金", "円/kWh", 31];
const hours: Field = ["hours", "稼働時間", "時間/日", 24, 24];
const cost: Field = ["price", "購入額", yen, 0];
const watts: Field = ["w", "平均電力", "W", 0];
const qty: Field = ["n", "台数", "台", 1, 10000];
const cloud: Field = ["cloud", "クラウド保存料", monthly, 3000];
const vps: Field = ["vps", "比較するVPS合計", monthly, 2000];
const electricity = [
  power,
  years,
  ["rise", "電気単価の上昇率", "%/年", 0, 50] as Field,
];
const machines: Group = {
  name: "サーバー",
  fields: [cost, watts, hours, qty],
  rows: [[50000, 45, 24, 1]],
};
const gear: Group = {
  name: "ネットワーク機器",
  fields: [
    [
      "kind",
      "種類",
      "",
      0,
      5,
      [
        "ルーター",
        "スイッチ",
        "無線AP",
        "LANケーブル",
        "UPS（損失分）",
        "その他",
      ],
    ],
    cost,
    watts,
    qty,
  ],
  rows: [
    [0, 12000, 9, 1],
    [1, 5000, 5, 1],
    [3, 800, 0, 4],
  ],
};
const disks: Group = {
  name: "HDD",
  fields: [["tb", "容量", "TB", 8], cost],
  rows: Array.from({ length: 4 }, () => [8, 25000]),
};
const nas: Field[] = [
  [
    "raid",
    "構成",
    "",
    2,
    4,
    ["RAID 0", "RAID 1", "RAID 5", "RAID 6", "RAID 10"],
  ],
  ["unit", "表示単位", "", 0, 1, ["TB", "TiB"]],
  ["box", "NAS本体", yen, 60000],
  ["nasW", "NAS全体の平均電力", "W", 35],
  ["photo", "写真1枚", "MB", 5],
  ["movie", "動画1本", "GB", 4],
];
const extra: Field = ["extra", "追加の回線・維持費", monthly, 0];
const raidNote =
  "最小ドライブ容量に統一し、RAID 1 は全台ミラー、10 は2台ずつのミラーを想定。ファイルシステムの消費分は除外。RAIDだけでは誤削除や災害に備えられないため、別途バックアップを。";
const storage: Group = {
  name: "保存プラン",
  fields: [
    ["size", "容量/口", "GB", 2000],
    ["fee", "月額/口", yen, 1200],
    ["setup", "初期費/口", yen, 0],
  ],
  rows: [
    [2000, 1200, 0],
    [5000, 2500, 0],
    [1000, 700, 0],
  ],
};
export const plans: Record<string, Plan> = {
  infrastructure: {
    title: "自宅インフラ総合見積もり",
    desc: "自宅サーバー・NAS・ネットワークをまとめてクラウドと比較",
    fields: [...electricity, extra, vps, cloud, ...nas],
    groups: { machines, gear, disks },
    note:
      "サーバーの台数と機器構成に合わせて比較先の料金も変更してください。NASは24時間稼働。" +
      raidNote,
  },
  server: {
    title: "自宅サーバー vs VPS",
    desc: "電気代と本体価格から元が取れる時期を試算",
    fields: [...electricity, extra, vps],
    groups: { machines, gear: { ...gear, rows: [] } },
    note: "VPS料金は全台分の合計です。自宅側の回線費は追加分のみ入力。UPSは接続機器と重複しない損失分を入力します。",
  },
  nas: {
    title: "NAS・RAID 容量計算",
    desc: "混在ディスクの実効容量とクラウド保存費を比較",
    fields: [...electricity, cloud, ...nas],
    groups: { disks },
    note: raidNote,
  },
  network: {
    title: "ネットワーク構築費",
    desc: "ルーターから配線・UPSまで積み上げて計算",
    fields: [...electricity, extra, ["work", "設置工事費", yen, 15000]],
    groups: { gear },
    note: "全台24時間稼働。配線の電力は0 W、UPSは損失分のみ入力してください。",
  },
  pc: {
    title: "自作PC見積もり",
    desc: "パーツ代・電源容量の目安・電気代を試算",
    fields: [
      power,
      years,
      ["hours", "稼働時間", "時間/日", 6, 24],
      ["load", "平均負荷", "%", 35, 100],
      ["eff", "電源効率", "%", 90, 100],
      ["margin", "電源の余裕", "%", 30, 200],
    ],
    groups: {
      parts: {
        name: "パーツ",
        fields: [
          [
            "kind",
            "種類",
            "",
            0,
            7,
            [
              "CPU",
              "GPU",
              "マザーボード",
              "メモリ",
              "SSD",
              "ケース",
              "電源",
              "その他",
            ],
          ],
          cost,
          ["w", "最大電力", "W", 0],
          qty,
        ],
        rows: [
          [0, 35000, 105, 1],
          [1, 60000, 220, 1],
          [2, 18000, 45, 1],
          [3, 6000, 5, 2],
          [4, 10000, 8, 1],
          [5, 9000, 5, 1],
          [6, 13000, 0, 1],
        ],
      },
    },
    note: "最大電力の合計に余裕を加え50W単位で切り上げます。瞬間負荷やコネクタ条件はメーカーの推奨も確認してください。",
  },
  ai: {
    title: "生成AI API料金比較",
    desc: "入力・出力トークンと為替からモデル別の月額を比較",
    fields: [
      ["calls", "リクエスト", "回/日", 1000],
      ["input", "入力", "token/回", 2000],
      ["output", "出力（推論含む）", "token/回", 500],
      ["fx", "為替", "円/USD", 150],
      ["days", "利用日数", "日/月", 30, 31],
    ],
    groups: {
      models: {
        name: "モデル",
        fixed: true,
        names: models.map((m) => m.name),
        fields: [
          ["on", "比較", "", 1, 1, ["除外", "対象"]],
          ["i", "入力", "$/百万", 0],
          ["o", "出力", "$/百万", 0],
        ],
        rows: models.map((m) => [1, m.input, m.output]),
      },
    },
    note: "2026-12-26 公式料金表参照。標準の短文テキスト・キャッシュなし、DeepSeek はピーク時。長文の段階料金、無料枠、ツール利用料、税は含みません。",
  },
  storage: {
    title: "クラウドストレージ比較",
    desc: "必要な容量とプラン単価から年間費を比較",
    fields: [years, ["gb", "必要容量", "GB", 3200]],
    groups: { storage },
    note: "各プランを必要な口数だけ契約できる想定。1 TB = 1,000 GB。転送量課金は含みません。",
  },
  vps: {
    title: "VPSスペック・料金比較",
    desc: "CPU・メモリ・SSDの必要量から台数と月額を比較",
    fields: [
      years,
      ["cpu", "必要vCPU", "コア", 4],
      ["ram", "必要メモリ", "GB", 8],
      ["gb", "必要SSD", "GB", 160],
    ],
    groups: {
      hosts: {
        name: "VPSプラン",
        fields: [
          ["cpu", "vCPU", "コア", 2],
          ["ram", "メモリ", "GB", 4],
          ["size", "SSD", "GB", 100],
          ["fee", "月額/台", yen, 1200],
          ["setup", "初期費/台", yen, 0],
        ],
        rows: [
          [2, 4, 100, 1200, 0],
          [4, 8, 200, 2300, 0],
          [8, 16, 400, 4200, 0],
        ],
      },
    },
    note: "複数台に処理とデータを分割できる想定。CPU性能差・冗長化・転送量は別途考慮してください。",
  },
  web: {
    title: "Webサービス運営費",
    desc: "ドメイン・サーバー・DB・転送料金を合算",
    fields: [
      ["domain", "ドメイン", "円/年", 1800],
      ["pv", "月間PV", "回", 100000],
      ["mb", "転送量", "MB/PV", 2],
      ["free", "無料転送枠", "GB/月", 100],
      ["per", "超過単価", "円/GB", 12],
    ],
    groups: {
      services: {
        name: "サービス",
        fields: [
          [
            "kind",
            "種類",
            "",
            0,
            5,
            ["サーバー", "DB", "CDN", "ストレージ", "メール", "その他"],
          ],
          ["fee", "月額単価", yen, 1000],
          ["n", "数量", "個", 1, 10000],
        ],
        rows: [
          [0, 1200, 1],
          [1, 800, 1],
        ],
      },
    },
    note: "ドメイン年額は12分割。転送量は10進単位で、無料枠を超えた部分に課金します。",
  },
  transfer: {
    title: "データ転送時間",
    desc: "回線速度と実効率から完了時間を計算",
    fields: [
      ["gb", "データ量", "GB", 100],
      ["speed", "回線速度", "Mbps", 1000],
      ["eff", "実効率", "%", 80, 100],
    ],
    groups: {},
    note: "1 GB = 8,000 Mb。転送中の速度は一定と仮定しています。",
  },
  labor: {
    title: "開発工数・人件費",
    desc: "人月と原価から目標利益率に必要な見積額を逆算",
    fields: [
      ["days", "月間稼働日", "日", 20, 31],
      ["hours", "1日の作業時間", "時間", 8, 24],
      ["margin", "目標粗利率", "%", 25, 99.99],
      ["extra", "その他原価", yen, 0],
    ],
    groups: {
      staff: {
        name: "担当",
        fields: [
          ["kind", "職種", "", 0, 4, ["開発", "設計", "PM", "QA", "その他"]],
          ["n", "人数", "人", 2, 10000],
          ["months", "期間", "か月", 3],
          ["usage", "稼働率", "%", 100, 100],
          ["fee", "原価", "円/人月", 600000],
        ],
        rows: [[0, 2, 3, 100, 600000]],
      },
    },
    note: "見積額 = 総原価 ÷ (1 − 粗利率)。消費税は含みません。",
  },
  upgrade: {
    title: "PC買い替え損益",
    desc: "消費電力差から買い替え費用の回収期間を算出",
    fields: [
      power,
      years,
      hours,
      ["old", "現行PC", "W", 120],
      ["new", "新PC", "W", 45],
      ["price", "購入額", yen, 80000],
      ["sale", "旧PC売却額", yen, 20000],
    ],
    groups: {},
    note: "同じ稼働時間・同じ電気単価で比較します。故障や性能差は含みません。",
  },
  revenue: {
    title: "ブログ収益予測",
    desc: "月間PVとクリック率・成約率から広告収益を試算",
    fields: [
      ["pv", "月間PV", "回", 10000],
      ["rpm", "広告RPM", "円/千PV", 250],
      ["ctr", "案件クリック率", "%", 2, 100],
      ["cvr", "成約率", "%", 3, 100],
      ["ok", "承認率", "%", 80, 100],
      ["reward", "承認単価", yen, 1500],
      ["fee", "月間経費", yen, 1000],
    ],
    groups: {},
    note: "表示広告と成果報酬を別枠で計算。人数と件数は期待値です。実際の収益を保証するものではありません。",
  },
};
