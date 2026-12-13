require('module-alias/register');
const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const process = require('node:process');
const { EventEmitter } = require('node:events');
const { setImmediate: nextTurn } = require('node:timers/promises');
const { Client, REST, Events, Routes } = require('discord.js');
const { GuildQueueEvent, ExtractorExecutionContext } = require('discord-player');
const { YoutubeExtractor } = require('discord-player-youtubei');
const { DeezerExtractor } = require('discord-player-deezer');
const { DefaultExtractors } = require('@discord-player/extractor');

let put, login, register, load;
beforeEach(t => {
	t.mock.method(require('dotenv'), 'config', () => ({}));
	for (const key of ['log', 'error', 'warn']) t.mock.method(console, key, () => {});
	for (const key of ['MONGO_DB_HOST', 'YOUTUBE_COOKIE', 'DEEZER_DECRYPTION_KEY', 'IS_LOGGING_ENABLED']) {
		delete process.env[key];
	}
	process.env.DISCORD_CLIENT_ID = 'app';
	process.env.DISCORD_GUILD_ID = 'guild';
	process.env.ENVIRONMENT = 'PRODUCTION';
	login = t.mock.method(Client.prototype, 'login', async () => {});
	put = t.mock.method(REST.prototype, 'put', async (_, { body }) => body);
	register = t.mock.method(ExtractorExecutionContext.prototype, 'register', async () => {});
	load = t.mock.method(ExtractorExecutionContext.prototype, 'loadMulti', async () => {});
});

async function start(t) {
	const listeners = ['unhandledRejection', 'uncaughtException'].map(name => [name, process.listeners(name)]);
	delete require.cache[require.resolve('../src/index')];
	require('../src/index');
	const client = login.mock.calls[0].this;
	t.after(async () => {
		for (const [name, previous] of listeners) {
			for (const listener of process.listeners(name)) {
				if (!previous.includes(listener)) process.off(name, listener);
			}
		}
		await client.player.destroy();
		await client.destroy();
	});
	await nextTurn();
	return client;
}

test('production loads commands and extractors without syncing Discord', async t => {
	const client = await start(t);
	assert.ok(client.commands.has('play'));
	assert.ok(client.commands.has('create-playlist'));
	assert.equal(put.mock.callCount(), 0);
	assert.deepEqual(register.mock.calls.map(call => call.arguments[0]), [YoutubeExtractor]);
	assert.deepEqual(load.mock.calls[0].arguments, [DefaultExtractors]);
	const reply = t.mock.fn();
	client.emit(Events.InteractionCreate, {
		client, commandName: 'ping', isChatInputCommand: () => true, isAutocomplete: () => false, reply
	});
	await nextTurn();
	assert.deepEqual(reply.mock.calls[0].arguments, ['Pong!']);
});

test('development refreshes guild commands and enables Deezer when configured', async t => {
	process.env.ENVIRONMENT = 'DEVELOPMENT';
	process.env.DEEZER_DECRYPTION_KEY = 'test';
	const client = await start(t);
	assert.deepEqual(register.mock.calls.map(call => call.arguments[0]), [YoutubeExtractor, DeezerExtractor]);
	const [route, { body }] = put.mock.calls[0].arguments;
	assert.equal(route, Routes.applicationGuildCommands('app', 'guild'));
	assert.deepEqual(body.map(command => command.name).sort(), [...client.commands.keys()].sort());
});

test('manual production reload targets the global route', async () => {
	require('@scripts/reload-commands');
	await nextTurn();
	assert.equal(put.mock.calls[0].arguments[0], Routes.applicationCommands('app'));
});

test('track start edits a pending response and posts subsequent tracks to the channel', async t => {
	const { player } = await start(t);
	const track = { title: 'Test Song', author: 'Test Band', url: 'https://example.org/song' };
	const metadata = { deferred: true, editReply: t.mock.fn(), channel: { send: t.mock.fn() } };
	const play = () => player.events.emit(GuildQueueEvent.PlayerStart, { metadata }, track);
	play();
	assert.equal(metadata.channel.send.mock.callCount(), 0);
	assert.equal(metadata.editReply.mock.calls[0].arguments[0].embeds[0].toJSON().url, track.url);
	metadata.replied = true;
	play();
	assert.equal(metadata.editReply.mock.callCount(), 1);
	assert.equal(metadata.channel.send.mock.callCount(), 1);
});

test('voice reconnection resets networking only on ready to connecting', async t => {
	const { player } = await start(t);
	const voiceConnection = new EventEmitter();
	voiceConnection.configureNetworking = t.mock.fn();
	player.events.emit(GuildQueueEvent.Connection, { dispatcher: { voiceConnection } });
	voiceConnection.emit('stateChange', { status: 'connecting' }, { status: 'ready' });
	assert.equal(voiceConnection.configureNetworking.mock.callCount(), 0);
	voiceConnection.emit('stateChange', { status: 'ready' }, { status: 'connecting' });
	assert.equal(voiceConnection.configureNetworking.mock.callCount(), 1);
});
