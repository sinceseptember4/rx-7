export const name = "エンジニアの気まぐれ。";
export const sns = "https://x.com/sinceseptember4";
export const bio =
  "こんにちは、sinceseptember4です。開発中につまずいたことや、あとでもう一度読みたい手順をここにまとめています。作業の合間にさっと使える小さなツールも作っています。";
export const photos = [
  "1513407030348-c983a97b98d8",
  "1519608487953-e999c86e7455",
  "1519501025264-65ba15a82390",
].map((id) => "/photos/" + id + ".jpg");
export const tools = [
  ["json", "JSON整形・検証", "インデントの調整と圧縮"],
  ["sql", "SQL整形", "3種類のSQL方言に対応"],
  ["diff", "テキスト差分", "2つの文章を行単位で比較"],
  ["csv-json", "CSV ⇄ JSON", "表データを相互変換"],
  ["base64", "Base64", "UTF-8テキストを変換"],
  ["uuid", "UUID生成", "バージョン4を一括生成"],
  ["ip-cidr", "IP / CIDR", "IPv4のアドレス範囲を計算"],
  ["unix-time", "Unix時刻", "日時とタイムスタンプを変換"],
  ["url-encode", "URLエンコード", "URLの一部分を変換"],
];
export const offers: Record<
  string,
  { label: string; url: string; enabled: boolean }
> = {};
export const ads = { enabled: false, client: "", home: "", article: "" };
