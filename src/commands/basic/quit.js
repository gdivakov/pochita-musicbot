const { SlashCommandBuilder } = require('@discordjs/builders');
const { useQueue } = require('discord-player');

module.exports = {
	data: new SlashCommandBuilder()
		.setName('quit')
		.setDescription('Bot will exit from voice channel'),
	async execute({ interaction }) {
		const queue = useQueue(interaction.guild.id);

		if (!queue || !queue.connection) {
			return await interaction.reply('Bot isn`t in the voice channel');
		}

		queue.delete();
		await interaction.reply('Bot disconnected from voice channel');
	}
};
