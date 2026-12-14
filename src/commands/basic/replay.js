const { SlashCommandBuilder } = require('discord.js');
const { useQueue } = require('discord-player');
const { NAVIGATION } = require('@consts/message');
const useResume = require('@hooks/useResume');

module.exports = {
	data: new SlashCommandBuilder()
		.setName('replay')
		.setDescription(NAVIGATION.REPLAY),
	async execute({ interaction }) {
		const guildId = interaction.guild.id;
		const queue = useQueue(guildId);
		const track = queue?.currentTrack;
		if (!track) return interaction.reply(NAVIGATION.NO_TRACK);

		await interaction.deferReply();
		// Replay in transition mode leaves the queue and history intact.
		const replayed = queue.currentTrack === track && await queue.filters.triggerReplay(0);
		if (replayed) useResume(guildId);
		await interaction.editReply(replayed ? NAVIGATION.REPLAYED : NAVIGATION.REPLAY_FAILED);
	}
};
