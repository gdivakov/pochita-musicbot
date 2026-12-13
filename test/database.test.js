require('module-alias/register');
const { test, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const process = require('node:process');
const mongoose = require('mongoose');
const Track = require('@db/models/track');
const Playlist = require('@db/models/playlist');
const { ERROR_MESSAGE } = require('@consts/message');

const track = { title: 'Echo', author: 'Band', url: 'https://example.org/song', thumbnail: 'https://example.org/img' };
const success = { status: true, errorMessage: null };
const failure = errorMessage => ({ status: false, errorMessage });
const calls = method => method.mock.calls.map(call => call.arguments);
let db;

beforeEach(t => {
	t.mock.method(require('dotenv'), 'config', () => ({}));
	for (const key of ['MONGO_DB_USERNAME', 'MONGO_DB_PASSWORD', 'MONGO_DB_HOST']) {
		process.env[key] = 'test';
	}
	for (const key of ['log', 'error', 'warn']) t.mock.method(console, key, () => {});
	t.mock.method(mongoose, 'connect', async () => {});
	t.mock.method(mongoose, 'disconnect', async () => {});
	delete require.cache[require.resolve('@classes/db')];
	delete require.cache[require.resolve('@hooks/useDatabase')];
});

async function connected() {
	db = require('@hooks/useDatabase')();
	// The module starts connecting on import.
	await Promise.resolve();
	assert.equal(db.isConfigured(), true);
}

afterEach(async () => {
	if (db) await db.disconnect();
	db = undefined;
});

test('missing configuration disables writes and returns empty collections', async () => {
	delete process.env.MONGO_DB_HOST;
	db = require('@classes/db');
	assert.equal(db.isConfigured(), false);
	assert.deepEqual(calls(mongoose.connect), []);
	assert.deepEqual(await db.getPlaylists(), []);
	assert.deepEqual(await db.saveTrack(track, 'Mix'), failure(ERROR_MESSAGE.DATABASE.NOT_AVAILABLE));
});

test('connection failures permit retry, repeated connect and disconnect are idempotent', async () => {
	mongoose.connect.mock.mockImplementationOnce(async () => { throw new Error('offline'); });
	await connected();
	assert.deepEqual(await db.getAllTracks(), []);
	await db.connect();
	await db.connect();
	assert.equal(calls(mongoose.connect).length, 2);
	await db.disconnect();
	await db.disconnect();
	assert.equal(calls(mongoose.disconnect).length, 1);
});

test('playlist schema requires a unique title', async () => {
	await assert.rejects(new Playlist().validate(), /title/);
	assert.ok(Playlist.schema.indexes().some(([key, options]) => key.title && options.unique));
});

test('reads filter tracks by playlist only when requested', async t => {
	await connected();
	t.mock.method(Track, 'find', async () => [track]);
	t.mock.method(Playlist, 'find', async () => [{ title: 'Mix' }]);
	assert.deepEqual(await db.getPlaylists(), [{ title: 'Mix' }]);
	assert.deepEqual(await db.getAllTracks(), [track]);
	assert.deepEqual(await db.getPlaylistTracks('Mix'), [track]);
	assert.deepEqual(calls(Track.find), [[], [{ playlistTitle: 'Mix' }]]);
});

test('save maps player metadata to a Mongoose track and reports write errors', async t => {
	await connected();
	const save = t.mock.method(Track.prototype, 'save', async () => {});
	assert.deepEqual(await db.saveTrack(track, 'Mix'), success);
	assert.deepEqual(save.mock.calls[0].this.toObject({ versionKey: false, transform: (_, doc) => {
		delete doc._id;
		return doc;
	} }), { title: track.title, author: track.author, URL: track.url, thumbnailURL: track.thumbnail, playlistTitle: 'Mix' });
	save.mock.mockImplementation(async () => { throw new Error('offline'); });
	assert.deepEqual(await db.saveTrack(track, 'Mix'), failure(ERROR_MESSAGE.COMMAND.DEFAULT_MESSAGE));
});

test('create playlist distinguishes success and duplicate titles', async t => {
	await connected();
	const save = t.mock.method(Playlist.prototype, 'save', async () => {});
	assert.deepEqual(await db.createPlaylist('Mix'), success);
	assert.equal(save.mock.calls[0].this.title, 'Mix');
	save.mock.mockImplementation(async () => {
		throw Object.assign(new Error('duplicate'), { code: 11000, keyPattern: { title: 1 } });
	});
	assert.deepEqual(await db.createPlaylist('Mix'), failure(ERROR_MESSAGE.PLAYLIST.CREATE.UNIQUE_TITLE));
});

test('playlist deletion removes its tracks only after finding the playlist', async t => {
	await connected();
	const remove = t.mock.method(Playlist, 'deleteOne', async () => ({ deletedCount: 0 }));
	t.mock.method(Track, 'deleteMany', async () => {});
	assert.deepEqual(await db.deletePlaylist('Mix'), failure(ERROR_MESSAGE.PLAYLIST.DELETE.NO_PLAYLIST));
	assert.deepEqual(calls(Track.deleteMany), []);
	remove.mock.mockImplementation(async () => ({ deletedCount: 1 }));
	assert.deepEqual(await db.deletePlaylist('Mix'), success);
	assert.deepEqual(calls(remove)[1], [{ title: 'Mix' }]);
	assert.deepEqual(calls(Track.deleteMany), [[{ playlistTitle: 'Mix' }]]);
});

test('track deletion is scoped to the selected playlist', async t => {
	await connected();
	const remove = t.mock.method(Track, 'deleteOne', async () => ({ deletedCount: 1 }));
	assert.deepEqual(await db.deleteFromPlaylist(track, 'Mix'), success);
	assert.deepEqual(calls(remove), [[{ playlistTitle: 'Mix', title: track.title }]]);
	remove.mock.mockImplementation(async () => ({ deletedCount: 0 }));
	assert.deepEqual(await db.deleteFromPlaylist(track, 'Mix'), failure(ERROR_MESSAGE.PLAYLIST.DELETE.TRACK_NOT_FOUND));
});
