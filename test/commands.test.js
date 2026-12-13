require('module-alias/register');
const { test, beforeEach, after } = require('node:test');
const assert = require('node:assert/strict');
const { Client, GatewayIntentBits } = require('discord.js');
const { Player, QueryType } = require('discord-player');
const { SEARCH_TYPES } = require('@consts/search');
const [platform, setPlatform] = require('@hooks/usePlatform')();
const db = {};
// Replace the hook before command discovery to avoid starting a database connection.
const hook = require.resolve('@hooks/useDatabase');
require.cache[hook] = { loaded: true, exports: () => db };

const commands = new Map();
require('@utils').applyToEachCommand(command => {
	assert.ok(!commands.has(command.data.name), command.data.name);
	commands.set(command.data.name, command);
});

const client = new Client({ intents: [GatewayIntentBits.GuildVoiceStates] });
const player = client.player = new Player(client);
after(async () => {
	await player.destroy();
	await client.destroy();
});

const song = name => ({ title: name + ' song', author: 'Test artist' });
const current = song('Current');
const saved = [{ URL: 'https://example.org/a' }, { URL: 'https://example.org/b' }];
const args = fn => fn.mock.calls.map(call => call.arguments);
function run(name, method = 'execute') {
	const command = commands.get(name);
	const options = command.data.toJSON().options;
	interaction.options.getString = key => {
		assert.ok(options.some(option => option.name === key), name + ' has no option ' + key);
		return input;
	};
	return command[method]({ client, interaction });
}
let interaction, queue, channel, input;

beforeEach(t => {
	const spy = t.mock.fn.bind(t.mock);
	channel = {};
	input = 'Jazz';
	setPlatform(SEARCH_TYPES.YOUTUBE);
	interaction = {
		guild: { id: 'test' }, guildId: 'test', member: { voice: { channel } }, user: {},
		options: { getFocused: () => 'Ja' },
		reply: spy(), deferReply: spy(), editReply: spy(), followUp: spy(), respond: spy()
	};
	queue = {
		currentTrack: current, connection: {}, repeatMode: 0, paused: false,
		tracks: { data: [song('Next')], clear() { this.data.length = 0; } },
		history: { tracks: { data: [song('Previous')] }, previous() { queue.currentTrack = this.tracks.data.shift(); } },
		node: {
			skip() { queue.currentTrack = queue.tracks.data.shift(); },
			isPaused: () => queue.paused,
			setPaused(value) { queue.paused = value; },
			move(from, to) {
				const tracks = queue.tracks.data;
				tracks.splice(to, 0, ...tracks.splice(from, 1));
			}
		},
		connect: spy(), setMetadata: spy(),
		delete() { this.connection = null; },
		setRepeatMode(value) { this.repeatMode = value; }
	};
	for (const key of ['get', 'resolve', 'create']) {
		t.mock.method(player.nodes, key, () => queue);
	}
	t.mock.method(player, 'search', async query => ({ hasTracks: () => true, tracks: [song(query)] }));
	t.mock.method(player, 'play', async (_, query) => {
		const track = typeof query === 'string' ? song(query) : query.tracks[0];
		if (queue.currentTrack) queue.tracks.data.push(track);
		else queue.currentTrack = track;
		return { track, queue, searchResult: { tracks: [track] } };
	});
	db.getPlaylists = spy(async () => [{ title: 'Jazz' }, { title: 'Rock' }]);
	db.getAllTracks = spy(async () => saved);
	db.getPlaylistTracks = spy(async () => saved);
	for (const key of ['saveTrack', 'deleteFromPlaylist', 'createPlaylist', 'deletePlaylist']) {
		db[key] = spy(async () => ({ status: true }));
	}
});

for (const [name, reason] of [
	['next', /no next tracks/i], ['prev', /no previous tracks/i],
	['list', /no queue/i], ['save', /no active track/i], ['delete', /no track/i]
]) {
	test(name + ' handles a missing queue without changing saved tracks', async () => {
		queue = null;
		await run(name);
		assert.match(args(interaction.reply)[0][0], reason);
		assert.deepEqual(args(db.saveTrack), []);
		assert.deepEqual(args(db.deleteFromPlaylist), []);
	});
}

for (const name of ['join', 'add', 'add-next', 'play', 'play-all', 'play-playlist']) {
	test(name + ' requires voice before starting work', async () => {
		interaction.member.voice.channel = null;
		await run(name);
		assert.match(args(interaction.reply)[0][0], /not connected/);
		assert.equal(args(player.play).length, 0);
		assert.equal(args(player.nodes.create).length, 0);
	});
}

test('join only connects a disconnected queue', async () => {
	await run('join');
	assert.deepEqual(args(queue.connect), []);
	queue.connection = null;
	await run('join');
	assert.deepEqual(args(queue.connect), [[channel]]);
});

test('pause and resume preserve the current track and pending songs', async () => {
	await run('pause');
	assert.ok(queue.node.isPaused());
	await run('resume');
	assert.ok(!queue.node.isPaused());
	assert.equal(queue.currentTrack, current);
	assert.deepEqual(queue.tracks.data, [song('Next')]);
});

test('loop and unloop toggle repeat mode', async () => {
	await run('loop');
	assert.equal(queue.repeatMode, 1);
	await run('unloop');
	assert.equal(queue.repeatMode, 0);
});

test('clear keeps the voice connection until quit', async () => {
	await run('clear');
	assert.deepEqual(queue.tracks.data, []);
	assert.ok(queue.connection);
	await run('quit');
	assert.equal(queue.connection, null);
});

