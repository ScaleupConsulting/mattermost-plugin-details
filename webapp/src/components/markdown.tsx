import React from 'react';

type PostUtils = {
    formatText: (text: string, options?: Record<string, unknown>) => string;
    messageHtmlToComponent: (html: string, options?: Record<string, unknown>) => React.ReactNode;
};

/**
 * Renders markdown with Mattermost's own formatter, so a section reads like any other post.
 * @param props - the markdown text, and whether it is one line (a summary), which keeps "2. ..." from becoming a list
 * @returns the rendered text, or plain text when the formatter is unavailable
 */
export function Markdown({text, isSingleLine = false}: {text: string; isSingleLine?: boolean}) {
    const utils = (window as unknown as {PostUtils?: PostUtils}).PostUtils;
    if (!utils) {
        return <span className='mm-details-plain'>{text}</span>;
    }
    // A one-line summary such as "2. Draft to Sam" would otherwise render as a list on a line of its own.
    const source = isSingleLine ? text.replace(/^(\s*\d+)\.(\s)/, '$1\\.$2') : text;
    const html = utils.formatText(source, {atMentions: true, mentionHighlight: false, markdown: true, singleline: isSingleLine});
    return <>{utils.messageHtmlToComponent(html, {mentionHighlight: false})}</>;
}
