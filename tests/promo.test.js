const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function parsePngChunks(buf) {
    assert.ok(buf.length >= 33, 'PNG buffer too short');
    assert.ok(buf.subarray(0, 8).equals(PNG_SIGNATURE), 'Invalid PNG signature');

    const chunks = [];
    let offset = 8;
    while (offset + 12 <= buf.length) {
        const length = buf.readUInt32BE(offset);
        const type = buf.subarray(offset + 4, offset + 8).toString('ascii');
        const data = buf.subarray(offset + 8, offset + 8 + length);
        chunks.push({ type, data });
        offset += 12 + length;
        if (type === 'IEND') break;
    }
    return chunks;
}

const PROMO_TILES = [
    { file: 'local_time_promo_small_440x280.png', width: 440, height: 280 },
    { file: 'local_time_promo_large_920x680.png', width: 920, height: 680 },
    { file: 'local_time_promo_marquee_1400x560.png', width: 1400, height: 560 },
];

for (const tile of PROMO_TILES) {
    test(`${tile.file} is a ${tile.width}x${tile.height} 24-bit PNG without alpha`, () => {
        const filePath = path.join(__dirname, '..', 'screenshots', tile.file);
        const buf = fs.readFileSync(filePath);
        const chunks = parsePngChunks(buf);

        const ihdr = chunks.find((c) => c.type === 'IHDR');
        assert.ok(ihdr, 'Missing IHDR chunk');
        assert.equal(ihdr.data.length, 13, 'Unexpected IHDR length');

        const width = ihdr.data.readUInt32BE(0);
        const height = ihdr.data.readUInt32BE(4);
        const bitDepth = ihdr.data.readUInt8(8);
        const colorType = ihdr.data.readUInt8(9);

        assert.equal(width, tile.width, `${tile.file} width`);
        assert.equal(height, tile.height, `${tile.file} height`);
        assert.equal(bitDepth, 8, `${tile.file} must be 8 bits per channel`);
        assert.equal(colorType, 2, `${tile.file} must be RGB (color type 2, no alpha)`);
        assert.ok(!chunks.some((c) => c.type === 'tRNS'), `${tile.file} must not contain tRNS alpha chunk`);
        assert.ok(chunks.some((c) => c.type === 'IDAT'), `${tile.file} missing image data`);
        assert.ok(chunks.some((c) => c.type === 'IEND'), `${tile.file} missing IEND chunk`);
    });
}
