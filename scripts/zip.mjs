// Packs dist/ into the-shed.zip with index.html at the top level, as Game Jolt needs.
// Written by hand (zip is a simple format) so there is no extra dependency.
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'

const out = process.argv[2] ?? 'the-shed.zip'
const LIMIT_MB = 40
const dist = process.argv[3] ?? 'dist'
const files = fs.readdirSync(dist, { recursive: true, withFileTypes: true })
  .filter(e => e.isFile())
  .map(e => path.join(e.parentPath, e.name))
  .sort()

const parts = []
const directory = []
let offset = 0
for (const file of files) {
  const data = fs.readFileSync(file)
  const packed = zlib.deflateRawSync(data, { level: 9 })
  const name = Buffer.from(path.relative(dist, file).split(path.sep).join('/'))
  const crc = zlib.crc32(data)
  const shared = Buffer.alloc(26)
  shared.writeUInt16LE(20, 0)            // version needed
  shared.writeUInt16LE(0x0800, 2)        // UTF-8 names
  shared.writeUInt16LE(8, 4)             // deflate
  shared.writeUInt16LE(0, 6)             // time
  shared.writeUInt16LE(0x21, 8)          // date: 1980-01-01, so builds are repeatable
  shared.writeUInt32LE(crc, 10)
  shared.writeUInt32LE(packed.length, 14)
  shared.writeUInt32LE(data.length, 18)
  shared.writeUInt16LE(name.length, 22)
  parts.push(Buffer.from([0x50, 0x4b, 3, 4]), shared, name, packed)
  const tail = Buffer.alloc(14)
  tail.writeUInt32LE(offset, 10)
  directory.push(Buffer.concat([Buffer.from([0x50, 0x4b, 1, 2, 20, 0]), shared, tail, name]))
  offset += 4 + 26 + name.length + packed.length
}
const dir = Buffer.concat(directory)
const end = Buffer.alloc(22)
end.writeUInt32LE(0x06054b50, 0)
end.writeUInt16LE(files.length, 8)
end.writeUInt16LE(files.length, 10)
end.writeUInt32LE(dir.length, 12)
end.writeUInt32LE(offset, 16)
fs.writeFileSync(out, Buffer.concat([...parts, dir, end]))

const mb = fs.statSync(out).size / 1048576
console.log(`${out}: ${files.length} files, ${mb.toFixed(2)} MB`)
if (!files.includes(path.join(dist, 'index.html'))) { console.error('No index.html at the top level'); process.exit(1) }
if (mb > LIMIT_MB) { console.error(`Over the ${LIMIT_MB} MB limit`); process.exit(1) }
