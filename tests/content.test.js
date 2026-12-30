const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

test('a detached frame with no selection hides any existing tooltip', () => {
    const context = vm.createContext({
        window: { getSelection: () => null, addEventListener() {} },
        document: { body: {} },
        MutationObserver: class { observe() {} },
        browser: {
            storage: { local: { get: async () => ({}) } },
            runtime: { onMessage: { addListener() {} } },
        },
    });
    for (const file of ['core.js', 'content.js'])
        vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), context);

    context.settings.feature_tooltips = true;
    context.checkSelection();
    assert.equal(context.popup_div, null);

    context.popup_div = { style: { display: 'block' } };
    context.checkSelection();
    assert.equal(context.popup_div.style.display, 'none');
});
