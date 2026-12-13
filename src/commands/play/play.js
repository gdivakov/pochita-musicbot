const resolveQuery = require('@utils/resolveQuery');
const { SlashCommandBuilder } = require('@discordjs/builders');
const { establishVCConnection } = require('@utils/voice');
const usePlatform = require('@hooks/usePlatform');
const useUnloop = require('@hooks/useUnloop');
const useMoveToStart = require('@hooks/useMoveToStart');
const useResume = require('@hooks/useResume');

module.exports = {
	data: new SlashCommandBuilder()
		.setName('play')
		.setDescription('Play track by query: direct URL or search string. Queue moves ahead')
		.addStringOption(option =>
			option.setName('query')
				.setDescription('Track URL or search string')
				.setRequired(true)),
	async execute({ client, interaction }) {

		const [getCurrentPlatform] = usePlatform();

		const connectionState = establishVCConnection(interaction);

		if (!connectionState.status) {
			return await interaction.reply(connectionState.reason);
		}

		const options = { nodeOptions: { leaveOnEnd: false, metadata: interaction } };
		const { query: trackQuery, searchEngine } = resolveQuery(interaction.options.getString('query'), getCurrentPlatform());
		const channel = interaction.member.voice.channel;

		await interaction.deferReply();
		useUnloop(interaction.guild.id);

		const searchResult = await client.player.search(trackQuery, { requestedBy: interaction.user, searchEngine });

		if (!searchResult.hasTracks()) {
			return await interaction.editReply(`We found no tracks for ${trackQuery}!`);
		}

		const { queue } = await client.player.play(channel, searchResult, options);

		// PlayerStart event is responsible for handling reply
		queue.setMetadata(interaction);

		//Unpause if pauseMode is true
		useResume(interaction.guild.id);

		// With an idle queue the first playlist track has already started.
		const count = searchResult.playlist ? searchResult.tracks.length : 1;
		useMoveToStart({
			from: queue.tracks.data.length - count,
			num: count,
			guildId: interaction.guild.id
		});
	}
};
