// 사진 묶음(.zip)을 브라우저에서 만든다. JPG는 이미 압축된 파일이라 다시 압축하지 않고 그대로 담는다.

const TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of data) c = TABLE[(c ^ b) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** 파일 이름은 영문·숫자만 쓴다 */
export function zip(files: { name: string; data: Uint8Array<ArrayBuffer> }[], now = new Date()): Blob {
  const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
  const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  const body: BlobPart[] = [], index: BlobPart[] = [];
  let at = 0, indexSize = 0;
  for (const { name, data } of files) {
    const label = new TextEncoder().encode(name);
    // 두 곳(파일 앞, 맨 뒤 목록)에 똑같이 들어가는 부분: 버전 ~ 이름 길이 ~ 추가 칸 길이
    const common = new DataView(new ArrayBuffer(26));
    [20, 0, 0, time, date].forEach((v, i) => common.setUint16(i * 2, v, true));
    [crc32(data), data.length, data.length].forEach((v, i) => common.setUint32(10 + i * 4, v, true));
    common.setUint16(22, label.length, true);

    const mark = new DataView(new ArrayBuffer(4));
    mark.setUint32(0, 0x04034b50, true);
    body.push(mark.buffer, common.buffer, label, data);

    const head = new DataView(new ArrayBuffer(6));
    head.setUint32(0, 0x02014b50, true);
    head.setUint16(4, 20, true);
    const tail = new DataView(new ArrayBuffer(14));
    tail.setUint32(10, at, true);
    index.push(head.buffer, common.buffer, tail.buffer, label);

    at += 30 + label.length + data.length;
    indexSize += 46 + label.length;
  }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, indexSize, true);
  end.setUint32(16, at, true);
  return new Blob([...body, ...index, end.buffer], { type: "application/zip" });
}
