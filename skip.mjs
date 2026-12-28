// ESM entry point. skip.js 本体を読み込み、グローバルに置かれた Skip を再公開する。
import './skip.js';

const Skip = globalThis.Skip;

export const start = (config) => Skip.start(config);
export default Skip;
