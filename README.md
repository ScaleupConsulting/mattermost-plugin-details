# Details (com.scaleupconsulting.details)

Folds `<details><summary>…</summary>…</details>` blocks in posts of type `custom_details`. Requires Mattermost 12.0+.

- Mattermost's markdown escapes HTML (its `marked` runs with `sanitize: true`, webapp `channels/src/utils/markdown/index.ts`), so these tags otherwise show as text.
- The summary is one line, rendered with Mattermost's own formatter and a ▸/▾ mark; the body is markdown inside the fold, closed until clicked. Clicking a summary does not open the post's thread.
- Text outside the blocks renders as any post does. Clients without the plugin (mobile, other clients) show the same message as text.
- A bot can post a list with each long item folded under its one line, readable in full on clients without the plugin.

## Build and test

- `build/docker-build.sh` (needs only Docker) runs the jest tests and `tsc`, builds the bundle, and writes `dist/com.scaleupconsulting.details-<version>.tar.gz`. Upload it in System Console > Plugins > Plugin Management.
- After building, `cd e2e && npm install && npm run e2e` starts a throwaway Mattermost 12.0.2 in Docker (compose project `details-e2e`, port 18265 on loopback), installs the bundle, posts the same text as a plain post and as a `custom_details` post, records Town Square in Chromium (set `CHROME` to an installed Chromium if Playwright has none) and burns captions into `e2e/out/details-e2e.mp4`. Remove it afterwards with `docker compose -f e2e/compose.yml down -v`.
