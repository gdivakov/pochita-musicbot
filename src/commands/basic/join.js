const { SlashCommandBuilder } = require('@discordjs/builders');
const { establishVCConnection } = require('@utils/voice');

module.exports = {
	data: new SlashCommandBuilder()
		.setName('join')
		.setDescription('Join voice channel'),
	async execute({ client, interaction }) {
		const connectionState = establishVCConnection(interaction);

		if (!connectionState.status) {
			return await interaction.reply(connectionState.reason);
		}

		const queue = client.player.nodes.create(interaction.guild, {
			leaveOnEnd: false,
			metadata: interaction
		});

		if (!queue.connection) {
			await queue.connect(interaction.member.voice.channel);
		}

		await interaction.reply('Joined');
	},
};
