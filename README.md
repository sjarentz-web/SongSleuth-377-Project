# SongSleuth

Upload a clip of a song and find out what it is. My INST377 final project.

## Description

You upload a short clip (or record one in the browser), hit **Identify Song**, and it tells you the title, artist and album with links to Spotify, Apple Music and Deezer. Songs it finds get saved so they show up in recent searches and on the home page chart. If you upload the same file twice it just uses the saved result.

Uses Express on Vercel, the [AudD](https://audd.io) API, Supabase, Chart.js and WaveSurfer.js.

## Target browsers

Chrome, Firefox, Edge and Safari on desktop, Safari on iOS and Chrome on Android.

## Developer Manual

Also in [docs/developer-manual.md](docs/developer-manual.md).

---

# Developer Manual

## Installing

Need Node 18+.

```bash
git clone https://github.com/sjarentz-web/SongSleuth-377-Project.git
cd SongSleuth-377-Project
npm install
```

Make a `.env` file with `AUDD_API_TOKEN`, `SUPABASE_URL` and `SUPABASE_KEY`. Then run `docs/searches-table.sql` in the Supabase SQL editor to make the table.

## Running it

```bash
npm start
```

For Vercel, add the same three env variables in the project settings.

## Tests

No automated tests. I just tested it by hand by identifying a few songs, uploading the same file twice to check the cache, and trying a file that was too big.

## API

- `POST /api/identify` - send an audio file (`file` field, 4 MB max), get back the song info
- `GET /api/history` - get saved searches, newest first (`?limit=` optional, default 10, max 100)
- `POST /api/history` - save a song (needs `title` and `artist`)

## Known bugs

- Files have to be under 4 MB because of Vercel
- Live versions and covers usually don't get matched
- Recent searches are shared by everyone since there are no accounts

## Roadmap

- Trim long files in the browser before identifying
- User accounts
- Automated tests
