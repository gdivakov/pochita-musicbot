require('module-alias/register');
const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const process = require('node:process');
const { execute } = require('@events/interactionCreate');
const { ERROR_MESSAGE } = require('@consts/message');
let interaction;

beforeEach(t => {
	t.mock.method(console, 'error', () => {});
	process.env.ENVIRONMENT = 'PRODUCTION';
	const command = { execute: async () => { throw new Error('internal detail'); } };
	interaction = {
		isChatInputCommand: () => true, isAutocomplete: () => false,
		commandName: 'ping', client: { commands: new Map([['ping', command]]) },
		reply: t.mock.fn(), followUp: t.mock.fn()
	};
});

for (const state of ['fresh', 'deferred', 'replied']) {
	test('production hides error details for ' + state + ' interactions', async () => {
		if (state !== 'fresh') interaction[state] = true;
		await execute(interaction);
		const fn = state === 'fresh' ? interaction.reply : interaction.followUp;
		assert.deepEqual(fn.mock.calls[0].arguments, [{ content: ERROR_MESSAGE.COMMAND.DEFAULT_MESSAGE, ephemeral: true }]);
		assert.equal(interaction.reply.mock.callCount() + interaction.followUp.mock.callCount(), 1);
	});
}

test('development shows the stack in a private response', async () => {
	process.env.ENVIRONMENT = 'DEVELOPMENT';
	await execute(interaction);
	const response = interaction.reply.mock.calls[0].arguments[0];
	assert.match(response.content, /internal detail/);
	assert.equal(response.ephemeral, true);
});
