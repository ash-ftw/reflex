import { THEME_SCRIPT } from "./theme";

export function renderErrorPage(): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>This page didn't load</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <script>${THEME_SCRIPT}</script>
    <style>
      :root { color-scheme: light; --bg: #f7f8f8; --card: #fff; --ink: #171918; --soft: #4a4f4d; --line: rgb(23 25 24 / 0.22); }
      :root.dark { color-scheme: dark; --bg: #141515; --card: #1a1b1b; --ink: #ededeb; --soft: #b0b4b2; --line: rgb(237 237 235 / 0.22); }
      body { font: 16px/1.5 "Instrument Sans", system-ui, sans-serif; background: var(--bg); color: var(--ink); display: grid; place-items: center; min-height: 100vh; margin: 0; padding: 24px; box-sizing: border-box; }
      .card { max-width: 400px; width: 100%; }
      h1 { font-size: 30px; line-height: 1.15; font-weight: 500; letter-spacing: -0.02em; margin: 0 0 12px; }
      p { color: var(--soft); margin: 0 0 24px; }
      .actions { display: flex; gap: 12px; flex-wrap: wrap; }
      a, button { padding: 8px 16px; border-radius: 10px; font-family: inherit; font-size: 14px; font-weight: 500; line-height: 22px; cursor: pointer; text-decoration: none; border: 1px solid var(--line); }
      .primary { background: var(--ink); color: var(--bg); border-color: var(--ink); }
      .secondary { background: var(--card); color: var(--ink); }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>This page didn't load</h1>
      <p>Something went wrong on our end. You can try refreshing or head back home.</p>
      <div class="actions">
        <button class="primary" onclick="location.reload()">Try again</button>
        <a class="secondary" href="/">Go home</a>
      </div>
    </div>
  </body>
</html>`;
}
