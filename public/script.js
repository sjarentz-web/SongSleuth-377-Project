//script.js

console.log('SongSleuth loaded');

var MAX_FILE_SIZE = 4 * 1024 * 1024; //4 MB, vercel limit is ~4.5 MB
var MAX_RECORD_TIME = 20000; //20 seconds is plenty for a match

var selectedFile = null; //the clip that gets sent to the server
var waveform = null; //wavesurfer, replaced for each new clip
var recorder = null; //mediarecorder while recording
var recordedChunks = [];

//upload
function setUpUpload() {
  var dropArea = document.getElementById('dropArea');
  var fileInput = document.getElementById('fileInput');

  //drag and drop
  dropArea.addEventListener('dragover', function (event) {
    event.preventDefault(); //lets the drop happen
    dropArea.classList.add('drag-over');
  });

  dropArea.addEventListener('dragleave', function () {
    dropArea.classList.remove('drag-over');
  });

  dropArea.addEventListener('drop', function (event) {
    event.preventDefault(); //stop the browser opening the file
    dropArea.classList.remove('drag-over');
    useFile(event.dataTransfer.files[0]);
  });

  //choose file button
  fileInput.addEventListener('change', function () {
    useFile(fileInput.files[0]);
  });
}

//type and size check before anything is sent
function checkFile(file) {
  if (!file) {
    return false;
  }

  if (!file.type.startsWith('audio/') && !file.type.startsWith('video/')) {
    alert('Please choose an audio file (mp3, wav, m4a, ogg...)');
    return false;
  }

  if (file.size > MAX_FILE_SIZE) {
    alert('That file is too big. Please use a short 10-20 second clip under 4 MB');
    return false;
  }

  return true;
}

function useFile(file) {
  if (!checkFile(file)) {
    return;
  }

  selectedFile = file;
  document.getElementById('fileName').innerHTML = 'Selected: <b>' + file.name + '</b>';
  document.getElementById('identifyButton').disabled = false;

  showWaveform(file);
}

//waveform
function showWaveform(file) {
  //remove the old waveform first
  if (waveform !== null) {
    waveform.destroy();
  }

  waveform = WaveSurfer.create({
    container: '#waveform',
    waveColor: '#cccccc',
    progressColor: '#ff5500',
    cursorColor: '#333333',
    height: 80,
    barWidth: 2
  });

  waveform.loadBlob(file);

  waveform.on('finish', function () {
    document.getElementById('playButton').textContent = 'Play';
  });

  document.getElementById('previewBox').style.display = 'block';
  document.getElementById('playButton').textContent = 'Play';
}

function playPause() {
  if (waveform === null) {
    return;
  }

  waveform.playPause();

  if (waveform.isPlaying()) {
    document.getElementById('playButton').textContent = 'Pause';
  } else {
    document.getElementById('playButton').textContent = 'Play';
  }
}

//record
async function toggleRecording() {
  var recordButton = document.getElementById('recordButton');

  //already recording -> stop
  if (recorder !== null && recorder.state === 'recording') {
    recorder.stop();
    return;
  }

  var stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (error) {
    alert('Could not use the microphone. Check that the browser has permission.');
    console.log(error);
    return;
  }

  recordedChunks = [];
  recorder = new MediaRecorder(stream);

  recorder.addEventListener('dataavailable', function (event) {
    recordedChunks.push(event.data);
  });

  recorder.addEventListener('stop', function () {
    //turn the mic off
    stream.getTracks().forEach(function (track) {
      track.stop();
    });

    var blob = new Blob(recordedChunks, { type: recorder.mimeType });

    //chrome/firefox record webm, safari records mp4
    var fileName = 'recording.webm';
    if (recorder.mimeType.includes('mp4')) {
      fileName = 'recording.m4a';
    }

    recordButton.textContent = 'Record';
    recordButton.classList.remove('recording');
    useFile(new File([blob], fileName, { type: blob.type }));
  });

  recorder.start();
  recordButton.textContent = 'Stop Recording';
  recordButton.classList.add('recording');

  //stops by itself after 20 seconds
  setTimeout(function () {
    if (recorder.state === 'recording') {
      recorder.stop();
    }
  }, MAX_RECORD_TIME);
}

//on page load
if (document.getElementById('dropArea')) {
  setUpUpload();
}
