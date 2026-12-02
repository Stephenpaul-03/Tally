import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";

export const MAX_BACKUP_BYTES = 64 * 1024 * 1024;
const MAX_ENTRIES = 1024;
const entryName = /^[\p{L}\p{N}-]+(?:\/[\p{L}\p{N}-]+)?\.json$/iu;

function validateName(name: string, names: Set<string>) {
  const key = name.normalize("NFC").toLowerCase();
  if (!entryName.test(name) || name.length > 200 || names.has(key)) {
    throw Error("The ZIP contains an unsafe or duplicate entry name.");
  }
  names.add(key);
}

export function writeBackupArchive(entries: ReadonlyMap<string, string>): Uint8Array {
  if (!entries.size || entries.size > MAX_ENTRIES) throw Error("Invalid number of backup entries.");
  const names = new Set<string>();
  const files: Record<string, Uint8Array> = {};
  let total = 22;
  for (const [name, text] of entries) {
    validateName(name, names);
    const bytes = strToU8(text);
    total += bytes.length + name.length * 2 + 100;
    if (total > MAX_BACKUP_BYTES) throw Error("The backup ZIP exceeds 64 MB. Export fewer sections or a shorter date range.");
    files[name] = bytes;
  }
  return zipSync(files, { level: 0 });
}

/** Accept the stored JSON ZIPs emitted by Tally and check their structure before extraction. */
export function readBackupArchive(bytes: Uint8Array): Map<string, string> {
  if (bytes.length < 22 || bytes.length > MAX_BACKUP_BYTES) throw Error("Invalid backup ZIP size.");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const end = bytes.length - 22;
  try {
    if (view.getUint32(end, true) !== 0x06054b50 || view.getUint32(end + 4, true) ||
        view.getUint16(end + 20, true)) throw Error();
    const count = view.getUint16(end + 10, true);
    const central = view.getUint32(end + 16, true);
    if (!count || count > MAX_ENTRIES || view.getUint16(end + 8, true) !== count ||
        central + view.getUint32(end + 12, true) !== end) throw Error();
    const names = new Set<string>();
    const sizes = new Map<string, number>();
    let cursor = central;
    let previousEnd = 0;
    for (let index = 0; index < count; index++) {
      if (cursor + 46 > end || view.getUint32(cursor, true) !== 0x02014b50) throw Error();
      const flags = view.getUint16(cursor + 8, true);
      const size = view.getUint32(cursor + 20, true);
      const length = view.getUint16(cursor + 28, true);
      const local = view.getUint32(cursor + 42, true);
      const next = cursor + 46 + length + view.getUint16(cursor + 30, true) + view.getUint16(cursor + 32, true);
      if (next > end || (flags & ~0x0800) || view.getUint16(cursor + 10, true) ||
          size !== view.getUint32(cursor + 24, true) || local !== previousEnd || local + 30 > central ||
          view.getUint32(local, true) !== 0x04034b50 || view.getUint16(local + 6, true) !== flags ||
          view.getUint16(local + 8, true) || view.getUint16(local + 26, true) !== length ||
          view.getUint32(local + 18, true) !== size || view.getUint32(local + 22, true) !== size) throw Error();
      const start = local + 30 + length + view.getUint16(local + 28, true);
      previousEnd = start + size;
      if (previousEnd > central) throw Error();
      const name = strFromU8(bytes.subarray(cursor + 46, cursor + 46 + length));
      if (name !== strFromU8(bytes.subarray(local + 30, local + 30 + length))) throw Error();
      validateName(name, names);
      const crc = view.getUint32(cursor + 16, true);
      if (crc !== view.getUint32(local + 14, true) || crc !== crc32(bytes.subarray(start, previousEnd)))
        throw Error("A backup ZIP entry is corrupted.");
      sizes.set(name, size);
      cursor = next;
    }
    if (cursor !== end || previousEnd !== central) throw Error();
    const entries = unzipSync(bytes);
    return new Map(Array.from(sizes, ([name, size]) => {
      const payload = entries[name];
      if (!payload || payload.length !== size) throw Error();
      return [name, strFromU8(payload)];
    }));
  } catch (error) {
    throw Error(error instanceof Error && error.message ? error.message : "The file is damaged or uses an unsupported ZIP format.");
  }
}

const crcTable = Uint32Array.from({ length: 256 }, (_, byte) => {
  for (let bit = 0; bit < 8; bit++) byte = (byte >>> 1) ^ ((byte & 1) ? 0xedb88320 : 0);
  return byte;
});

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 0xff];
  return (crc ^ 0xffffffff) >>> 0;
}
