const { QueryType } = require('discord-player');
const { YoutubeExtractor } = require('discord-player-youtubei');

const SEARCH_TYPES =
{
	SPOTIFY: QueryType.SPOTIFY_SEARCH,
	// discord-player v7 has no built-in YouTube search: force the community extractor
	YOUTUBE: `ext:${YoutubeExtractor.identifier}`,
	SOUNDCLOUD: QueryType.SOUNDCLOUD_SEARCH,
	APPLE_MUSIC: QueryType.APPLE_MUSIC_SEARCH,
};

module.exports = {
	SEARCH_TYPES
};
