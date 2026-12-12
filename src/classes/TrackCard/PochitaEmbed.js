const { EmbedBuilder } = require('discord.js');
const { prepareSongTitle } = require('@utils/formatString');
const RF_ASSIGNING_RULES = require('@classes/TrackCard/RFAssigningRules');

class PochitaEmbed extends EmbedBuilder {
	constructor(track, ...rest) {
		super(...rest);

		this.track = track;
	}

	prepareSongStartedEmbed() {
		const { track } = this;

		// Common fields
		this.setTitle(prepareSongTitle(track));
		this.setURL(track.url);
		this.setColor(0x0099FF);

		if (track.author) {
			this.setAuthor({ name: track.author });
		}

		if (track.thumbnail) {
			this.setImage(track.thumbnail);
		}

		if (track.views) {
			this.addFields({ name: 'Views:', value: track.views.toString(), inline: true });
		}

		if (track.duration) {
			this.addFields({ name: 'Duration:', value: track.duration.toString(), inline: true });
		}

		this.addFields({ name: 'Source:', value: this.getPlatform(), inline: true });

		return this;
	}

	getPlatform() {
		const { source, url } = this.track;
		const matchingRule = RF_ASSIGNING_RULES.find(rule => rule.validateSource(source, url || ''));

		return matchingRule ? matchingRule.platform : String(source || 'unknown');
	}
}

module.exports = PochitaEmbed;
