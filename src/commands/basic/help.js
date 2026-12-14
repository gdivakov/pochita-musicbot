const { EmbedBuilder, MessageFlags, SlashCommandBuilder } = require('discord.js');
const { HELP_MESSAGE } = require('@consts/message');

module.exports = {
	data: new SlashCommandBuilder()
		.setName('help')
		.setDescription(HELP_MESSAGE.DESCRIPTION),
	async execute({ client, interaction }) {
		const embed = new EmbedBuilder()
			.setTitle(HELP_MESSAGE.TITLE)
			.setDescription(HELP_MESSAGE.INTRO)
			.setColor(0x0099FF);

		const remaining = new Map(client.commands);
		function addGroup(name, names) {
			const lines = [];
			for (const key of names) {
				const command = remaining.get(key);
				if (!command) continue;
				lines.push(`\`/${command.data.name}\` — ${command.data.description}`);
				remaining.delete(key);
			}
			if (lines.length) embed.addFields({ name, value: lines.join('\n') });
		}

		for (const [name, names] of Object.entries(HELP_MESSAGE.GROUPS)) {
			addGroup(name, names);
		}
		addGroup(HELP_MESSAGE.OTHER, remaining.keys());
		embed.addFields({
			name: HELP_MESSAGE.EXAMPLES,
			value: HELP_MESSAGE.USAGE.map(example => `\`${example}\``).join('\n')
		});

		await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
	}
};
