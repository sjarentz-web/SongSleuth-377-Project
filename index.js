//index.js

var express = require('express');
var bodyParser = require('body-parser');
var supabaseClient = require('@supabase/supabase-js');
var multer = require('multer');
var crypto = require('crypto');
var dotenv = require('dotenv');

var app = express();
var port = 3000;
dotenv.config();

app.use(bodyParser.json());
app.use(express.static(__dirname + '/public'));

//supabase
var supabaseUrl = process.env.SUPABASE_URL;
var supabaseKey = process.env.SUPABASE_KEY;
var supabase = supabaseClient.createClient(supabaseUrl, supabaseKey);

//uploads stay in memory, the audio is never saved
//vercel caps requests at ~4.5 MB so 4 MB max
var upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024 }
});

//audd result -> just the fields the front end needs
function simplifyResult(result, hash) {
  var song = {
    title: result.title,
    artist: result.artist,
    album: result.album,
    release_date: result.release_date,
    label: result.label,
    song_link: result.song_link,
    spotify_url: null,
    apple_music_url: null,
    deezer_url: null,
    audio_hash: hash,
    cached: false
  };

  if (result.spotify && result.spotify.external_urls) {
    song.spotify_url = result.spotify.external_urls.spotify;
  }
  if (result.apple_music) {
    song.apple_music_url = result.apple_music.url;
  }
  if (result.deezer) {
    song.deezer_url = result.deezer.link;
  }

  return song;
}

//pages
app.get('/', function (req, res) {
  res.sendFile('public/index.html', { root: __dirname });
});

//identify
app.post('/api/identify', upload.single('file'), async function (req, res) {
  console.log('Attempting to identify a song');

  if (!req.file) {
    res.statusCode = 400;
    res.json({ message: 'No audio file was uploaded' });
    return;
  }

  //same file = same hash, used as a cache
  var hash = crypto.createHash('sha256').update(req.file.buffer).digest('hex');

  var cached = await supabase.from('searches').select().eq('audio_hash', hash).limit(1);

  if (!cached.error && cached.data.length > 0) {
    console.log('Found a saved result for this file, skipping AudD');
    var saved = cached.data[0];
    saved.cached = true;
    res.json(saved);
    return;
  }

  var form = new FormData();
  form.append('api_token', process.env.AUDD_API_TOKEN);
  form.append('return', 'apple_music,spotify,deezer');
  form.append('file', new Blob([req.file.buffer]), req.file.originalname);

  try {
    var response = await fetch('https://api.audd.io/', {
      method: 'POST',
      body: form
    });
    var data = await response.json();

    if (data.status !== 'success') {
      console.log('AudD error: ' + JSON.stringify(data));
      res.statusCode = 502;
      res.json({ message: 'The song recognition service had a problem, try again' });
      return;
    }

    //status is success but result is null when nothing matched
    if (!data.result) {
      res.statusCode = 404;
      res.json({ message: 'No match found. Try a clearer 10-20 second clip' });
      return;
    }

    console.log('Matched: ' + data.result.artist + ' - ' + data.result.title);
    res.json(simplifyResult(data.result, hash));
  } catch (error) {
    console.log(error);
    res.statusCode = 500;
    res.json({ message: 'Something went wrong identifying the song' });
  }
});

//history
app.get('/api/history', async function (req, res) {
  console.log('Attempting to get search history');

  //?limit=10 by default, never more than 100
  var limit = Number(req.query.limit) || 10;
  if (limit > 100) {
    limit = 100;
  }

  var result = await supabase
    .from('searches')
    .select()
    .order('created_at', { ascending: false })
    .limit(limit);

  if (result.error) {
    console.log('Error: ' + JSON.stringify(result.error));
    res.statusCode = 500;
    res.json({ message: 'An error occurred when attempting to retrieve your history' });
  } else {
    res.json(result.data);
  }
});

app.post('/api/history', async function (req, res) {
  console.log('Attempting to save a search');

  var song = req.body;

  if (!song.title || !song.artist) {
    res.statusCode = 400;
    res.json({ message: 'A search needs at least a title and an artist' });
    return;
  }

  var result = await supabase
    .from('searches')
    .insert([
      {
        title: song.title,
        artist: song.artist,
        album: song.album,
        release_date: song.release_date,
        label: song.label,
        song_link: song.song_link,
        spotify_url: song.spotify_url,
        apple_music_url: song.apple_music_url,
        deezer_url: song.deezer_url,
        audio_hash: song.audio_hash
      }
    ])
    .select();

  if (result.error) {
    console.log('Error: ' + JSON.stringify(result.error));
    res.statusCode = 500;
    res.json({ message: 'An error occurred when attempting to save your search' });
  } else {
    res.json(result.data);
  }
});

//file too big / multer errors
app.use(function (error, req, res, next) {
  if (error instanceof multer.MulterError) {
    res.statusCode = 400;
    res.json({ message: 'That file is too big. Please use a clip under 4 MB' });
    return;
  }
  next(error);
});

app.listen(port, function () {
  console.log('App is available on port: ' + port);
});
