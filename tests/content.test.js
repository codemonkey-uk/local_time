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
    assert.doesNotThrow(() => context.checkSelection());

    context.popup_div = { style: { display: 'block' } };
    context.checkSelection();
    assert.equal(context.popup_div.style.display, 'none');
});

test('repositions the tooltip as the selected text scrolls', () => {
    const listeners = {};
    let bottom = 40;
    const selection = {
        anchorNode: {},
        focusNode: {},
        isCollapsed: false,
        toString: () => '2 UTC',
        getRangeAt: () => ({
            getBoundingClientRect: () => ({ width: 100, left: 20, bottom }),
        }),
    };
    function createElement() {
        const element = {
            children: [],
            style: {},
            appendChild(child) {
                this.children.push(child);
            },
            removeChild(child) {
                this.children.splice(this.children.indexOf(child), 1);
            },
            hasChildNodes() {
                return this.children.length > 0;
            },
        };
        Object.defineProperties(element, {
            childElementCount: { get: () => element.children.length },
            lastChild: { get: () => element.children[element.children.length - 1] },
        });
        return element;
    }
    const context = vm.createContext({
        window: {
            getSelection: () => selection,
            addEventListener: (name, listener, options) => {
                listeners[name] = { listener, options };
            },
        },
        document: { body: { appendChild() {} }, createElement },
        MutationObserver: class { observe() {} },
        browser: {
            storage: { local: { get: () => new Promise(() => {}) } },
            runtime: { onMessage: { addListener() {} } },
        },
    });
    for (const file of ['core.js', 'content.js'])
        vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), context);

    context.settings.time_format = '24h';
    context.processContent();
    context.checkSelection();
    assert.equal(context.popup_div.style.top, '46px');

    bottom = 140;
    assert.equal(listeners.scroll.options, true);
    listeners.scroll.listener();
    assert.equal(context.popup_div.style.top, '146px');
});
