import {segments} from './details';

describe('segments', () => {
    it('keeps a message with no block as one text segment', () => {
        expect(segments('Look at this when you\'re back:\n1. Reply to Alex')).toEqual([
            {kind: 'text', text: 'Look at this when you\'re back:\n1. Reply to Alex'},
        ]);
    });

    it('splits out each details block with its summary and body', () => {
        const message = 'Look at this:\n1. First\n<details><summary>2. Draft to Sam</summary>\n\nHi Sam,\nline two\n\n</details>\n3. Last';
        expect(segments(message)).toEqual([
            {kind: 'text', text: 'Look at this:\n1. First\n'},
            {kind: 'details', summary: '2. Draft to Sam', body: 'Hi Sam,\nline two'},
            {kind: 'text', text: '\n3. Last'},
        ]);
    });

    it('reads two blocks back to back and leaves an unclosed tag as text', () => {
        expect(segments('<details><summary>a</summary>b</details><details><summary>c</summary>d</details><details>x')).toEqual([
            {kind: 'details', summary: 'a', body: 'b'},
            {kind: 'details', summary: 'c', body: 'd'},
            {kind: 'text', text: '<details>x'},
        ]);
    });
});
