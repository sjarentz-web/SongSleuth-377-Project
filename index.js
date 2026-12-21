//index.js

var express = require('express');
var bodyParser = require('body-parser');
var dotenv = require('dotenv');

var app = express();
var port = 3000;
dotenv.config();

app.use(bodyParser.json());
app.use(express.static(__dirname + '/public'));

//pages
app.get('/', function (req, res) {
  res.sendFile('public/index.html', { root: __dirname });
});

app.listen(port, function () {
  console.log('App is available on port: ' + port);
});
