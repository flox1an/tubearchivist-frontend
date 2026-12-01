import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { nextPlaylistVideo, playlistVideoUrl } from '../src/functions/playlist.ts';

const entries = [
  { youtube_id: 'first', title: 'First', uploader: 'Channel', idx: 0, downloaded: true },
  { youtube_id: 'missing', title: 'Missing', uploader: 'Channel', idx: 1, downloaded: false },
  { youtube_id: 'last', title: 'Last', uploader: 'Channel', idx: 2, downloaded: true },
];

test('playlist links retain context and autoplay skips unavailable entries', () => {
  assert.equal(playlistVideoUrl('first', 'list & one'), '/video/first?playlist=list%20%26%20one');
  assert.equal(playlistVideoUrl('first'), '/video/first');
  assert.equal(nextPlaylistVideo(entries, 'first')?.youtube_id, 'last');
  assert.equal(nextPlaylistVideo(entries, 'last'), undefined);
  assert.equal(nextPlaylistVideo(entries, 'unknown'), undefined);
});
