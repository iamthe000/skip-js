'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const SKIP_PATH = path.join(__dirname, '..', 'skip.js');

// --- 最小限のフェイク DOM -------------------------------------------------

class FakeElement {
    constructor(tagName) {
        this.tagName = tagName.toUpperCase();
        this.children = [];
        this.attributes = {};
        this.style = {};
        this.id = '';
        this.className = '';
        this.content = '';
        this.innerHTML = '';
        this.textContent = '';
        this.parentNode = null;
    }
    setAttribute(name, value) { this.attributes[name] = String(value); }
    getAttribute(name) { return this.attributes[name] ?? null; }
    appendChild(child) {
        child.parentNode = this;
        this.children.push(child);
        return child;
    }
    prepend(child) {
        child.parentNode = this;
        this.children.unshift(child);
        return child;
    }
    *walk() {
        for (const child of this.children) {
            yield child;
            yield* child.walk();
        }
    }
}

function matches(el, selector) {
    let m;
    if ((m = selector.match(/^meta\[charset\]$/))) {
        return el.tagName === 'META' && el.getAttribute('charset') !== null;
    }
    if ((m = selector.match(/^meta\[name="([^"]+)"\]$/))) {
        return el.tagName === 'META' && el.getAttribute('name') === m[1];
    }
    if ((m = selector.match(/^#(.+)$/))) return el.id === m[1];
    if ((m = selector.match(/^\.(.+)$/))) {
        return el.className.split(/\s+/).includes(m[1]);
    }
    return el.tagName === selector.toUpperCase();
}

class FakeDocument {
    constructor() {
        this.readyState = 'complete';
        this.documentElement = new FakeElement('html');
        this.documentElement.lang = '';
        this.head = new FakeElement('head');
        this.body = new FakeElement('body');
        this.title = '';
        this._listeners = {};
    }
    createElement(tagName) { return new FakeElement(tagName); }
    addEventListener(type, fn) {
        (this._listeners[type] ??= []).push(fn);
    }
    fire(type) {
        for (const fn of this._listeners[type] ?? []) fn();
        this._listeners[type] = [];
    }
    *all() {
        yield* this.head.walk();
        if (this.body) yield* this.body.walk();
    }
    querySelector(selector) {
        for (const el of this.all()) if (matches(el, selector)) return el;
        return null;
    }
    querySelectorAll(selector) {
        return [...this.all()].filter((el) => matches(el, selector));
    }
    getElementById(id) {
        for (const el of this.all()) if (el.id === id) return el;
        return null;
    }
}

function loadSkip(document) {
    global.document = document;
    delete require.cache[require.resolve(SKIP_PATH)];
    return require(SKIP_PATH);
}

// --- テスト ---------------------------------------------------------------

test('themeColor が theme-color メタタグに反映される', async () => {
    const document = new FakeDocument();
    const Skip = loadSkip(document);
    await Skip.start({ themeColor: '#1a1a1a', run: async () => {} });
    const meta = document.querySelector('meta[name="theme-color"]');
    assert.ok(meta, 'theme-color メタタグが作られる');
    assert.equal(meta.content, '#1a1a1a');
});

test('既存のメタタグは重複せず更新される', async () => {
    const document = new FakeDocument();
    const Skip = loadSkip(document);
    await Skip.start({ themeColor: '#111111', viewport: 'width=320', run: async () => {} });
    await Skip.start({ themeColor: '#222222', viewport: 'width=640', run: async () => {} });
    const themes = document.querySelectorAll('meta[name="theme-color"]');
    const viewports = document.querySelectorAll('meta[name="viewport"]');
    assert.equal(themes.length, 1);
    assert.equal(themes[0].content, '#222222');
    assert.equal(viewports.length, 1);
    assert.equal(viewports[0].content, 'width=640');
});

test('lang / title / charset メタが設定される', async () => {
    const document = new FakeDocument();
    const Skip = loadSkip(document);
    await Skip.start({ lang: 'en', title: 'Hello', charset: 'UTF-8', run: async () => {} });
    assert.equal(document.documentElement.lang, 'en');
    assert.equal(document.title, 'Hello');
    assert.equal(document.querySelector('meta[charset]').getAttribute('charset'), 'UTF-8');
});

test('<head> で読み込まれても DOMContentLoaded まで待って落ちない', async () => {
    const document = new FakeDocument();
    document.readyState = 'loading';
    document.body = null; // body 生成前
    const Skip = loadSkip(document);

    let ran = false;
    const started = Skip.start({
        targetId: 'app',
        run: async () => { ran = true; },
    });

    await new Promise((resolve) => setTimeout(resolve, 10));
    assert.equal(ran, false, 'DOM 準備前には run しない');

    document.body = new FakeElement('body');
    document.readyState = 'interactive';
    document.fire('DOMContentLoaded');
    await started;

    assert.equal(ran, true);
    assert.ok(document.getElementById('app'), '対象要素が body 直下に作られる');
});

test('対象要素が無ければ作られ、print / $ / $$ が使える', async () => {
    const document = new FakeDocument();
    const Skip = loadSkip(document);
    const warn = console.warn;
    console.warn = () => {};
    try {
        await Skip.start({
            targetId: 'app',
            run: async ({ print, $, $$ }) => {
                print('<p class="x">one</p>');
                const item = document.createElement('span');
                item.className = 'x';
                document.getElementById('app').appendChild(item);
                assert.ok($('#app'));
                assert.equal($$('.x').length, 1);
            },
        });
    } finally {
        console.warn = warn;
    }
    const app = document.getElementById('app');
    assert.ok(app);
    assert.equal(app.children[0].innerHTML, '<p class="x">one</p>');
});

test('autoClear で既存内容が消える', async () => {
    const document = new FakeDocument();
    const app = document.createElement('div');
    app.id = 'app';
    app.innerHTML = '<p>old</p>';
    document.body.appendChild(app);
    const Skip = loadSkip(document);
    await Skip.start({ targetId: 'app', autoClear: true, run: async () => {} });
    assert.equal(app.innerHTML, '');
});

test('エラーメッセージ中の HTML は描画されず文字列として出る', async () => {
    const document = new FakeDocument();
    const Skip = loadSkip(document);
    const error = console.error;
    console.error = () => {};
    try {
        await Skip.start({
            targetId: 'app',
            run: async () => { throw new Error('<img src=x onerror=alert(1)>'); },
        });
    } finally {
        console.error = error;
    }
    const app = document.getElementById('app');
    const shown = app.children[app.children.length - 1];
    assert.equal(shown.textContent, 'Error: <img src=x onerror=alert(1)>');
    assert.equal(shown.innerHTML, '', 'innerHTML 経由では入らない');
});

test('Error 以外が throw されても表示できる', async () => {
    const document = new FakeDocument();
    const Skip = loadSkip(document);
    const error = console.error;
    console.error = () => {};
    try {
        await Skip.start({
            targetId: 'app',
            run: async () => { throw 'boom <b>bold</b>'; },
        });
    } finally {
        console.error = error;
    }
    const app = document.getElementById('app');
    const shown = app.children[app.children.length - 1];
    assert.equal(shown.textContent, 'Error: boom <b>bold</b>');
});

test('sleep が指定時間待つ', async () => {
    const document = new FakeDocument();
    const Skip = loadSkip(document);
    const t0 = Date.now();
    await Skip.start({
        run: async ({ sleep }) => { await sleep(30); },
    });
    assert.ok(Date.now() - t0 >= 25);
});

test('ESM エントリから default / named export が取れる', async () => {
    const document = new FakeDocument();
    global.document = document;
    const mod = await import('../skip.mjs');
    assert.equal(typeof mod.default.start, 'function');
    assert.equal(typeof mod.start, 'function');
    assert.equal(mod.default.version, '0.2.0');
});
