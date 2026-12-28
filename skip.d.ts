export interface Helper {
    print: (html: string) => void;
    sleep: (ms: number) => Promise<void>;
    $<T extends HTMLElement = HTMLElement>(selector: string): T | null;
    $$<T extends HTMLElement = HTMLElement>(selector: string): NodeListOf<T>;
}

export interface Config {
    targetId?: string;
    lang?: string;
    title?: string;
    /**
     * Sets the `<meta charset>` declaration. Note that changing it after the
     * document has been parsed does not re-decode the page; the actual
     * encoding is decided by the file itself and the server's Content-Type.
     */
    charset?: string;
    viewport?: string;
    themeColor?: string;
    autoClear?: boolean;
    run?: (helpers: Helper) => Promise<void> | void;
}

export declare function start(config?: Config): Promise<void>;

declare const Skip: {
    version: string;
    start: typeof start;
};

export default Skip;
export as namespace Skip;
