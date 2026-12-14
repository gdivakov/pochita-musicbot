const ERROR_MESSAGE = {
	COMMAND: {
		DEFAULT_MESSAGE: 'Error while executing this command :(',
	},
	DATABASE: {
		NOT_AVAILABLE: 'Playlists are unavailable: the database is not connected',
	},
	PLAYLIST: {
		CREATE: {
			UNIQUE_TITLE: 'Title must be unique'
		},
		DELETE: {
			TRACK_NOT_FOUND: 'Track is not found in the playlist',
			NO_PLAYLIST: 'Playlist not found'
		}
	}
};

const HELP_MESSAGE = {
	DESCRIPTION: 'Show available commands and examples',
	TITLE: 'Pochita Musicbot',
	INTRO: 'Join a voice channel to play music. Use a song title or a link to search.',
	GROUPS: {
		'Playback': ['play', 'pause', 'resume', 'next', 'prev', 'loop', 'unloop'],
		'Queue': ['add', 'add-next', 'list', 'clear'],
		'Playlists': ['create-playlist', 'save', 'list-playlist', 'play-playlist', 'play-all', 'delete', 'delete-playlist'],
		'Search': ['set-platform', 'list-platforms'],
		'Bot': ['join', 'quit', 'ping', 'help']
	},
	OTHER: 'Other commands',
	EXAMPLES: 'Examples',
	USAGE: [
		'/play query:Daft Punk One More Time',
		'/add-next query:Around the World',
		'/create-playlist title:Favorites',
		'/save playlist:Favorites'
	]
};

module.exports = {
	ERROR_MESSAGE,
	HELP_MESSAGE
};
