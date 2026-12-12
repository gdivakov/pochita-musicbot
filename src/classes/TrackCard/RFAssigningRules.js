const SUPPORTED_PLATFORMS = require('@consts/platforms');

// Source resolving rules: map a track to a human readable platform name.
// Extractors (discord-player v7 + community ones) normalize track fields,
// so only the platform has to be resolved here.
module.exports = [
	{
		validateSource: source => source == 'youtube',
		platform: SUPPORTED_PLATFORMS.YOUTUBE
	},
	{
		validateSource: source => source == 'soundcloud',
		platform: SUPPORTED_PLATFORMS.SOUNDCLOUD
	},
	{
		validateSource: source => source == 'spotify',
		platform: SUPPORTED_PLATFORMS.SPOTIFY
	},
	{
		validateSource: source => source == 'apple_music',
		platform: SUPPORTED_PLATFORMS.APPLE_MUSIC
	},
	{
		validateSource: (source, url) => /^https:\/\/(www\.)?deezer\.com\//.test(url),
		platform: SUPPORTED_PLATFORMS.DEEZER
	},
	{
		validateSource: (source, url) => /^https:\/\/(www\.)?reverbnation\.com\//.test(url),
		platform: SUPPORTED_PLATFORMS.REVERBNATION
	},
	{
		validateSource: (source, url) => /^https:\/\/(www\.)?vimeo\.com\//.test(url),
		platform: SUPPORTED_PLATFORMS.VIMEO
	},
];
