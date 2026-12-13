# Pochita Musicbot

Discord music bot for group use: discord.js 14, discord-player 7 (voice via discord-voip; YouTube via discord-player-youtubei, Deezer via discord-player-deezer), MongoDB via mongoose for playlists. CommonJS, Node.

## Commands

- `npm start`: run the bot (`node src/index`)
- `npm run "start watching"`: run with nodemon
- `npm run reload-commands`: push slash commands to Discord (global in PRODUCTION, dev guild otherwise)
- `npm run db-test`: check the MongoDB connection
- `npm run lint:fix`: eslint autofix
- `npm test`: run the offline Node.js test suite
- `npm run test:coverage`: report coverage for loaded files under `src`

Use the dev guild to verify live voice playback and external services after running the automated tests.

## Architecture

- `src/index.js`: creates the Client and Player, registers extractors, loads commands and events, and handles `playerStart` (sends the track embed).
- `src/commands/<group>/*.js`: one slash command per file, exporting `{ data: SlashCommandBuilder, execute({ client, interaction }), autocomplete? }`. Groups: `play`, `add`, `basic`, `list`, `db`. Files are picked up automatically by `applyToEachCommand` in `src/utils/index.js`. When `ENVIRONMENT=DEVELOPMENT`, dev guild commands reload on startup.
- `src/events/`: Discord events (`interactionCreate` routes commands and handles errors in one place).
- `src/hooks/`: small queue helpers named `useX` (not React): `useMoveToStart`, `useUnloop`, `useResume`, `usePlatform`, `useDatabase`.
- `src/classes/db/`: `Database` class (wrapped in a Proxy) holding all Mongo access. Models are in `src/db/models/`: `Playlist`, and `Track`, which links to its playlist by `playlistTitle`.
- `src/classes/TrackCard/`: `PochitaEmbed`, the per-platform track embeds.
- `src/consts/`: messages, platforms, search types, env names. `src/utils/`: formatting, voice connection, command reload.

Get the queue with `useQueue(guildId)` from discord-player. Search uses the platform chosen with `/set-platform` unless the query is a direct URL.

## Conventions

- Import with the module aliases `@commands @consts @db @events @scripts @utils @classes @hooks`, not deep relative paths.
- ESLint style: tabs, single quotes, semicolons, CRLF line endings.
- User-facing strings belong in `src/consts/message.js`.

## Workflow

- Git flow: branch `feature/<kebab-name>` (fixes: `fix-<kebab-name>`) from `dev`, PR into `dev`. `master` holds releases.
- Commit messages follow the repo style `<branch-name>: <what was done>`, e.g. `feature/save-track: error handling for db created`.
- Branch and other names follow git flow only: no tool prefixes such as `claude/`. Mentioning agent work in commits or PRs is fine.
- The repo is public. Never commit secrets or anything exploitable: tokens, keys, passwords, connection strings, private hosts or IPs, cookies, server or guild IDs. This covers code, docs, commit messages, PRs and Trello cards. Name env vars only and keep the values in the git-ignored `.env`.
- Every task gets its own card on the Trello board "pochita-musicbot". Move it TODO → IN PROGRESS → DONE as the work goes.
- When creating a Trello card, assign it to the person who requested the task. For tasks you create on the user's behalf, use the currently connected Trello account unless the user specifies another assignee. Verify the assignment and preserve existing members.

## Environment (.env)

`DISCORD_TOKEN`, `DISCORD_CLIENT_ID`, `DISCORD_GUILD_ID`, `ENVIRONMENT` (`DEVELOPMENT`|`PRODUCTION`), `IS_LOGGING_ENABLED` (`TRUE`), `MONGO_DB_USERNAME`, `MONGO_DB_PASSWORD`, `MONGO_DB_HOST`. Optional: `DP_SPOTIFY_CLIENT_ID`, `DP_SPOTIFY_CLIENT_SECRET` (Spotify search), `YOUTUBE_COOKIE`, `DEEZER_DECRYPTION_KEY` (Deezer is registered only when set). ffmpeg must be installed.

Platform search engines live in `src/consts/search.js`; YouTube is forced with `ext:<extractor identifier>` because discord-player 7 has no built-in YouTube.
