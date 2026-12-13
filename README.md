# Pochita-Musicbot
Discord musicbot for Gigachads

![pochita collage - Copy](https://github.com/gdivakov/pochita-musicbot/assets/25494882/fe65aa5f-8597-4a64-8e15-19a07fbc3f4a)

# Main Features
- Bot build w/ discord.js and discord-player.
- It has minimalistic command structure and lots of cool features designed specifically for group usage.
- Convinient queue and playlist managing.
<img width="324" alt="246658699-67512d08-6d8d-4d0f-89ba-f97d59ef9147" src="https://github.com/gdivakov/pochita-musicbot/assets/25494882/75266bd5-865b-4700-b5d7-1071ea4af9c5">
&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
<img width="319" alt="246658740-b58e3cd6-69cf-46df-954d-421653feff8f" src="https://github.com/gdivakov/pochita-musicbot/assets/25494882/4abb29e4-0982-4ec3-bc14-6c94dfd30da3">

# Supported Platforms
- Reverbnation
- SoundCloud
- Vimeo
- YouTube
- Spotify
- Apple Music
- Deezer

## Tests

Use Node.js 24 or 26 and install dependencies with `npm ci`.

- Run `npm test` for the offline suite.
- Run `npm run test:coverage` for line, branch and function coverage of loaded files under `src`.

The tests use real command modules, Discord builders and Mongoose schemas. They mock Discord login and REST calls, playback, extractor registration and database I/O. No credentials, voice channel or MongoDB server are required. Verify live streaming separately on the development server.

# Roadmap
### #Release 1.0.0
- Fully implemented CLI of the bot

### #Release 2.0.0
- Fully implemented UI of the bot

### #Release 3.0.0
- Implemented role system of the bot:
- Private and public playlists with roles for editing/viewing
