const { SlashCommandBuilder } = require('discord.js');
const { useQueue } = require('discord-player');
const { NAVIGATION } = require('@consts/message');
const useResume = require('@hooks/useResume');
const useUnloop = require('@hooks/useUnloop');

async function previous(history, index) {
	const selected = history.tracks.at(index);
	// History is LIFO. Promote only the requested track, preserving the others.
	if (index > 0) {
		history.tracks.removeOne((_, i) => i === index);
		history.tracks.add(selected);
	}
	try {
		await history.previous();
	} catch (error) {
		// previous() removes the track before attempting playback.
		if (history.currentTrack !== selected) history.tracks.store.splice(index, 0, selected);
		throw error;
	}
}

module.exports = function navigationCommand(name) {
	const forward = name === 'next';
	return {
		data: new SlashCommandBuilder()
			.setName(name)
			.setDescription(forward ? NAVIGATION.NEXT : NAVIGATION.PREV)
			.addIntegerOption(option => option
				.setName('pos')
				.setDescription(forward ? NAVIGATION.QUEUE_POSITION : NAVIGATION.HISTORY_POSITION)
				.setMinValue(1)),
		async execute({ interaction }) {
			const guildId = interaction.guild.id;
			const queue = useQueue(guildId);
			const tracks = forward ? queue?.tracks : queue?.history.tracks;
			if (!tracks?.size) {
				return interaction.reply(forward ? NAVIGATION.NO_NEXT : NAVIGATION.NO_PREV);
			}

			const position = interaction.options.getInteger('pos') ?? 1;
			if (position < 1 || position > tracks.size) {
				return interaction.reply(NAVIGATION.OUT_OF_RANGE(tracks.size));
			}

			const index = position - 1;
			const target = tracks.at(index);
			// PlayerStart completes the deferred reply when playback begins.
			await interaction.deferReply();
			if (tracks.at(index) !== target || (forward && (!queue.dispatcher || !queue.currentTrack))) {
				return interaction.editReply(NAVIGATION.FAILED);
			}

			queue.setMetadata(interaction);
			if (forward) {
				useUnloop(guildId);
				const skipped = index === 0 ? queue.node.skip() : queue.node.jump(index);
				if (!skipped) return interaction.editReply(NAVIGATION.FAILED);
			} else {
				await previous(queue.history, index);
			}
			useResume(guildId);
		}
	};
};
