import React from 'react';

import type {Post} from '@mattermost/types/posts';

import {Markdown} from './markdown';

import {segments} from '../details';

/**
 * Keeps a click on a summary to opening its section: Mattermost opens a post's thread on a click in the post.
 * @param e - the click
 */
function stopThreadOpen(e: React.MouseEvent) {
    e.stopPropagation();
}

/**
 * A custom_details post: its markdown as Mattermost renders it, with each <details> block folded, closed until
 * clicked. Clients without the plugin show the same message as text.
 * @param props - the post
 * @returns the rendered message
 */
export default function DetailsPost({post}: {post: Post}) {
    return (
        <div className='post-message__text'>
            {segments(post.message).map((s, n) => (s.kind === 'text' ? (
                <Markdown
                    key={n}
                    text={s.text}
                />
            ) : (
                <details
                    key={n}
                    className='mm-details'
                >
                    <summary onClick={stopThreadOpen}>
                        <Markdown
                            text={s.summary}
                            isSingleLine={true}
                        />
                    </summary>
                    <Markdown text={s.body}/>
                </details>
            )))}
        </div>
    );
}
