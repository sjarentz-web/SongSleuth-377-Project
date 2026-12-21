//index.js

var express = require('express');
var bodyParser = require('body-parser');
var multer = require('multer');
var dotenv = require('dotenv');

var app = express();
var port = 3000;
dotenv.config();

app.use(bodyParser.json());
app.use(express.static(__dirname + '/public'));

//uploads stay in memory, the audio is never saved
//vercel caps requests at ~4.5 MB so 4 MB max
var upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024 }
});

//audd result -> just the fields the front end needs
function simplifyResult(result) {
  var song = {
    title: result.title,
    artist: result.artist,
    album: result.album,
    release_date: result.release_date,
    label: result.label,
    song_link: result.song_link,
    spotify_url: null,
    apple_music_url: null,
    deezer_url: null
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
    res.json(simplifyResult(data.result));
  } catch (error) {
    console.log(error);
    res.statusCode = 500;
    res.json({ message: 'Something went wrong identifying the song' });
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
