/* Skip.js - 面倒な儀式をスキップして、すぐにロジックを書くためのライブラリ */
(function (global, factory) {
    const Skip = factory();
    if (typeof module === 'object' && module.exports) {
        module.exports = Skip;
    }
    global.Skip = Skip;
})(typeof window !== 'undefined' ? window : globalThis, function () {
    'use strict';

    const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const $ = (selector) => document.querySelector(selector);
    const $$ = (selector) => document.querySelectorAll(selector);

    // <head> で読み込まれても落ちないよう、DOM の準備ができるまで待つ。
    // すでに読み込み済みなら即座に解決する。
    const whenDomReady = () => {
        if (document.readyState !== 'loading') return Promise.resolve();
        return new Promise((resolve) => {
            document.addEventListener('DOMContentLoaded', resolve, { once: true });
        });
    };

    const updateMeta = (name, content) => {
        if (!content) return;
        let meta;
        if (name === 'charset') {
            meta = document.querySelector('meta[charset]');
            if (!meta) {
                meta = document.createElement('meta');
                document.head.prepend(meta);
            }
            meta.setAttribute('charset', content);
            return;
        }
        meta = document.querySelector(`meta[name="${name}"]`);
        if (!meta) {
            meta = document.createElement('meta');
            meta.setAttribute('name', name);
            document.head.appendChild(meta);
        }
        meta.content = content;
    };

    const Skip = {
        version: '0.2.0',

        start: async function (config = {}) {
            const defaults = {
                targetId: 'special_start',
                lang: 'ja',
                title: 'SkipJS App',
                charset: 'UTF-8',
                viewport: 'width=device-width, initial-scale=1.0',
                themeColor: '#ffffff',
                autoClear: false,
            };

            const settings = { ...defaults, ...config };

            await whenDomReady();

            if (settings.lang) document.documentElement.lang = settings.lang;
            if (settings.title) document.title = settings.title;

            // 注意: charset はパース後に書き換えても再デコードされない。
            // ここでは meta タグの宣言をそろえるだけなので、文字コード自体は
            // HTML ファイルの保存形式とサーバーの Content-Type で決まる。
            updateMeta('charset', settings.charset);
            updateMeta('viewport', settings.viewport);
            updateMeta('theme-color', settings.themeColor);

            let target = document.getElementById(settings.targetId);
            if (!target) {
                console.warn(`Skip.js: <div id="${settings.targetId}"> was not found. It will be created directly under the body.`);
                target = document.createElement('div');
                target.id = settings.targetId;
                document.body.appendChild(target);
            }

            if (settings.autoClear) target.innerHTML = '';

            const print = (html) => {
                const div = document.createElement('div');
                div.innerHTML = html;
                target.appendChild(div);
            };

            const helpers = { print, sleep, $, $$ };

            if (config.run && typeof config.run === 'function') {
                try {
                    await config.run(helpers);
                } catch (e) {
                    console.error('Skip.js Error:', e);
                    const message = e instanceof Error ? e.message : String(e);
                    const div = document.createElement('div');
                    div.style.color = 'red';
                    div.style.fontWeight = 'bold';
                    // innerHTML ではなく textContent で入れるので、
                    // メッセージ中の HTML がそのまま描画されることはない。
                    div.textContent = `Error: ${message}`;
                    target.appendChild(div);
                }
            }
        },
    };

    return Skip;
});
