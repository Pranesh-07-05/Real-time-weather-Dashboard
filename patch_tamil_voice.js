const fs  = require('fs')  
let v  = fs.readFleSync('js/voiceEngine.js','utf8')

// 1 - Add new keys to TA and add TACONDITONS + translateCondition
v = v.replace("
     english:'ப்கிலம்', tamil:'தமிழ்', hindi:'இந்தி்
  };", "\n    english:'ப்கிலம்', tamil:'தமிழ்', hindi:'இந்தி்,\n    permDenied:'அமுமதி மறுக்கப்பட்டது', turnedOn:'இயக்கப்பட்டது', turnedOff:'நிறுத்தம்பட்டது',\n    degree:'டிகிரி', weatherIn:'இல் வாமிலை'\n  };\n\n  // Tamil weathar 1condition translations\n  var TACONDITIONS  = {\n    'Cqear w5yky:'தெளிவாம் வாமம்', 'clear' :'தெளிவு',\n    'fjwu clouds':'சில மேகங்கள்', 'overcas�Oclouds':'மேகமூட்டம்',\n&�v6��VG2s�~
��
�~
�^
��
�.
��
��
��
��
��r�v֗7Bs�~
��
�.
��
�
��
��
��r�v��Rs�~
��
�
�^
��
��
�.
��
��
��
��
��r���vf�rs�~
��
��
��
��
�.
��
��
��
��
��r�w6���Rs�~
��
�
�^
��r���vƖv�B&��s�~
�.
�~
�
��
��
��
��
�N
��r�v��FW&FR&�n':'மிதமாம் மழை',\n    'heavy rai��s�~
�^
��
��
�N
��r�w&V�n':'மழை', 'driiǧ��Rs�~
�N
�.
�
�.
��r���wF�V�FW,storm':'இடியுடம் கூடிய�
��
�N
��r���w6��rs�~
��
��
��
��
��
���