const { QueryType } = require('discord-player');
const { SEARCH_TYPES } = require('@consts/search');

function resolveQuery(input, platform = QueryType.AUTO) {
	let url;
	try {
		url = new URL(input);
	} catch {
		return { query: input, searchEngine: platform };
	}

	if (!['https:', 'http:'].includes(url.protocol)) {
		return { query: input, searchEngine: platform };
	}

	let query = input;
	if (url.hostname === 'music.youtube.com') {
		url.protocol = 'https:';
		url.hostname = 'www.youtube.com';
		query = url.href;
	}

	// youtubei 3.1.4 handles playlists but its URL validator rejects /playlist.
	const isPlaylist = ['www.youtube.com', 'youtube.com'].includes(url.hostname)
		&& url.pathname === '/playlist' && url.searchParams.get('list');

	return { query, searchEngine: isPlaylist ? SEARCH_TYPES.YOUTUBE : QueryType.AUTO };
}

module.exports = resolveQuery;
