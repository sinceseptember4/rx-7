import { convert } from "./convert";
self.onmessage = async ({ data: { id, a, b, mode } }) => {
  try {
    postMessage({ result: await convert(id, a, b, mode) });
  } catch (e) {
    postMessage({
      error: e instanceof Error ? e.message : "入力を確認してください",
    });
  }
};
