require('module-alias/register');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const Embed = require('@classes/TrackCard/PochitaEmbed');
const { prepareSongTitle } = require('@utils/formatString');
const { getErrorMessage } = require('@utils/message');

const track = { title: 'LOUD music live', author: 'Artist Name', url: 'https://example.org/song', source: 'youtube' };
test('now playing embeds link the track and display metadata', () => {
	const thumbnail = 'https://example.org/image';
	const card = new Embed({ ...track, thumbnail, duration: '3:40', views: 100 }).prepareSongStartedEmbed().toJSON();
	assert.equal(card.url, track.url);
	assert.equal(card.author.name, track.author);
	assert.equal(card.image.url, thumbnail);
	assert.match(card.title, /Loud Music.*Artist/);
	assert.deepEqual(card.fields.map(field => field.value), ['100', '3:40', 'YouTube']);
});

test('embeds identify sources by URL and reject lookalike domains', () => {
	for (const [url, expected] of [
		['https://www.deezer.com/track', 'Deezer'],
		['https://vimeo.com/video', 'Vimeo'],
		['https://vimeo.com.example.org/', 'unknown']
	]) {
		const card = new Embed({ ...track, source: null, url }).prepareSongStartedEmbed().toJSON();
		assert.equal(card.image, undefined);
		assert.deepEqual(card.fields.map(field => field.value), [expected]);
	}
});

test('long titles and authors are split at word boundaries', () => {
	const title = prepareSongTitle({ title: 'LOUD music '.repeat(5), author: 'the band '.repeat(4) });
	assert.match(title, /^Loud Music.* — \*\*The Band.*\*\*$/);
	assert.ok(title.length <= 40 + 15 + 7);
});

test('errors fit within Discord message limits', () => {
	assert.match(getErrorMessage(), /console/);
	const limit = 'x'.repeat(2000);
	assert.equal(getErrorMessage(limit), limit);
	const shortened = getErrorMessage(limit + 'x');
	assert.equal(shortened.length, 2000);
	assert.match(shortened, /console/);
});
