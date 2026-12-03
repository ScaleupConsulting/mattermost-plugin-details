/** A run of a post's text: markdown to render as Mattermost does, or one folded section. */
export type Segment =
    | {kind: 'text'; text: string}
    | {kind: 'details'; summary: string; body: string};

const BLOCK = /<details>\s*<summary>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g;

/**
 * Splits a post's message into markdown runs and <details> blocks. Mattermost's own markdown escapes HTML
 * (marked with sanitize: true), so these tags would otherwise show as text.
 * @param message - the post's message
 * @returns its segments in order; a message with no block is one text segment
 */
export function segments(message: string): Segment[] {
    const found: Segment[] = [];
    let at = 0;
    for (const match of message.matchAll(BLOCK)) {
        const before = message.slice(at, match.index);
        if (before.trim()) {
            found.push({kind: 'text', text: before});
        }
        found.push({kind: 'details', summary: match[1].trim(), body: match[2].trim()});
        at = (match.index ?? 0) + match[0].length;
    }
    const rest = message.slice(at);
    if (rest.trim() || !found.length) {
        found.push({kind: 'text', text: rest});
    }
    return found;
}
