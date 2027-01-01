// 把 .xmind 源文件里的节点文字提取成 Markdown 大纲，作为迁移草稿的输入。
// 纯 Node.js 内置模块实现 ZIP 解压，跨平台免安装 unzip/WSL。
// 用法：node scripts/convert-xmind.mjs <path-to.xmind> [out.md]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';

const input = process.argv[2];
const output = process.argv[3];
if (!input) {
  console.error('用法：node scripts/convert-xmind.mjs <path-to.xmind> [out.md]');
  process.exit(1);
}
if (!existsSync(input)) {
  console.error(`文件不存在：${input}`);
  process.exit(1);
}

/**
 * 从 ZIP Buffer 中按条目名提取文件内容（支持 method 0 Store 与 method 8 Deflate）。
 */
function readZipEntry(buf, entryName) {
  // 从末尾向前查找 End of Central Directory 签名 0x06054b50（最长含 65535 字节注释）
  const minOffset = Math.max(0, buf.length - 65557);
  let eocdOffset = -1;
  for (let i = buf.length - 22; i >= minOffset; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error('无效的 ZIP/XMind 文件：未找到 EOCD 记录');
  }

  const totalEntries = buf.readUInt16LE(eocdOffset + 10);
  let cdOffset = buf.readUInt32LE(eocdOffset + 16);

  for (let i = 0; i < totalEntries; i++) {
    if (buf.readUInt32LE(cdOffset) !== 0x02014b50) {
      throw new Error('无效的 ZIP 中央目录记录');
    }
    const method = buf.readUInt16LE(cdOffset + 10);
    const compressedSize = buf.readUInt32LE(cdOffset + 20);
    const fileNameLen = buf.readUInt16LE(cdOffset + 28);
    const extraLen = buf.readUInt16LE(cdOffset + 30);
    const commentLen = buf.readUInt16LE(cdOffset + 32);
    const localHeaderOffset = buf.readUInt32LE(cdOffset + 42);
    const name = buf.subarray(cdOffset + 46, cdOffset + 46 + fileNameLen).toString('utf8');

    if (name === entryName) {
      if (buf.readUInt32LE(localHeaderOffset) !== 0x04034b50) {
        throw new Error(`无效的本地文件头：${entryName}`);
      }
      const localNameLen = buf.readUInt16LE(localHeaderOffset + 26);
      const localExtraLen = buf.readUInt16LE(localHeaderOffset + 28);
      const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
      const compressed = buf.subarray(dataStart, dataStart + compressedSize);
      if (method === 0) return compressed;
      if (method === 8) return inflateRawSync(compressed);
      throw new Error(`暂不支持的 ZIP 压缩算法：method=${method}`);
    }

    cdOffset += 46 + fileNameLen + extraLen + commentLen;
  }

  return null;
}

let raw;
try {
  const zipBuf = readFileSync(input);
  const entry = readZipEntry(zipBuf, 'content.json');
  if (!entry) {
    throw new Error('压缩包内未找到 content.json（旧版 XMind 可能使用 content.xml，暂未支持）');
  }
  raw = entry.toString('utf8');
} catch (err) {
  console.error(`无法读取 .xmind：${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
}

const sheets = JSON.parse(raw);
const lines = [];

function cleanTitle(t) {
  return String(t ?? '').replace(/\s*\n\s*/g, ' ').trim();
}

function walk(topic, depth) {
  const indent = '  '.repeat(depth);
  lines.push(`${indent}- ${cleanTitle(topic.title)}`);
  for (const child of topic.children?.attached ?? []) walk(child, depth + 1);
}

sheets.forEach((sheet, i) => {
  if (i > 0) lines.push('');
  if (sheets.length > 1) lines.push(`## Sheet ${i + 1}${sheet.title ? '：' + cleanTitle(sheet.title) : ''}`);
  if (sheet.rootTopic) walk(sheet.rootTopic, 0);
});

const md = lines.join('\n') + '\n';
if (output) {
  writeFileSync(output, md);
  console.log(`已写出 ${output}`);
} else {
  process.stdout.write(md);
}
