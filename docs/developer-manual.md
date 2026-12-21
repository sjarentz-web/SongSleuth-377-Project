# SongSleuth Developer Manual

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
