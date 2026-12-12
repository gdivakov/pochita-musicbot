// discord-player joins the member's voice channel itself on play(),
// so here we only check that the member is in a voice channel
const establishVCConnection = (interaction) => {
	const channel = interaction.member.voice.channel;

	if (!channel) {
		return { status: false, reason: 'You are not connected to a voice channel' };
	}

	return { status: true };
};

module.exports = { establishVCConnection };
