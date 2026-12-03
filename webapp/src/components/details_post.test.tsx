import {fireEvent, render, screen} from '@testing-library/react';
import React from 'react';

import type {Post} from '@mattermost/types/posts';

import DetailsPost from './details_post';

beforeEach(() => {
    // Mattermost's formatter, as the host app exposes it: here markdown text passes through in a paragraph.
    (window as unknown as {PostUtils: unknown}).PostUtils = {
        formatText: (text: string) => text,
        messageHtmlToComponent: (html: string) => <p>{html}</p>,
    };
});

describe('DetailsPost', () => {
    it('folds each details block, closed, with its summary showing and its body inside', () => {
        const post = {message: 'Look:\n<details><summary>2. Draft to Sam</summary>\n\nHi Sam, the keys are in.\n\n</details>'} as Post;
        const {container} = render(<DetailsPost post={post}/>);
        const details = container.querySelector('details') as HTMLDetailsElement;
        expect(details).not.toBeNull();
        expect(details.open).toBe(false);
        // The summary's number is escaped, so Mattermost's markdown keeps it on the marker's line, not a list.
        expect(screen.getByText('2\\. Draft to Sam').closest('summary')).not.toBeNull();
        expect(details).toHaveTextContent('Hi Sam, the keys are in.');
        expect(container).not.toHaveTextContent('<details>');
        fireEvent.click(screen.getByText('2\\. Draft to Sam').closest('summary') as HTMLElement);
        expect(screen.getByText('Look:')).toBeInTheDocument();
    });

    it('renders a message with no block as plain markdown', () => {
        const {container} = render(<DetailsPost post={{message: 'Nothing folded'} as Post}/>);
        expect(container.querySelector('details')).toBeNull();
        expect(container).toHaveTextContent('Nothing folded');
    });
});
