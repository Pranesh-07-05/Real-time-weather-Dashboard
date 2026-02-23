var fs = require('fs');

// PATCH 1: index.html - add weather context and voice hint to permission modal
var html = fs.readFileSync('index.html','utf8');
var marker1 = 'perm-sub';
var marker2 = 'perm-btns';
var lines = html.split('\n');
var subLine = -1, btnsLine = -1;
for(var i=0;i<lines.length;i++){
  if(lines[i].indexOf('id=' + String.fromCharCode(34) + 'perm-sub' + String.fromCharCode(34)) > -1) subLine = i;
  if(lines[i].indexOf('class=' + String.fromCharCode(34) + 'perm-btns' + String.fromCharCode(34)) > -1) btnsLine = i;
}
console.log('perm-sub at line:', subLine, 'perm-btns at line:', btnsLine);
if(subLine > -1 && btnsLine > -1 && html.indexOf('perm-weather-context') === -1){
  var q = String.fromCharCode(34);
  var weatherLines = [
    '',
    '        <!-- Weather context block -->',
    '        <div class=' +q+ 'perm-weather-context hidden' +q+ ' id=' +q+ 'perm-weather-context' +q+ '>',
    '          <div class=' +q+ 'perm-weather-row' +q+ '>',
    '            <span class=' +q+ 'perm-weather-icon' +q+ ' id=' +q+ 'perm-weather-icon' +q+ '>&#127777;</span>',
    '            <span class=' +q+ 'perm-weather-info' +q+ ' id=' +q+ 'perm-weather-info' +q+ '>-</span>',
    '          </div>',
    '          <div class=' +q+ 'perm-recommendation' +q+ ' id=' +q+ 'perm-recommendation' +q+ '></div>',
    '        </div>',
    ''
  ];
  var voiceLines = [
    '',
    '        <!-- Voice hint badge -->',
    '        <div class=' +q+ 'perm-voice-hint hidden' +q+ ' id=' +q+ 'perm-voice-hint' +q+ '>',
    '          <span class=' +q+ 'perm-voice-pulse' +q+ '></span>',
    '          <i class=' +q+ 'fa-solid fa-microphone' +q+ '></i>',
    '          <span id=' +q+ 'perm-voice-hint-text' +q+ '>Say YES or NO</span>',
    '        </div>',
    ''
  ];
  var before = lines.slice(0, subLine);
  var subAndAfter = lines.slice(subLine, btnsLine);
  var btnsAndRest = lines.slice(btnsLine);
  var result = before.concat(weatherLines).concat(subAndAfter).concat(voiceLines).concat(btnsAndRest);
  fs.writeFileSync('index.html', result.join('\n'), 'utf8');
  console.log('[1/4] index.html patched OK');
} else if(html.indexOf('perm-weather-context') > -1) {
  console.log('[1/4] index.html already patched');
} else {
  console.log('[1/4] ERROR: markers not found');
}
console.log('PATCH SCRIPT DONE');