for (const name of ['prev', 'next']) {
	test(name + ' resumes playback and routes the deferred reply', async () => {
		queue.paused = true;
		await run(name);
		assert.deepEqual(args(queue.setMetadata), [[interaction]]);
		assert.equal(queue.paused, false);
		assert.deepEqual(queue.currentTrack, song(name === 'prev' ? 'Previous' : 'Next'));
		assert.deepEqual(args(interaction.deferReply), [[]]);
	});
	test(name + ' handles an empty track list', async () => {
		queue.tracks.data = queue.history.tracks.data = [];
		await run(name);
		assert.match(args(interaction.reply)[0][0], /no .* tracks/);
		assert.deepEqual(args(queue.setMetadata), []);
	});
}

test('platform autocomplete offers each search engine and rejects unsupported values', async () => {
	await run('set-platform', 'autocomplete');
	assert.deepEqual(args(interaction.respond)[0][0].map(x => x.value), Object.values(SEARCH_TYPES));
	await run('set-platform');
	assert.equal(platform(), SEARCH_TYPES.YOUTUBE);
	assert.match(args(interaction.reply)[0][0], /supported/);
});

test('play searches the chosen platform and moves the result ahead of pending songs', async () => {
	input = SEARCH_TYPES.SPOTIFY;
	await run('set-platform');
	input = 'Ocean';
	queue.repeatMode = 1;
	await run('play');
	assert.deepEqual(args(player.search), [['Ocean', { requestedBy: interaction.user, searchEngine: SEARCH_TYPES.SPOTIFY }]]);
	assert.deepEqual(queue.currentTrack, song('Ocean'));
	assert.deepEqual(queue.tracks.data, [song('Next')]);
	assert.equal(queue.repeatMode, 0);
});

test('play starts the first track without skipping it on an idle queue', async () => {
	queue.currentTrack = null;
	queue.tracks.data = [];
	await run('play');
	assert.deepEqual(queue.currentTrack, song(input));
	assert.deepEqual(queue.tracks.data, []);
});

test('play auto-detects direct links and reports empty results', async () => {
	input = 'https://example.org/song';
	player.search.mock.mockImplementation(async () => ({ hasTracks: () => false }));
	await run('play');
	assert.equal(args(player.search)[0][1].searchEngine, QueryType.AUTO);
	assert.match(args(interaction.editReply)[0][0], /no tracks/);
	assert.deepEqual(args(player.play), []);
});

for (const name of ['add', 'add-next']) {
	test(name + ' inserts at the requested position without skipping', async () => {
		await run(name);
		const expected = [song('Next'), song(input)];
		assert.deepEqual(queue.tracks.data, name === 'add' ? expected : expected.reverse());
		assert.equal(queue.currentTrack, current);
		assert.match(args(interaction.followUp)[0][0], /Jazz/);
	});
}

for (const name of ['save', 'delete', 'delete-playlist', 'play-playlist']) {
	test(name + ' filters autocomplete by playlist prefix', async () => {
		await require('@events/interactionCreate').execute({
			...interaction, client: { commands }, commandName: name,
			isAutocomplete: () => true, isChatInputCommand: () => false
		});
		assert.deepEqual(args(interaction.respond), [[[{ name: 'Jazz', value: 'Jazz' }]]]);
	});
}

for (const [name, key, success] of [
	['save', 'saveTrack', 'Track saved'], ['delete', 'deleteFromPlaylist', 'Track was deleted from the playlist'],
	['create-playlist', 'createPlaylist', 'Playlist created'], ['delete-playlist', 'deletePlaylist', 'Playlist was deleted']
]) {
	test(name + ' forwards arguments and reports database errors', async () => {
		await run(name);
		assert.deepEqual(args(db[key]), [name === 'save' || name === 'delete' ? [current, input] : [input]]);
		db[key].mock.mockImplementation(async () => ({ status: false, errorMessage: 'unavailable' }));
		await run(name);
		assert.deepEqual(args(interaction.reply), [[success], ['unavailable']]);
	});
}

for (const name of ['save', 'play-playlist']) {
	test(name + ' requires a selection', async () => {
		input = null;
		await run(name);
		assert.deepEqual(args(interaction.reply), [['No playlist selected']]);
	});
}

for (const [name, key] of [['play-all', 'getAllTracks'], ['play-playlist', 'getPlaylistTracks']]) {
	test(name + ' reports an empty collection', async () => {
		db[key].mock.mockImplementation(async () => []);
		await run(name);
		assert.match(args(interaction.editReply)[0][0], /empty|no saved tracks/);
		assert.deepEqual(args(player.play), []);
	});
	test(name + ' submits saved URLs in order and advances playback', async () => {
		await run(name);
		assert.deepEqual(args(db[key]), [name === 'play-all' ? [] : [input]]);
		assert.deepEqual(args(player.play).map(call => call.slice(0, 2)), saved.map(doc => [channel, doc.URL]));
		assert.deepEqual(queue.currentTrack, song(saved[0].URL));
		const pending = [song(saved[1].URL)];
		if (name === 'play-all') pending.push(song('Next'));
		assert.deepEqual(queue.tracks.data, pending);
	});
}

test('list marks the current or last played track and shows upcoming tracks', async () => {
	await run('list');
	assert.match(args(interaction.reply)[0][0], /Previous[^]*> Current[^]*Next/);
	queue.currentTrack = null;
	await run('list');
	assert.match(args(interaction.reply)[1][0], /> Previous[^]*Next/);
});

test('list-playlist shows the saved playlist names', async () => {
	await run('list-playlist');
	assert.equal(args(interaction.reply)[0][0], '- Jazz\n- Rock');
});

test('list-platforms includes every selectable platform', async () => {
	await run('list-platforms');
	await run('set-platform', 'autocomplete');
	const platforms = args(interaction.reply)[0][0].split('\n');
	for (const { name } of args(interaction.respond)[0][0]) {
		assert.ok(platforms.includes('- ' + name), name);
	}
});
