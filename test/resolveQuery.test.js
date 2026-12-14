require('module-alias/register');
const test = require('node:test');
const assert = require('node:assert/strict');
const { QueryType } = require('discord-player');
const { SEARCH_TYPES } = require('@consts/search');
const resolveQuery = require('@utils/resolveQuery');

test('converts Music links and preserves video parameters', () => {
	const suffix = '/watch?v=abcdefghijk&list=PLdemo&index=3&t=42#part';
	assert.deepEqual(resolveQuery('https://music.youtube.com' + suffix), {
		query: 'https://www.youtube.com' + suffix,
		searchEngine: QueryType.AUTO
	});
});

test('routes Music and regular playlists directly to youtubei', () => {
	for (const host of ['music.youtube.com', 'www.youtube.com', 'youtube.com']) {
		const url = 'https://' + host + '/playlist?list=PLdemo&si=abc';
		assert.deepEqual(resolveQuery(url, QueryType.SPOTIFY_SEARCH), {
			query: url.replace('music.youtube.com', 'www.youtube.com'),
			searchEngine: SEARCH_TYPES.YOUTUBE
		});
	}
});

test('keeps text searches on the selected platform', () => {
	const query = 'music.youtube.com song';
	assert.deepEqual(resolveQuery(query, QueryType.SPOTIFY_SEARCH), {
		query, searchEngine: QueryType.SPOTIFY_SEARCH
	});
});

test('leaves other URLs alone', () => {
	for (const query of ['https://music.youtube.com.example.org/playlist?list=x', 'https://youtu.be/abcdefghijk', 'https://www.youtube.com/playlist?list=']) {
		assert.deepEqual(resolveQuery(query), { query, searchEngine: QueryType.AUTO });
	}
});

function createPlayer(t) {
	const { Client, GatewayIntentBits } = require('discord.js');
	const { Player } = require('discord-player');

	const client = new Client({ intents: [GatewayIntentBits.GuildVoiceStates] });
	const player = new Player(client);
	t.after(async () => {
		await player.destroy();
		await client.destroy();
	});

	return player;
}

test('Player.search bypasses the playlist URL validator', async t => {
	const { YoutubeExtractor } = require('discord-player-youtubei');
	const player = createPlayer(t);
	const { query, searchEngine } = resolveQuery('https://music.youtube.com/playlist?list=PLdemo');
	const handle = t.mock.fn(async () => ({ tracks: [] }));
	t.mock.method(player.extractors, 'get', id => {
		assert.equal(id, YoutubeExtractor.identifier);
		return { identifier: id, handle };
	});
	await player.search(query, { searchEngine });
	assert.equal(handle.mock.calls[0].arguments[0], 'https://www.youtube.com/playlist?list=PLdemo');
});

for (const name of ['play/play', 'add/add-next']) {
	test(name + ' preserves playlist order ahead of queued songs', async t => {
		const player = createPlayer(t);
		const data = ['old', 'a', 'b', 'c'];
		const queue = {
			tracks: { data },
			setMetadata() {},
			node: {
				isPaused: () => false,
				move: (from, to) => data.splice(to, 0, ...data.splice(from, 1)),
				skip: t.mock.fn()
			}
		};
		const searchResult = { playlist: {}, tracks: data.slice(1), hasTracks: () => true };
		t.mock.method(player.queues, 'resolve', () => queue);
		t.mock.method(player, 'search', async () => searchResult);
		t.mock.method(player, 'play', async () => ({
			queue, searchResult, track: { title: 'first track', author: 'test artist' }
		}));
		const interaction = {
			guild: { id: 'test' },
			member: { voice: { channel: {} } },
			options: { getString: () => 'https://music.youtube.com/playlist?list=PLdemo' },
			deferReply() {},
			followUp() {}
		};
		await require('@commands/' + name).execute({ client: { player }, interaction });
		assert.deepEqual(data, ['a', 'b', 'c', 'old']);
		assert.equal(queue.node.skip.mock.callCount(), name === 'play/play' ? 1 : 0);
	});
}
