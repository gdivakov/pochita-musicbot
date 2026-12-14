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

const NAVIGATION = {
	NEXT: 'Play the next track or jump to a position in the queue',
	PREV: 'Play the previous track or select a track from history',
	QUEUE_POSITION: 'Position in the queue, starting at 1 for the next track',
	HISTORY_POSITION: 'Position in history, starting at 1 for the most recent track',
	NO_NEXT: 'There are no next tracks in the queue',
	NO_PREV: 'There are no previous tracks in the queue',
	OUT_OF_RANGE: count => 'Choose a position from 1 to ' + count + '.',
	FAILED: 'Could not change tracks. Check the queue and try again.',
	REPLAY: 'Replay the current track from the beginning',
	NO_TRACK: 'There is no track playing',
	REPLAYED: 'Replayed the current track.',
	REPLAY_FAILED: 'Could not replay this track.'
};

module.exports = {
	ERROR_MESSAGE,
	NAVIGATION
};
