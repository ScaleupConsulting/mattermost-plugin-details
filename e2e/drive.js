// E2E driver: posts a custom_details message and the same text as a plain post into a throwaway Mattermost,
// records Town Square in Chromium, and checks the folding in the page itself.
const fs = require('fs');
const path = require('path');
const {execFileSync} = require('child_process');
const {chromium} = require('playwright');

const BASE = 'http://localhost:18265';
const OUT = path.resolve(process.argv[2] || 'out');
const CHROME = process.env.CHROME || undefined;
const VIEW = {width: 1280, height: 860};
const SUMMARY = '2. Draft to Sam answering the cache question, nowhere: copy it: https://github.com/acme/webapp/issues/8';
const BODY = 'Hi Sam, the cache is rebuilt on each deploy.\n\nNothing carries over between releases.';
const MESSAGE = `Look at this when you're back:\n1. Reply to Alex about the export\n<details><summary>${SUMMARY}</summary>\n\n${BODY}\n\n</details>`;

const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

/**
 * Calls the REST API as the admin.
 * @param {string} token - session token
 * @param {string} p - path under /api/v4
 * @param {object} [body] - JSON body for a POST
 * @returns {Promise<object>} parsed response
 */
async function api(token, p, body) {
    const res = await fetch(`${BASE}/api/v4${p}`, {
        method: body ? 'POST' : 'GET',
        headers: {Authorization: `Bearer ${token}`, 'Content-Type': 'application/json'},
        body: body ? JSON.stringify(body) : undefined,
    });
    return res.json();
}

(async () => {
    fs.mkdirSync(OUT, {recursive: true});
    const login = await fetch(`${BASE}/api/v4/users/login`, {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({login_id: 'admin', password: 'Fake-e2e-Pass-123!'}),
    });
    const token = login.headers.get('token');
    if (!token) {
        throw new Error(`login failed: ${login.status}`);
    }
    const team = await api(token, '/teams/name/team');
    const town = await api(token, `/teams/${team.id}/channels/name/town-square`);
    const plain = await api(token, '/posts', {channel_id: town.id, message: MESSAGE});
    const folded = await api(token, '/posts', {channel_id: town.id, message: MESSAGE, type: 'custom_details'});
    if (folded.type !== 'custom_details' || plain.type !== '') {
        throw new Error(`post types: ${folded.type}, ${plain.type}`);
    }

    const browser = await chromium.launch({executablePath: CHROME, headless: true});
    const pre = await browser.newContext({viewport: VIEW});
    const lp = await pre.newPage();
    await lp.goto(`${BASE}/login`);
    const viewInBrowser = lp.getByText('View in Browser');
    await viewInBrowser.waitFor({timeout: 20000});
    await viewInBrowser.click();
    await lp.locator('#input_loginId').fill('admin');
    await lp.locator('#input_password-input').fill('Fake-e2e-Pass-123!');
    await lp.keyboard.press('Enter');
    await lp.waitForURL(/channels/, {timeout: 60000});
    const state = await pre.storageState();
    await pre.close();
    const context = await browser.newContext({viewport: VIEW, recordVideo: {dir: OUT, size: VIEW}, deviceScaleFactor: 1, storageState: state});
    const page = await context.newPage();
    const t0 = Date.now();
    const captions = [];
    let shot = 0;
    const caption = (text) => {
        const t = (Date.now() - t0) / 1000;
        if (captions.length) {
            captions[captions.length - 1].end = t;
        }
        captions.push({start: t, end: t + 60, text});
        log('CAPTION', text);
    };
    const hold = async (name, ms = 4000) => {
        await page.mouse.move(8, 600);
        await page.waitForTimeout(ms);
        await page.screenshot({path: path.join(OUT, `${String(++shot).padStart(2, '0')}-${name}.png`)});
    };
    const postOf = (id) => page.locator(`#post_${id}`);

    await page.goto(`${BASE}/team/channels/town-square`);
    await postOf(folded.id).waitFor({timeout: 60000});
    caption('A plain post with <details> markup: Mattermost escapes the HTML and shows the tags as text');
    await postOf(plain.id).scrollIntoViewIfNeeded();
    await hold('plain-escaped');
    const plainText = await postOf(plain.id).innerText();
    if (!plainText.includes('<details>') || await postOf(plain.id).locator('details').count() !== 0) {
        throw new Error('the plain post did not show its tags as text');
    }

    caption('The same text as a custom_details post: the Details plugin folds the draft under its one line');
    await postOf(folded.id).scrollIntoViewIfNeeded();
    await hold('folded-closed');
    const details = postOf(folded.id).locator('details.mm-details');
    if (await details.count() !== 1 || await details.evaluate((d) => d.open)) {
        throw new Error('the custom_details post has no closed details block');
    }
    if ((await postOf(folded.id).innerText()).includes('<details>') || !(await details.innerText()).includes('Draft to Sam')) {
        throw new Error('the custom_details post shows tags or lost its summary');
    }

    caption('Clicking the line opens the full draft text, rendered as markdown');
    await details.locator('summary').click();
    await hold('folded-open');
    if (!await details.evaluate((d) => d.open) || !(await details.innerText()).includes('Nothing carries over between releases.')) {
        throw new Error('clicking the summary did not show the draft');
    }
    if (await page.locator('#rhsContainer').isVisible()) {
        throw new Error('clicking the summary opened the post\'s thread too');
    }

    execFileSync('docker', ['exec', 'details-e2e-mattermost-1', 'mmctl', '--local', 'plugin', 'disable', 'com.scaleupconsulting.details']);
    await page.reload();
    await postOf(folded.id).waitFor({timeout: 60000});
    caption('Without the plugin (mobile app, other clients) the same post reads as text, nothing lost');
    await postOf(folded.id).scrollIntoViewIfNeeded();
    await hold('fallback', 5000);
    if (!(await postOf(folded.id).innerText()).includes('Nothing carries over between releases.')) {
        throw new Error('the fallback lost the draft text');
    }
    captions[captions.length - 1].end = (Date.now() - t0) / 1000;
    await context.close();
    await browser.close();
    fs.writeFileSync(path.join(OUT, 'captions.json'), JSON.stringify(captions, null, 2));
    console.log(JSON.stringify({ok: true, plain: plain.id, folded: folded.id}));
})().catch((e) => {
    console.error(e);
    process.exit(1);
});
