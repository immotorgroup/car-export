// 번호판 찾기. 화면이 멈추지 않도록 따로 돌고, 사진은 기기 밖으로 나가지 않는다.
import * as ort from "./ort.wasm.min.mjs";

const SIZE = 640;
ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = new URL("./", import.meta.url).href;
const session = ort.InferenceSession.create(new URL("plate-640.onnx", import.meta.url).href, { executionProviders: ["wasm"] });
session.catch(() => {});

self.onmessage = async ({ data: { id, pixels } }) => {
  try {
    const s = await session;
    const area = SIZE * SIZE;
    const input = new Float32Array(area * 3);
    for (let i = 0; i < area; i++) for (let c = 0; c < 3; c++) input[i + c * area] = pixels[i * 4 + c] / 255;
    const out = await s.run({ [s.inputNames[0]]: new ort.Tensor("float32", input, [1, 3, SIZE, SIZE]) });
    const { data } = out[s.outputNames[0]];
    // 한 줄에 7개: 사진 번호, x1, y1, x2, y2, 종류, 확신도
    const boxes = [];
    for (let i = 0; i + 6 < data.length; i += 7) boxes.push([data[i + 1], data[i + 2], data[i + 3], data[i + 4], data[i + 6]]);
    self.postMessage({ id, boxes });
  } catch (e) {
    self.postMessage({ id, error: String(e) });
  }
};
