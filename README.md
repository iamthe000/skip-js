# Skip.js

![Skip.js logo](logo.png)

面倒な儀式をスキップして、すぐにロジックを書くためのライブラリです。

This is a library for skipping the tedious ceremony of setting up a basic HTML page and getting straight to writing your JavaScript logic.

デモ: [demo.html](demo.html)（リポジトリをダウンロードしてブラウザで開いてください）

## Features

- **Boilerplate Automation**: Automatically sets up the HTML document's `lang`, `title`, `viewport`, and `theme-color`.
- **Load Anywhere**: Safe to load from `<head>`; `Skip.start()` waits for `DOMContentLoaded` before touching the body.
- **No Global Pollution**: Only exposes a single `Skip` object to the global namespace.
- **Helper Functions**: Provides convenient helper functions (`$`, `$$`, `sleep`, `print`) within a `run` function.
- **TypeScript Support**: Includes a `skip.d.ts` file for type definitions and autocompletion in modern editors.
- **ESM / CommonJS**: Works as a classic script, an ES module, and via `require()`.

## Installation

### CDN (classic script)

```html
<script src="https://cdn.jsdelivr.net/gh/iamthe000/skip-js@main/skip.js"></script>
```

### CDN (ES module)

```html
<script type="module">
    import Skip from "https://cdn.jsdelivr.net/gh/iamthe000/skip-js@main/skip.mjs";
    Skip.start({ run: async ({ print }) => print("<h1>Hello, Skip.js!</h1>") });
</script>
```

### Local file

Download `skip.js` from this repository and include it directly:

```html
<script src="skip.js"></script>
```

### npm (from GitHub)

```sh
npm install github:iamthe000/skip-js
```

```js
import Skip from "skip-js";
// or: const Skip = require("skip-js");
```

## Usage

Call `Skip.start()` and pass a configuration object. The main logic of your application goes inside the `run` function.

```html
<div id="app"></div>

<script src="skip.js"></script>
<script>
    Skip.start({
        targetId: "app", // The ID of the element where content will be rendered
        title: "My Skip.js App",
        run: async ({ print, sleep, $ }) => {
            print("<h1>Hello, Skip.js!</h1>");

            await sleep(1000);
            print("<p>This message appeared after 1 second.</p>");

            const appDiv = $("#app");
            appDiv.style.border = "1px solid black";
            appDiv.style.padding = "1em";
        }
    });
</script>
```

If the element named by `targetId` does not exist, it is created directly under `<body>`.

## Configuration

The `Skip.start` function accepts a configuration object with the following optional properties:

| Option       | Type       | Default                 | Description                                                                                             |
|--------------|------------|-------------------------|---------------------------------------------------------------------------------------------------------|
| `targetId`   | `string`   | `'special_start'`       | The `id` of the HTML element where `print()` will render content. If not found, it will be created.     |
| `lang`       | `string`   | `'ja'`                  | Sets the `lang` attribute of the `<html>` tag.                                                          |
| `title`      | `string`   | `'SkipJS App'`          | Sets the document's title.                                                                              |
| `charset`    | `string`   | `'UTF-8'`               | Sets the `<meta charset>` declaration. Note: changing it after parsing does not re-decode the page; the actual encoding is decided by the file itself and the server's `Content-Type`. |
| `viewport`   | `string`   | `'width=device-width, initial-scale=1.0'` | Sets the viewport meta tag for responsive design.                                       |
| `themeColor` | `string`   | `'#ffffff'`             | Sets the `theme-color` meta tag.                                                                        |
| `autoClear`  | `boolean`  | `false`                 | If `true`, clears the `innerHTML` of the target element before running.                                   |
| `run`        | `function` | `undefined`             | An `async` function containing your application's logic. It receives an object with helper functions.   |

## Helper Functions

The `run` function receives an object containing the following helper functions:

| Function | Signature                                | Description                                               |
|----------|------------------------------------------|-----------------------------------------------------------|
| `print`  | `(html: string) => void`                 | Renders an HTML string inside the `targetId` element.     |
| `sleep`  | `(ms: number) => Promise<void>`          | Pauses execution for a specified number of milliseconds.  |
| `$`      | `(selector: string) => HTMLElement \| null`  | A shortcut for `document.querySelector`.              |
| `$$`     | `(selector: string) => NodeListOf<HTMLElement>` | A shortcut for `document.querySelectorAll`.        |

Errors thrown inside `run` are shown in red inside the target element. The message is inserted as text, so HTML inside an error message is never rendered as markup.

## Development

```sh
npm test   # node --test (no dependencies)
```

## License

MIT
