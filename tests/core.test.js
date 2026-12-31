const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

// The extension loads core.js as a classic script. Exercise it in that
// form, using UTC and the 24-hour display option for deterministic results.
class UtcDate extends Date {
    getTimezoneOffset() { return 0; }
}
const context = vm.createContext({ Node: { TEXT_NODE: 3 }, Date: UtcDate });
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'core.js'), 'utf8'), context);
context.settings.time_format = '24h';
context.settings.local_zone_str_enabled = false;

function convert(text)
{
    const results = [];
    context.processText(text, (result, found) => results.push([found[0], result]));
    return results;
}

test('keeps manifest versions in sync with Makefile VERSION', () => {
    const makefile = fs.readFileSync(path.join(__dirname, '..', 'makefile'), 'utf8');
    const versionMatch = makefile.match(/^VERSION\s*=\s*(\S+)\s*$/m);
    assert.ok(versionMatch, 'Makefile must define VERSION');
    assert.match(versionMatch[1], /^\d+(?:_\d+)*$/, 'Makefile VERSION must use underscores as separators');
    const expectedVersion = versionMatch[1].replaceAll('_', '.');

    for (const manifestName of ['manifest_v2.json', 'manifest_v3.json']) {
        const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', manifestName), 'utf8'));
        assert.equal(manifest.version, expectedVersion, `${manifestName} version should match Makefile VERSION`);
    }
});

test('rejects out-of-range hours, including the postcode in issue #21', () => {
    for (const text of ['74 CT', '25 UTC', '99:00 GMT', '2500 UTC', '74 pm CT'])
        assert.deepEqual(convert(text), [], text);
});

test('rejects invalid minutes, seconds and times beyond 24:00', () => {
    for (const text of ['12:60 UTC', '12:30:60 UTC', '24:01 UTC', '24:00:01 UTC'])
        assert.deepEqual(convert(text), [], text);
});

test('preserves valid times and documented AM/PM handling', () => {
    for (const [text, expected] of [
        ['0 UTC', '00:00'],
        ['23:59 UTC', '23:59'],
        ['24:00 UTC', '00:00'],
        ['2400 UTC', '00:00'],
        ['12:00 am GMT', '00:00'],
        ['1200 pm GMT', '12:00'],
        ['1300 pm GMT', '13:00'],
        ['7 CT', '13:00'],
        ['2:30 pm UTC', '14:30'],
        ['23:30 PST', '07:30'],
        ['7:30:59 UTC', '07:30']
    ])
        assert.deepEqual(convert(text), [[text, expected]], text);
});

test('does not split AM/PM-prefixed zone abbreviations into markers', () => {
    for (const [text, expected] of [
        ['00:30 AMST', '03:30'],
        ['7:15 PMDT', '09:15'],
        ['7:15 PMST', '10:15']
    ])
        assert.deepEqual(convert(text), [[text, expected]], text);
});

test('converts spelled-out North American zone names', () => {
    for (const [text, expected] of [
        ['10.00 am Pacific Standard Time', '18:00'],
        ['10 am pacific daylight time', '17:00'],
        ['10 am CENTRAL STANDARD TIME', '16:00'],
        ['7:30 pm Eastern Daylight Time', '23:30']
    ])
        assert.deepEqual(convert(text), [[text, expected]], text);

    for (const text of ['10 am Pacific timeout', '10 am pst', '10 am Pacific']) {
        assert.deepEqual(convert(text), [], text);
    }
});

test('uses the current date for a zone without Standard or Daylight', () => {
    try {
        for (const [now, expected] of [
            ['2026-01-15T18:00:00Z', '18:00'],
            ['2026-07-15T18:00:00Z', '17:00']
        ]) {
            context.Date = class extends UtcDate {
                constructor() {
                    super(now);
                }
            };
            const text = '10.00 am Pacific time';
            assert.deepEqual(convert(text), [[text, expected]], now);
        }
    } finally {
        context.Date = UtcDate;
    }
});

test('skips an invalid match without swallowing the subsequent valid time', () => {
    assert.deepEqual(convert('74 CT; meet at 7:30 UTC'), [['7:30 UTC', '07:30']]);
});

test('inline annotation preserves a postcode and adds the valid conversion', () => {
    const node = { nodeType: 3, parentNode: { nodeName: 'P' }, nodeValue: '74 CT; meet at 7:30 UTC' };
    context.replaceText(node);
    assert.equal(node.textContent, '74 CT; meet at 7:30 UTC (07:30)');
});
