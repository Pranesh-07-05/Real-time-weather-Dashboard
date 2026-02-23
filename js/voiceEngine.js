// voiceEngine.js - Multi-language Voice Assistant
window.VoiceEngine = (function() {
  var recognition = null;
  var isListening = false;

  var LANG_MAP = {
    english:'en',spanish:'es',espanol:'es',french:'fr',francais:'fr',
    german:'de',deutsch:'de',portuguese:'pt',hindi:'hi',tamil:'ta',
    telugu:'te',bengali:'bn',arabic:'ar',chinese:'zh',mandarin:'zh',
    japanese:'ja',korean:'ko',russian:'ru',italian:'it',turkish:'tr'
  };

  var LANG_NAMES = {
    en:'English', es:'Espa\u00f1ol', fr:'Fran\u00e7ais', de:'Deutsch',
    pt:'Portugu\u00eas', hi:'हिंदी', ta:'தமிழ்',
    te:'\u0c24\u0c46\u0c32\u0c41\u0c17\u0c41', bn:'\u09ac\u09be\u0982\u09b2\u09be',
    ar:'\u0627\u0644\u0639\u0631\u0628\u064a\u0629', zh:'\u4e2d\u6587', ja:'\u65e5\u672c\u8a9e',
    ko:'\ud55c\uad6d\uc5b4', ru:'\u0420\u0443\u0441\u0441\u043a\u0438\u0439',
    it:'Italiano', tr:'T\u00fcrk\u00e7e'
  };

  var LOCALE_MAP = {
    en:'en-US',es:'es-ES',fr:'fr-FR',de:'de-DE',pt:'pt-BR',
    hi:'hi-IN',ta:'ta-IN',te:'te-IN',bn:'bn-IN',ar:'ar-SA',
    zh:'zh-CN',ja:'ja-JP',ko:'ko-KR',ru:'ru-RU',it:'it-IT',tr:'tr-TR'
  };

  var TA = {
    weather:'வானிலை', searching:'வானிலை தகவல் தேடுகிறேன்...',
    foundLoc:'உங்கள் இடத்தைக் கண்டறிகிறேன்', turnOn:'இயக்கப்படுகிறது', turnOff:'நிறுத்தப்படுகிறது',
    langChange:'மொழி மாற்றுகிறேன்', demo:'டெமோ தகவல் ஏற்றுகிறேன்',
    noUnderstand:'மன்னிக்கவும், புரியவில்லை. மீண்டும் சொல்லுங்கள்.', noUnderstandToast:'புரியவில்லை. மீண்டும் சொல்லுங்கள்.',
    curWeatherNo:'முதலில் ஒரு நகரத்தைத் தேடுங்கள்', listen:'கேட்கிறேன். கட்டளை சொல்லுங்கள்.',
    english:'ஆங்கிலம்', tamil:'தமிழ்', hindi:'இந்தி',
    permDenied:'அனுமதி மறுக்கப்பட்டது', turnedOn:'இயக்கப்பட்டது', turnedOff:'நிறுத்தப்பட்டது',
    degree:'டிகிரி', weatherIn:'இல் வானிலை'
  };


  // Tamil weather condition translations
  var TA_CONDITIONS = {
    'clear sky':'தெளிவான வானம்', 'clear':'தெளிவு',
    'few clouds':'சில மேகங்கள்', 'scattered clouds':'சிதறிய மேகங்கள்',
    'broken clouds':'உடைந்த மேகங்கள்', 'overcast clouds':'மேகமூட்டம்',
    'clouds':'மேகமூட்டம்', 'mist':'மூடுபனி', 'haze':'புகைமூட்டம்',
    'fog':'பனி மூட்டம்', 'smoke':'புகை',
    'light rain':'லேசான மழை', 'moderate rain':'மிதமான மழை',
    'heavy rain':'கனமழை', 'rain':'மழை', 'drizzle':'தூறல்',
    'light intensity drizzle':'லேசான தூறல்',
    'thunderstorm':'இடியுடன் கூடிய மழை', 'thunderstorm with rain':'இடி மழை',
    'snow':'பனிப்பொழிவு', 'light snow':'லேசான பனிப்பொழிவு',
    'heavy snow':'கடும் பனிப்பொழிவு',
    'dust':'தூசி', 'sand':'மணல்', 'tornado':'சூறாவளி',
    'squall':'புயல்காற்று', 'sunny':'வெயில்'
  };

  // Translate weather condition to Tamil
  function translateCondition(condition, lang) {
    if (lang !== 'ta' || !condition) return condition;
    var lower = condition.toLowerCase();
    if (TA_CONDITIONS[lower]) return TA_CONDITIONS[lower];
    var keys = Object.keys(TA_CONDITIONS);
    for (var i = 0; i < keys.length; i++) {
      if (lower.indexOf(keys[i]) !== -1) return TA_CONDITIONS[keys[i]];
    }
    return condition;
  }

  function getLocale(c){ return LOCALE_MAP[c]||'en-US'; }

  // Cache voices and prefer Google voices for better language support
  var _cachedVoices = [];
  function loadVoices() {
    _cachedVoices = window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
    if (_cachedVoices.length > 0) {
      console.log('[Voice] Loaded ' + _cachedVoices.length + ' voices');
    }
  }
  if (window.speechSynthesis) {
    loadVoices();
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }

  function findBestVoice(lang) {
    var voices = _cachedVoices.length > 0 ? _cachedVoices : (window.speechSynthesis ? window.speechSynthesis.getVoices() : []);
    if (voices.length === 0) return null;
    var loc = getLocale(lang || 'en');
    var langPrefix = (lang || 'en') + '-';

    // 1. Prefer Google voice with exact locale (Google voices have best multilingual support)
    var googleExact = voices.find(function(v) {
      return v.name.toLowerCase().indexOf('google') !== -1 && v.lang === loc;
    });
    if (googleExact) return googleExact;

    // 2. Google voice with language prefix
    var googlePrefix = voices.find(function(v) {
      return v.name.toLowerCase().indexOf('google') !== -1 && v.lang.startsWith(langPrefix);
    });
    if (googlePrefix) return googlePrefix;

    // 3. Any voice with exact locale
    var exactLoc = voices.find(function(v) { return v.lang === loc; });
    if (exactLoc) return exactLoc;

    // 4. Any voice with language prefix
    var prefixMatch = voices.find(function(v) { return v.lang.startsWith(langPrefix); });
    if (prefixMatch) return prefixMatch;

    // 5. For Indian languages, try any Indian voice as last resort
    var indianLangs = ['ta','hi','te','bn','ml','kn','gu','mr','pa','or'];
    if (indianLangs.indexOf(lang) !== -1) {
      var indianVoice = voices.find(function(v) {
        return v.lang.endsWith('-IN') && v.lang.startsWith(langPrefix);
      });
      if (indianVoice) return indianVoice;
    }

    return null; // Let browser use default with utt.lang set
  }

  function doWeather(city){
    if(window.WeatherEngine) WeatherEngine.fetchWeather(city);
    var inp=document.getElementById('city-search'); if(inp) inp.value=city;
    showToast(TA.weather+': '+city);
  }

  // Tamil city name → English mapping (All India + World)
  var TA_CITIES = {
    // === TAMIL NADU ===
    'சென்னை': 'Chennai', 'சென்னைக்': 'Chennai',
    'கோவை': 'Coimbatore', 'கோயம்புத்தூர்': 'Coimbatore',
    'மதுரை': 'Madurai', 'திருச்சி': 'Trichy',
    'சேலம்': 'Salem', 'திருநெல்வேலி': 'Tirunelveli',
    'நெல்லை': 'Tirunelveli', 'தஞ்சாவூர்': 'Thanjavur',
    'தஞ்சை': 'Thanjavur', 'வேலூர்': 'Vellore',
    'ஈரோடு': 'Erode', 'திருப்பூர்': 'Tiruppur',
    'தூத்துக்குடி': 'Thoothukudi',
    'காஞ்சிபுரம்': 'Kanchipuram',
    'புதுச்சேரி': 'Pondicherry', 'பாண்டிச்சேரி': 'Pondicherry',
    'கன்னியாகுமரி': 'Kanyakumari', 'குமரி': 'Kumari',
    'நாகப்பட்டினம்': 'Nagapattinam',
    'ராமநாதபுரம்': 'Ramanathapuram',
    'சிவகங்கை': 'Sivaganga', 'டிண்டுக்கல்': 'Dindigul',
    'கடலூர்': 'Cuddalore', 'விழுப்புரம்': 'Villupuram',
    'திருவண்ணாமலை': 'Tiruvannamalai',
    'கரூர்': 'Karur', 'நாமக்கல்': 'Namakkal',
    'தேனி': 'Theni', 'விருதுநகர்': 'Virudhunagar',
    'கிருஷ்ணகிரி': 'Krishnagiri',
    'தர்மபுரி': 'Dharmapuri',

    // === OTHER SOUTH INDIA ===
    'பெங்களூரு': 'Bengaluru', 'பெங்களூரூ': 'Bengaluru',
    'மைசூர்': 'Mysore', 'மங்களூரு': 'Mangalore',
    'ஹைதராபாத்': 'Hyderabad', 'ஐதராபாத்': 'Hyderabad',
    'விசாகபட்டினம்': 'Visakhapatnam', 'வைஜாக்': 'Vijayawada',
    'திருபதி': 'Tirupati',
    'கோச்சி': 'Kochi', 'கோழிக்கோடு': 'Kozhikode',
    'திருவனந்தபுரம்': 'Thiruvananthapuram',
    'கோவா': 'Goa', 'பணஜி': 'Panaji',
    'மாங்களூர்': 'Mangalore',

    // === NORTH INDIA ===
    'மும்பை': 'Mumbai', 'மும்பாய்': 'Mumbai',
    'டெல்லி': 'Delhi', 'தில்லி': 'Delhi',
    'நியூ டெல்லி': 'New Delhi',
    'கோல்கத்தா': 'Kolkata', 'கல்கத்தா': 'Kolkata',
    'புனே': 'Pune', 'அகமதாபாத்': 'Ahmedabad',
    'ஜெய்ப்பூர்': 'Jaipur', 'லக்னோ': 'Lucknow',
    'சூரத்': 'Surat', 'கான்பூர்': 'Kanpur',
    'பட்னா': 'Patna', 'இந்தோர்': 'Indore',
    'போப்பால்': 'Bhopal', 'நாக்பூர்': 'Nagpur',
    'வாரணாசி': 'Varanasi', 'காசி': 'Varanasi',
    'ஆக்ரா': 'Agra', 'ஜோத்பூர்': 'Jodhpur',
    'உதய்பூர்': 'Udaipur',
    'குவாகாட்டி': 'Guwahati',
    'சிம்லா': 'Shimla', 'சண்டிகர்': 'Chandigarh',
    'அமிர்தசரச்': 'Amritsar',
    'லுதியானா': 'Ludhiana',
    'டெராடூன்': 'Dehradun', 'ராய்பூர்': 'Raipur',
    'ராஞ்சி': 'Ranchi', 'புவனேஸ்வர்': 'Bhubaneswar',
    'கட்டக்': 'Cuttack',
    'இம்பால்': 'Imphal', 'கோகிமா': 'Kohima',
    'ஐசால்': 'Aizawl', 'காங்டோக்': 'Gangtok',
    'இட்டாநகர்': 'Itanagar', 'சில்லாங்': 'Shillong',
    'அகர்தலா': 'Agartala',
    'ஜம்மு': 'Jammu', 'ச்ரீனகர்': 'Srinagar',
    'லே': 'Leh',

    // === WORLD CITIES ===
    'லண்டன்': 'London', 'பாரிஸ்': 'Paris',
    'டோக்கியோ': 'Tokyo', 'டுபாய்': 'Dubai',
    'சிங்கப்பூர்': 'Singapore',
    'பீக்கிங்': 'Beijing', 'சீனா': 'Beijing',
    'நியூயார்க்': 'New York', 'அமெரிக்கா': 'New York',
    'லாஸ் ஏஞ்சலஸ்': 'Los Angeles', 'லாஸ்ஏஞ்சலஸ்': 'Los Angeles',
    'சிகாகோ': 'Chicago', 'சான் பிரான்சிஸ்கோ': 'San Francisco',
    'வாஷிங்டன்': 'Washington',
    'மாஸ்கோ': 'Moscow', 'மாஸ்கவா': 'Moscow',
    'இஸ்தான்புல்': 'Istanbul',
    'கைரோ': 'Cairo', 'ஜகார்த்தா': 'Jakarta',
    'பாங்காக்': 'Bangkok', 'ஹாங்காங்': 'Hong Kong',
    'சங்காய்': 'Shanghai', 'சென்ஜன்': 'Shenzhen',
    'சிட்னி': 'Sydney', 'மெல்போர்ன்': 'Melbourne',
    'டோரண்டோ': 'Toronto', 'வான்கூவர்': 'Vancouver',
    'பெர்லின்': 'Berlin', 'ம்யூனிக்': 'Munich',
    'மாட்ரிட்': 'Madrid', 'பார்சிலோனா': 'Barcelona',
    'ரோம்': 'Rome', 'மிலான்': 'Milan',
    'ஆம்ஸ்டர்டாம்': 'Amsterdam',
    'ஜீனிவா': 'Geneva', 'ஜூரிக்': 'Zurich',
    'வியன்னா': 'Vienna', 'ப்ராக்': 'Prague',
    'வார்சா': 'Warsaw', 'புடாபெஸ்ட்': 'Budapest',
    'ஆஸ்லோ': 'Oslo', 'ஸ்டாக்கோம்': 'Stockholm',
    'கோபன்ஹேகன்': 'Copenhagen', 'ஹெல்சிங்கி': 'Helsinki',
    'எதென்ஸ்': 'Athens', 'லிஸ்பன்': 'Lisbon',
    'ஆபுதாபி': 'Abu Dhabi', 'தோஹா': 'Doha',
    'ரியாத்': 'Riyadh', 'ஜெட்டா': 'Jeddah',
    'குவாலாலம்பூர்': 'Kuala Lumpur',
    'குவாலா': 'Kuala Lumpur',
    'சியோல்': 'Seoul', 'புசான்': 'Busan',
    'தாக்கா': 'Dhaka', 'கராச்சி': 'Karachi',
    'லாகோர்': 'Lahore', 'இஸ்லாமாபாத்': 'Islamabad',
    'காட்மண்டு': 'Kathmandu',
    'குலம்போ': 'Colombo', 'கண்டி': 'Kandy',
    'யாங்கோன்': 'Yangon', 'ஹனோய்': 'Hanoi',
    'ஹோ சி மின்': 'Ho Chi Minh City',
    'மனிலா': 'Manila', 'லிமா': 'Lima',
    'போகோட்டா': 'Bogota', 'மெக்சிகோ': 'Mexico City',
    'புயனஸ் ஐரிஸ்': 'Buenos Aires',
    'சான்டியாகோ': 'Santiago',
    'ரியோ': 'Rio de Janeiro', 'சாவ் பாலோ': 'Sao Paulo',
    'நைரோபி': 'Nairobi', 'லாகோஸ்': 'Lagos',
    'கேப்டவுன்': 'Cape Town',
    'ஜோகன்னஸ்பர்க்': 'Johannesburg',
    'அக்க்ரா': 'Accra', 'அட்டிஸ் அபாபா': 'Addis Ababa'
  };

  // Hindi city name → English mapping
  var HI_CITIES = {
    'दिल्ली': 'Delhi', 'नई दिल्ली': 'New Delhi',
    'मुंबई': 'Mumbai', 'बम्बई': 'Mumbai',
    'कोलकाता': 'Kolkata', 'चेन्नई': 'Chennai',
    'बेंगलुरु': 'Bengaluru', 'बैंगलोर': 'Bengaluru',
    'हैदराबाद': 'Hyderabad', 'अहमदाबाद': 'Ahmedabad',
    'पुणे': 'Pune', 'जयपुर': 'Jaipur',
    'लखनई': 'Lucknow', 'लखनऊ': 'Lucknow',
    'कानपुर': 'Kanpur', 'पटना': 'Patna',
    'इंदौर': 'Indore', 'भोपाल': 'Bhopal',
    'नागपुर': 'Nagpur', 'वाराणसी': 'Varanasi',
    'आगरा': 'Agra', 'जोधपुर': 'Jodhpur',
    'उदयपुर': 'Udaipur', 'सूरत': 'Surat',
    'रायपुर': 'Raipur', 'राँची': 'Ranchi',
    'देहरादून': 'Dehradun', 'शिमला': 'Shimla',
    'चंडीगढ़': 'Chandigarh', 'अमृतसर': 'Amritsar',
    'गुवाहाटी': 'Guwahati', 'भुवनेश्वर': 'Bhubaneswar',
    'स्रीनगर': 'Srinagar', 'जम्मू': 'Jammu',
    'लंदन': 'London', 'पेरिस': 'Paris',
    'टोक्यो': 'Tokyo', 'दुबई': 'Dubai',
    'न्यूयॉर्क': 'New York', 'सिडनी': 'Sydney',
    'मॉस्को': 'Moscow', 'बर्लिन': 'Berlin',
    'सिंगापुर': 'Singapore',
    'बैंकॉक': 'Bangkok', 'कराची': 'Karachi',
    'लाहौर': 'Lahore', 'ढाका': 'Dhaka',
    'काठमांडू': 'Kathmandu', 'कोलंबो': 'Colombo'
  };

  // Japanese city map
  var JA_CITIES = {
    '東京': 'Tokyo', '大阪': 'Osaka', '京都': 'Kyoto',
    '横浜': 'Yokohama', '福岡': 'Fukuoka', '札幌': 'Sapporo',
    '名古屋': 'Nagoya', '神戸': 'Kobe', '広島': 'Hiroshima',
    '仙台': 'Sendai', '奈良': 'Nara', '沖縄': 'Okinawa',
    'デリー': 'Delhi', 'ムンバイ': 'Mumbai',
    'チェンナイ': 'Chennai', 'コルカタ': 'Kolkata',
    'ロンドン': 'London', 'パリ': 'Paris',
    'ニューヨーク': 'New York', 'シドニー': 'Sydney',
    'ベルリン': 'Berlin', 'モスクワ': 'Moscow',
    '北京': 'Beijing', '上海': 'Shanghai', '香港': 'Hong Kong',
    'ソウル': 'Seoul', 'シンガポール': 'Singapore',
    'ドバイ': 'Dubai', 'バンコク': 'Bangkok',
    'カイロ': 'Cairo', 'イスタンブール': 'Istanbul'
  };

  // Telugu city map
  var TE_CITIES = {
    'హైదరాబాద్': 'Hyderabad',
    'విశాఖపట్నం': 'Visakhapatnam',
    'విజయవాడ': 'Vijayawada',
    'తిరుపతి': 'Tirupati',
    'గుంటూరు': 'Guntur',
    'నెల్లూరు': 'Nellore',
    'కర్నూలు': 'Kurnool',
    'రాజమండ్రి': 'Rajahmundry',
    'వరంగల్': 'Warangal',
    'కరీంనగర్': 'Karimnagar',
    'చెన్నై': 'Chennai', 'ముంబై': 'Mumbai',
    'దిల్లీ': 'Delhi', 'కోల్కత్తా': 'Kolkata',
    'బెంగళూరు': 'Bengaluru',
    'లండన్': 'London', 'పారిస్': 'Paris',
    'టోక్యో': 'Tokyo', 'దుబాయ్': 'Dubai',
    'న్యూయార్క్': 'New York',
    'సిడ్నీ': 'Sydney', 'సింగపూర్': 'Singapore'
  };

  // Korean city map
  var KO_CITIES = {
    '서울': 'Seoul', '부산': 'Busan', '대구': 'Daegu',
    '인천': 'Incheon', '대전': 'Daejeon', '광주': 'Gwangju',
    '도쿄': 'Tokyo', '뉴욕': 'New York', '런던': 'London',
    '파리': 'Paris', '베를린': 'Berlin', '모스크바': 'Moscow',
    '베이징': 'Beijing', '상하이': 'Shanghai',
    '든바이': 'Dubai', '싱가포르': 'Singapore',
    '델리': 'Delhi', '뭈바이': 'Mumbai', '첸나이': 'Chennai',
    '시드니': 'Sydney', '방콕': 'Bangkok'
  };

  // Bengali city map
  var BN_CITIES = {
    'ঢাকা': 'Dhaka', 'চট্টগ্রাম': 'Chittagong',
    'কলকাতা': 'Kolkata', 'মুম্বাই': 'Mumbai',
    'দিল্লী': 'Delhi', 'চেন্নাই': 'Chennai',
    'বেঙ্গালুরু': 'Bengaluru',
    'লন্ডন': 'London', 'প্যারিস': 'Paris',
    'টোকিও': 'Tokyo', 'দুবাই': 'Dubai',
    'নিউইযর্ক': 'New York',
    'সিডনি': 'Sydney', 'সিঙ্গাপুর': 'Singapore'
  };

  // Chinese city map
  var ZH_CITIES = {
    '北京': 'Beijing', '上海': 'Shanghai', '广州': 'Guangzhou',
    '深圳': 'Shenzhen', '成都': 'Chengdu', '武汉': 'Wuhan',
    '重庆': 'Chongqing', '天津': 'Tianjin', '杰内': 'Chennai',
    '孟买': 'Mumbai', '德里': 'Delhi', '加尔各答': 'Kolkata',
    '东京': 'Tokyo', '伦敦': 'London', '巴黎': 'Paris',
    '纽约': 'New York', '悉尼': 'Sydney', '柏林': 'Berlin',
    '莫斯科': 'Moscow', '首尔': 'Seoul', '迪拜': 'Dubai',
    '曼谷': 'Bangkok', '新加坡': 'Singapore', '香港': 'Hong Kong'
  };

  // Russian city map
  var RU_CITIES = {
    'Москва': 'Moscow', 'Санкт-Петербург': 'Saint Petersburg',
    'Новосибирск': 'Novosibirsk',
    'Дели': 'Delhi', 'Мумбаи': 'Mumbai',
    'Ченнаи': 'Chennai', 'Колката': 'Kolkata',
    'Лондон': 'London', 'Париж': 'Paris',
    'Токио': 'Tokyo', 'Нью-Йорк': 'New York',
    'Сидней': 'Sydney', 'Берлин': 'Berlin',
    'Дубай': 'Dubai', 'Сингапур': 'Singapore',
    'Бангкок': 'Bangkok', 'Пекин': 'Beijing',
    'Сеул': 'Seoul'
  };

  // Arabic city map
  var AR_CITIES = {
    'دبي': 'Dubai', 'الرياض': 'Riyadh',
    'جدة': 'Jeddah', 'القاهرة': 'Cairo',
    'اسطنبول': 'Istanbul', 'أبوظبي': 'Abu Dhabi',
    'الدوحة': 'Doha', 'الكويت': 'Kuwait',
    'لندن': 'London', 'باريس': 'Paris',
    'طوكيو': 'Tokyo', 'نيويورك': 'New York',
    'دلهي': 'Delhi', 'مومباي': 'Mumbai',
    'شيناي': 'Chennai', 'سيدني': 'Sydney',
    'سنغافورة': 'Singapore', 'بكين': 'Beijing'
  };

  function processTamil(raw){
    console.log('[Voice-TA] Processing:', raw);
    var lower = raw.toLowerCase();

    // Helper: extract city from Tamil text
    function extractCity(text) {
      // 1. Try English chars first
      var engM = text.match(/([A-Za-z][A-Za-z ]{1,})/);
      if (engM && engM[1].trim().length > 1) return engM[1].trim();
      // 2. Try Tamil city name map
      var remaining = text.trim();
      var keys = Object.keys(TA_CITIES);
      for (var i = 0; i < keys.length; i++) {
        if (remaining.indexOf(keys[i]) !== -1) return TA_CITIES[keys[i]];
      }
      // 3. Whatever Tamil text remains after removing keywords — pass as-is
      var cleaned = remaining
        .replace(/வானிலை|வெப்பநிலை|மழை|கணிப்பு|தேடு|என்ன|எப்படி|சோல்லு|இல்/g, '')
        .trim();
      if (cleaned.length > 1) return cleaned;
      return null;
    }

    // Weather query — match any weather keyword
    if (/வானிலை|வெப்பநிலை|என்ன|எப்படி|சோல்லு/.test(raw)) {
      var city = extractCity(raw);
      if (city) {
        speak(TA.searching, 'ta'); doWeather(city); return true;
      }
      // No city found — report current weather if available
      if (window.AppState && AppState.weather) {
        var w = AppState.weather;
        speak(w.city + ' ' + TA.weatherIn + ' ' + w.temp + ' ' + TA.degree + ', ' + translateCondition(w.condition, 'ta'), 'ta');
      } else { speak(TA.curWeatherNo, 'ta'); showToast(TA.curWeatherNo, 'warn'); }
      return true;
    }
    // Weather by more Tamil keywords
    if (/மழை|கணிப்பு|தேடு/.test(raw)) {
      var city2 = extractCity(raw);
      if (city2) { speak(TA.searching, 'ta'); doWeather(city2); return true; }
      speak(TA.curWeatherNo, 'ta'); return true;
    }
    // My location
    if (/என்ன?ு?டைய|என்\s*இடம்|இடம்|நான்\s*எங்கே/.test(raw)) {
      speak(TA.foundLoc, 'ta'); if (window.app && window.app.detectLocation) window.app.detectLocation(); return true;
    }
    // Turn on device
    if (/இயக்கு|திற|ஆன்|ஓன்|தோடு/.test(raw)) {
      var devName = raw.replace(/இயக்கு|திற|ஆன்|ஓன்|தோடு/g, '').trim();
      var engDev = raw.match(/([A-Za-z][A-Za-z ]*)/);
      if (engDev) devName = engDev[1].trim();
      if (devName && window.DeviceEngine) { speak(devName + ' ' + TA.turnOn, 'ta'); DeviceEngine.requestPermissionAndToggle(devName, true); return true; }
    }
    // Turn off device
    if (/நிறுத்து|மூடு|ஆப்|நிறுத்தம்/.test(raw)) {
      var devName2 = raw.replace(/நிறுத்து|மூடு|ஆப்|நிறுத்தம்/g, '').trim();
      var engDev2 = raw.match(/([A-Za-z][A-Za-z ]*)/);
      if (engDev2) devName2 = engDev2[1].trim();
      if (devName2 && window.DeviceEngine) { speak(devName2 + ' ' + TA.turnOff, 'ta'); DeviceEngine.requestPermissionAndToggle(devName2, false); return true; }
    }
    // Language switch
    if (/ஆங்கிலம்|ஆங்கில|தமிழ்|தமிழ|இந்தி|english|tamil|hindi/.test(lower)) {
      var lmap = {};
      lmap['ஆங்கிலம்'] = 'en'; lmap['ஆங்கில'] = 'en';
      lmap['தமிழ்'] = 'ta'; lmap['தமிழ'] = 'ta';
      lmap['இந்தி'] = 'hi';
      lmap['english'] = 'en'; lmap['tamil'] = 'ta'; lmap['hindi'] = 'hi';
      var found = null;
      Object.keys(lmap).forEach(function(k) { if (raw.indexOf(k) !== -1 || lower.indexOf(k) !== -1) found = lmap[k]; });
      if (found) { speak(TA.langChange, 'ta'); setTimeout(function() { if (window.LanguageEngine) LanguageEngine.setLanguage(found); }, 800); return true; }
    }
    // Demo
    if (/டெமோ|மாதிரி|demo/i.test(raw)) {
      speak(TA.demo, 'ta'); if (window.WeatherEngine) WeatherEngine.loadDemo(); return true;
    }
    // Fallback: try Tamil city map on entire input
    var fallbackCity = extractCity(raw);
    if (fallbackCity) { speak(fallbackCity + ' ' + TA.searching, 'ta'); doWeather(fallbackCity); return true; }
    return false;
  }

  function createRecognition(){
    var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!SR) return null;
    var r=new SR();
    r.continuous=false; r.interimResults=false; r.maxAlternatives=5;
    r.onresult=function(e){
      var raw=e.results[0][0].transcript.trim();
      console.log('[Voice] Heard:',raw); showTranscript(raw); processIntent(raw,raw.toLowerCase());
    };
    r.onerror=function(e){
      console.warn('[Voice] error:',e.error);
      if(e.error!=='no-speech'&&e.error!=='aborted') showToast('Voice error: '+e.error,'error');
      stopListening();
    };
    r.onend=function(){ stopListening(); };
    return r;
  }

  function init(){
    var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!SR){ var b=document.getElementById('voice-btn'); if(b) b.disabled=true; console.warn('[Voice] not supported'); return; }
    recognition=createRecognition();
    recognition.lang=getLocale(window.AppState?AppState.language:'en');
    var fab=document.getElementById('voice-btn');
    if(fab) fab.addEventListener('click',function(){ isListening?stopListening():startListening(); });
    var nav=document.getElementById('voice-nav-btn');
    if(nav) nav.addEventListener('click',function(){ isListening?stopListening():startListening(); });
    updateVoiceLangDisplay(window.AppState?AppState.language:'en');
    console.log('[Voice] init OK, lang='+recognition.lang);
  }

  function startListening(){
    if(!recognition){ showToast('Voice not supported','error'); return; }
    var lang=window.AppState?AppState.language:'en';
    recognition=createRecognition(); recognition.lang=getLocale(lang);
    isListening=true;
    try{ recognition.start(); }catch(e){ console.warn('[Voice] start:',e); }
    updateUI(true);
    showToast('\uD83C\uDF99\uFE0F Listening in '+(LANG_NAMES[lang]||lang),'info');
    speak(getListeningPhrase(lang),lang);
  }

  function getListeningPhrase(lang){
    var ph={en:'Listening. Say a command.',ta:TA.listen,es:'Escuchando.',fr:'J\'\u00e9coute.',
      de:'Ich h\u00f6re zu.',pt:'Ouvindo.',hi:'\u0938\u0941\u0928 \u0930\u0939\u093e \u0939\u0942\u0901',
      te:'\u0c35\u0c3f\u0c02\u0c1f\u0c41\u0c28\u0c4d\u0c28\u0c3e\u0c28\u0c41',
      bn:'\u09b6\u09c1\u09a8\u099b\u09bf',ar:'\u0623\u0633\u062a\u0645\u0639',
      zh:'\u6b63\u5728\u542c',ja:'\u8074\u3044\u3066\u3044\u307e\u3059',
      ko:'\ub4e3\uace0 \uc788\uc2b5\ub2c8\ub2e4',ru:'\u0421\u043b\u0443\u0448\u0430\u044e',
      it:'Sto ascoltando.',tr:'Dinliyorum.'};
    return ph[lang]||'Listening';
  }

  function stopListening(){
    isListening=false; if(recognition){ try{ recognition.abort(); }catch(e){} } updateUI(false);
  }

  function updateVoiceLangDisplay(lang){
    var el=document.getElementById('voice-lang-current'); if(el) el.textContent=LANG_NAMES[lang]||'English';
  }

  function updateUI(on){
    var fab=document.getElementById('fab-mic-icon'),btn=document.getElementById('voice-btn'),
        ind=document.getElementById('nav-voice-indicator'),bdg=document.getElementById('voice-status-badge'),
        nav=document.getElementById('voice-nav-btn');
    if(fab) fab.className=on?'fa-solid fa-stop':'fa-solid fa-microphone';
    if(btn) btn.classList.toggle('listening',on);
    if(nav) nav.classList.toggle('listening',on);
    if(ind) ind.classList.toggle('hidden',!on);
    if(bdg){ bdg.textContent=on?'Listening':'Off'; bdg.classList.toggle('listening',on); }
  }

  function showTranscript(txt){
    var el=document.getElementById('voice-transcript'),te=document.getElementById('voice-transcript-text');
    if(el&&te){ te.textContent=txt; el.classList.remove('hidden'); setTimeout(function(){ el.classList.add('hidden'); },6000); }
  }

  function processIntent(raw,lower){
    var lang=window.AppState?AppState.language:'en';
    console.log('[Voice] Intent:', raw, 'lang:', lang);

    // Tamil — use dedicated processor
    if(lang==='ta'){ if(processTamil(raw)) return; speak(TA.noUnderstand,'ta'); showToast(TA.noUnderstandToast,'warn'); return; }

    // Weather keywords per language
    var WEATHER_WORDS = {
      en: /(?:weather|forecast|temperature|climate|how(?:'s| is) (?:the |)(?:weather|temp))/i,
      hi: /(?:\u092e\u094c\u0938\u092e|\u0924\u093e\u092a\u092e\u093e\u0928|\u092c\u093e\u0930\u093f\u0936|\u092e\u094c\u0938\u092e\u0940|\u0935\u0947\u0926\u0930)/i,
      es: /(?:clima|tiempo|temperatura|pron\u00f3stico|qu\u00e9 tal el tiempo)/i,
      fr: /(?:m\u00e9t\u00e9o|temps|temp\u00e9rature|pr\u00e9visions|quel temps)/i,
      de: /(?:wetter|temperatur|vorhersage|wie ist das wetter)/i,
      pt: /(?:clima|tempo|temperatura|previs\u00e3o|como est\u00e1)/i,
      it: /(?:meteo|tempo|temperatura|previsioni|che tempo fa)/i,
      tr: /(?:hava|s\u0131cakl\u0131k|hava durumu|tahmin)/i,
      ru: /(?:\u043f\u043e\u0433\u043e\u0434\u0430|\u0442\u0435\u043c\u043f\u0435\u0440\u0430\u0442\u0443\u0440\u0430|\u043f\u0440\u043e\u0433\u043d\u043e\u0437|\u043a\u0430\u043a\u0430\u044f \u043f\u043e\u0433\u043e\u0434\u0430)/i,
      ar: /(?:\u0637\u0642\u0633|\u062d\u0631\u0627\u0631\u0629|\u062c\u0648|\u0645\u0646\u0627\u062e|\u0643\u064a\u0641 \u0627\u0644\u0637\u0642\u0633)/i,
      zh: /(?:\u5929\u6c14|\u6e29\u5ea6|\u9884\u62a5|\u6c14\u5019)/i,
      ja: /(?:\u5929\u6c17|\u6c17\u6e29|\u4e88\u5831)/i,
      ko: /(?:\ub0a0\uc528|\uc628\ub3c4|\uc608\ubcf4|\uae30\ud6c4)/i,
      te: /(?:\u0c35\u0c3e\u0c24\u0c3e\u0c35\u0c30\u0c23\u0c02|\u0c09\u0c37\u0c4d\u0c23\u0c4b\u0c17\u0c4d\u0c30\u0c24)/i,
      bn: /(?:\u0986\u09ac\u09b9\u09be\u0993\u09af\u09bc\u09be|\u09a4\u09be\u09aa\u09ae\u09be\u09a4\u09cd\u09b0\u09be|\u0986\u09ac\u09b9\u09be\u0993\u09af\u09bc\u09be \u0995\u09c7\u09ae\u09a8)/i
    };

    // "Getting weather for" phrases per language
    var GETTING_WEATHER = {
      en: 'Getting weather for ', hi: '\u092e\u094c\u0938\u092e \u0916\u094b\u091c \u0930\u0939\u093e \u0939\u0942\u0901 ',
      es: 'Buscando clima de ', fr: 'Recherche m\u00e9t\u00e9o pour ',
      de: 'Suche Wetter f\u00fcr ', pt: 'Buscando clima de ',
      it: 'Cerco meteo per ', tr: 'Hava durumu aran\u0131yor ',
      ru: '\u0418\u0449\u0443 \u043f\u043e\u0433\u043e\u0434\u0443 \u0434\u043b\u044f ', ar: '\u0627\u0644\u0628\u062d\u062b \u0639\u0646 \u0627\u0644\u0637\u0642\u0633 ',
      zh: '\u6b63\u5728\u67e5\u627e\u5929\u6c14 ', ja: '\u5929\u6c17\u3092\u691c\u7d22\u4e2d ',
      ko: '\ub0a0\uc528 \uac80\uc0c9 \uc911 ', te: '\u0c35\u0c3e\u0c24\u0c3e\u0c35\u0c30\u0c23\u0c02 \u0c35\u0c46\u0c24\u0c41\u0c15\u0c41\u0c24\u0c41\u0c28\u0c4d\u0c28\u0c3e\u0c28\u0c41 ',
      bn: '\u0986\u09ac\u09b9\u09be\u0993\u09af\u09bc\u09be \u0996\u09c1\u0981\u099c\u099b\u09bf '
    };

    // Preposition words that connect weather keyword to city name
    var PREPS = /(?:in|for|at|of|en|a|\u00e0|de|di|f\u00fcr|para|v|\u0432|\u0641\u064a|\u306e|\uc758)\s*/i;

    // Try to match weather keyword + city
    var wPat = WEATHER_WORDS[lang] || WEATHER_WORDS.en;
    if (wPat.test(raw)) {
      // Extract city: remove the weather keyword, then remove prepositions
      var cityPart = raw.replace(wPat, '').replace(PREPS, '').trim();
      // Try English city name embedded
      if (!cityPart || cityPart.length < 2) {
        var engCity = raw.match(/([A-Za-z][A-Za-z ]{1,})/);
        if (engCity) cityPart = engCity[1].trim();
      }
      // Try language-specific city maps
      if (!cityPart || cityPart.length < 2 || !/[A-Za-z]/.test(cityPart)) {
        var cityMaps = { hi: HI_CITIES, ja: JA_CITIES, te: TE_CITIES, ko: KO_CITIES, bn: BN_CITIES, zh: ZH_CITIES, ru: RU_CITIES, ar: AR_CITIES };
        var cmap = cityMaps[lang];
        if (cmap) {
          var cmKeys = Object.keys(cmap);
          for (var cm = 0; cm < cmKeys.length; cm++) {
            if (raw.indexOf(cmKeys[cm]) !== -1) { cityPart = cmap[cmKeys[cm]]; break; }
          }
        }
        // Also try passing the non-Latin text directly (OpenWeatherMap sometimes accepts it)
        if ((!cityPart || cityPart.length < 2 || !/[A-Za-z]/.test(cityPart))) {
          var remaining = raw.replace(wPat, '').replace(PREPS, '').trim();
          if (remaining.length > 1) cityPart = remaining;
        }
      }
      if (cityPart && cityPart.length > 1) {
        speak((GETTING_WEATHER[lang]||GETTING_WEATHER.en) + cityPart, lang);
        doWeather(cityPart); return;
      }
      // No city — report current weather
      if (window.AppState && AppState.weather) {
        var w = AppState.weather;
        speak((GETTING_WEATHER[lang]||'') + w.city + ' ' + w.temp + '\u00b0C, ' + translateCondition(w.condition, lang), lang);
      } else {
        var NO_CITY = {
          en: 'Please search for a city first',
          hi: '\u092a\u0939\u0932\u0947 \u0915\u094b\u0908 \u0936\u0939\u0930 \u0916\u094b\u091c\u0947\u0902',
          es: 'Primero busque una ciudad',
          fr: "D'abord, cherchez une ville",
          de: 'Bitte suchen Sie zuerst eine Stadt',
          pt: 'Primeiro pesquise uma cidade',
          it: 'Prima cerca una citt\u00e0',
          tr: '\u00d6nce bir \u015fehir aray\u0131n',
          ru: '\u0421\u043d\u0430\u0447\u0430\u043b\u0430 \u043d\u0430\u0439\u0434\u0438\u0442\u0435 \u0433\u043e\u0440\u043e\u0434',
          ar: '\u0627\u0628\u062d\u062b \u0639\u0646 \u0645\u062f\u064a\u0646\u0629 \u0623\u0648\u0644\u0627\u064b',
          zh: '\u8bf7\u5148\u641c\u7d22\u57ce\u5e02',
          ja: '\u307e\u305a\u90fd\u5e02\u3092\u691c\u7d22\u3057\u3066\u304f\u3060\u3055\u3044',
          ko: '\uba3c\uc800 \ub3c4\uc2dc\ub97c \uac80\uc0c9\ud558\uc138\uc694',
          te: '\u0c2e\u0c41\u0c02\u0c26\u0c41 \u0c12\u0c15 \u0c28\u0c17\u0c30\u0c3e\u0c28\u0c4d\u0c28\u0c3f \u0c35\u0c46\u0c24\u0c15\u0c02\u0c21\u0c3f',
          bn: '\u09aa\u09cd\u09b0\u09a5\u09ae\u09c7 \u098f\u0995\u099f\u09bf \u09b6\u09b9\u09b0 \u0996\u09c1\u0981\u099c\u09c1\u09a8'
        };
        speak(NO_CITY[lang] || NO_CITY.en, lang); showToast(NO_CITY[lang] || NO_CITY.en, 'warn');
      }
      return;
    }

    // Location commands per language
    var LOCATION_WORDS = {
      en: /my location|current location|where am i|locate me/i,
      hi: /\u092e\u0947\u0930\u093e? \u0938\u094d\u0925\u093e\u0928|\u092e\u0947\u0930\u0940 \u091c\u0917\u0939|\u092e\u0948\u0902 \u0915\u0939\u093e\u0902/i,
      es: /mi ubicaci\u00f3n|d\u00f3nde estoy|local\u00edzame/i,
      fr: /ma position|o\u00f9 suis-je|me localiser/i,
      de: /mein standort|wo bin ich/i,
      pt: /minha localiza\u00e7\u00e3o|onde estou/i,
      it: /la mia posizione|dove sono/i,
      tr: /konumum|neredeyim/i,
      ru: /\u043c\u043e\u0451 \u043c\u0435\u0441\u0442\u043e|\u0433\u0434\u0435 \u044f/i,
      ar: /\u0645\u0648\u0642\u0639\u064a|\u0623\u064a\u0646 \u0623\u0646\u0627/i,
      zh: /\u6211\u7684\u4f4d\u7f6e|\u6211\u5728\u54ea/i,
      ja: /\u79c1\u306e\u4f4d\u7f6e|\u73fe\u5728\u5730/i,
      ko: /\ub0b4 \uc704\uce58|\ub098 \uc5b4\ub514/i,
      te: /\u0c28\u0c3e \u0c32\u0c4a\u0c15\u0c47\u0c37\u0c28\u0c4d/i,
      bn: /\u0986\u09ae\u09be\u09b0 \u0985\u09ac\u09b8\u09cd\u09a5\u09be\u09a8/i
    };
    var locPat = LOCATION_WORDS[lang] || LOCATION_WORDS.en;
    if (locPat.test(raw) || LOCATION_WORDS.en.test(lower)) {
      var LOC_MSG = {
        en: 'Getting your location', hi: '\u0906\u092a\u0915\u093e \u0938\u094d\u0925\u093e\u0928 \u0916\u094b\u091c \u0930\u0939\u093e \u0939\u0942\u0901',
        es: 'Buscando tu ubicaci\u00f3n', fr: 'Recherche de votre position',
        de: 'Suche Ihren Standort', pt: 'Buscando sua localiza\u00e7\u00e3o',
        it: 'Cerco la tua posizione', tr: 'Konumunuz aran\u0131yor',
        ru: '\u0418\u0449\u0443 \u0432\u0430\u0448\u0435 \u043c\u0435\u0441\u0442\u043e\u043f\u043e\u043b\u043e\u0436\u0435\u043d\u0438\u0435',
        ar: '\u062c\u0627\u0631\u064a \u0627\u0644\u0628\u062d\u062b \u0639\u0646 \u0645\u0648\u0642\u0639\u0643',
        zh: '\u6b63\u5728\u83b7\u53d6\u4f60\u7684\u4f4d\u7f6e', ja: '\u4f4d\u7f6e\u3092\u53d6\u5f97\u4e2d',
        ko: '\uc704\uce58\ub97c \uac80\uc0c9 \uc911', ta: '\u0b89\u0b99\u0bcd\u0b95\u0bb3\u0bcd \u0b87\u0b9f\u0ba4\u0bcd\u0ba4\u0bc8 \u0b95\u0ba3\u0bcd\u0b9f\u0bb1\u0bbf\u0b95\u0bbf\u0bb1\u0bc7\u0ba9\u0bcd',
        te: '\u0c2e\u0c40 \u0c38\u0c4d\u0c25\u0c3e\u0c28\u0c02 \u0c15\u0c28\u0c41\u0c17\u0c4a\u0c28\u0c1f\u0c02',
        bn: '\u0986\u09aa\u09a8\u09be\u09b0 \u0985\u09ac\u09b8\u09cd\u09a5\u09be\u09a8 \u0996\u09c1\u0981\u099c\u099b\u09bf'
      };
      speak(LOC_MSG[lang] || LOC_MSG.en, lang);
      if (window.app && window.app.detectLocation) window.app.detectLocation();
      return;
    }

    // Device ON commands per language
    var ON_WORDS = {
      en: /(?:turn on|switch on|enable)\s+(.+)/i,
      hi: /(?:\u091a\u093e\u0932\u0942 \u0915\u0930\u094b|\u0911\u0928 \u0915\u0930\u094b|\u091a\u093e\u0932\u0942)\s+(.+)/i,
      es: /(?:encender|activar|prender)\s+(.+)/i,
      fr: /(?:allumer|activer)\s+(.+)/i,
      de: /(?:einschalten|anmachen)\s+(.+)/i,
      pt: /(?:ligar|ativar)\s+(.+)/i,
      it: /(?:accendere|attivare|accendi)\s+(.+)/i,
      tr: /(?:a\u00e7|a\u00e7mak)\s+(.+)/i,
      ru: /(?:\u0432\u043a\u043b\u044e\u0447\u0438|\u0432\u043a\u043b\u044e\u0447\u0438\u0442\u044c)\s+(.+)/i,
      ar: /(?:\u0634\u063a\u0644|\u0641\u0639\u0644)\s+(.+)/i,
      zh: /(?:\u5f00\u542f|\u6253\u5f00)\s*(.+)/i,
      ja: /(.+?)\u3092?(?:\u3064\u3051\u3066|\u30aa\u30f3)/i,
      ko: /(.+?)\s*(?:\ucf1c|\ucf1c\uc918)/i
    };
    var OFF_WORDS = {
      en: /(?:turn off|switch off|disable)\s+(.+)/i,
      hi: /(?:\u092c\u0902\u0926 \u0915\u0930\u094b|\u0911\u092b \u0915\u0930\u094b|\u092c\u0902\u0926)\s+(.+)/i,
      es: /(?:apagar|desactivar)\s+(.+)/i,
      fr: /(?:\u00e9teindre|d\u00e9sactiver|\u00e9teins)\s+(.+)/i,
      de: /(?:ausschalten|ausmachen)\s+(.+)/i,
      pt: /(?:desligar|desativar)\s+(.+)/i,
      it: /(?:spegnere|disattivare|spegni)\s+(.+)/i,
      tr: /(?:kapat|kapatmak)\s+(.+)/i,
      ru: /(?:\u0432\u044b\u043a\u043b\u044e\u0447\u0438|\u0432\u044b\u043a\u043b\u044e\u0447\u0438\u0442\u044c)\s+(.+)/i,
      ar: /(?:\u0623\u0648\u0642\u0641|\u0623\u0637\u0641\u0626)\s+(.+)/i,
      zh: /(?:\u5173\u95ed|\u5173\u6389)\s*(.+)/i,
      ja: /(.+?)\u3092?(?:\u6d88\u3057\u3066|\u30aa\u30d5)/i,
      ko: /(.+?)\s*(?:\uaebc|\uaebc\uc918)/i
    };

    // Try device ON
    var onPat = ON_WORDS[lang] || ON_WORDS.en;
    var onM = raw.match(onPat);
    if (!onM) onM = lower.match(ON_WORDS.en); // fallback to English
    if (onM && window.DeviceEngine) {
      var devName = (onM[1] || onM[2] || '').trim();
      DeviceEngine.requestPermissionAndToggle(devName, true);
      return;
    }

    // Try device OFF
    var offPat = OFF_WORDS[lang] || OFF_WORDS.en;
    var offM = raw.match(offPat);
    if (!offM) offM = lower.match(OFF_WORDS.en);
    if (offM && window.DeviceEngine) {
      var devName2 = (offM[1] || offM[2] || '').trim();
      DeviceEngine.requestPermissionAndToggle(devName2, false);
      return;
    }

    // Language switch (works in all langs via English keywords too)
    var lm=lower.match(/(?:switch to|change to|use|speak|cambiar a|changer en|wechseln zu)\s+([a-z\u00c0-\u024f]+)/i);
    if(lm&&LANG_MAP[lm[1].toLowerCase()]){
      var lc=LANG_MAP[lm[1].toLowerCase()]; speak('Switching to '+lm[1],lang);
      setTimeout(function(){ if(window.LanguageEngine) LanguageEngine.setLanguage(lc); },800); return;
    }

    // Demo
    if(/demo|sample|test|\u0921\u0947\u092e\u094b|muestra|essai|probe/i.test(lower)){
      var DEMO_MSG = {
        en: 'Loading demo', hi: '\u0921\u0947\u092e\u094b \u0932\u094b\u0921 \u0939\u094b \u0930\u0939\u093e \u0939\u0948',
        es: 'Cargando demo', fr: 'Chargement de la d\u00e9mo',
        de: 'Demo wird geladen', pt: 'Carregando demo', it: 'Caricamento demo',
        tr: 'Demo y\u00fckleniyor', ru: '\u0417\u0430\u0433\u0440\u0443\u0437\u043a\u0430 \u0434\u0435\u043c\u043e',
        ar: '\u062a\u062d\u0645\u064a\u0644 \u0627\u0644\u0639\u0631\u0636',
        zh: '\u52a0\u8f7d\u6f14\u793a', ja: '\u30c7\u30e2\u3092\u8aad\u307f\u8fbc\u307f\u4e2d',
        ko: '\ub370\ubaa8 \ub85c\ub4dc \uc911', ta: '\u0b9f\u0bc6\u0bae\u0bcb \u0ba4\u0b95\u0bb5\u0bb2\u0bcd \u0b8f\u0bb1\u0bcd\u0bb1\u0bc1\u0b95\u0bbf\u0bb1\u0bc7\u0ba9\u0bcd',
        te: '\u0c21\u0c46\u0c2e\u0c4b \u0c32\u0c4b\u0c21\u0c4d \u0c05\u0c35\u0c41\u0c24\u0c4b\u0c02\u0c26\u0c3f',
        bn: '\u09a1\u09c7\u09ae\u09cb \u09b2\u09cb\u09a1 \u09b9\u099a\u09cd\u099b\u09c7'
      };
      speak(DEMO_MSG[lang] || DEMO_MSG.en, lang); if(window.WeatherEngine) WeatherEngine.loadDemo(); return;
    }

    // Universal fallback: if it looks like a city name (2+ alpha chars), search weather
    var cityFallback = raw.match(/([A-Za-z][A-Za-z ]{1,})/);
    if (cityFallback && cityFallback[1].trim().length > 2) {
      var city = cityFallback[1].trim();
      // Filter out common non-city words
      if (!/^(the|this|that|what|how|please|can|you|i|my|is|are|it|a|an)$/i.test(city)) {
        speak((GETTING_WEATHER[lang]||GETTING_WEATHER.en) + city, lang);
        doWeather(city); return;
      }
    }

    // Not understood
    var SORRY = {
      en: "Sorry, I didn't understand that",
      hi: '\u092e\u093e\u092b \u0915\u0940\u091c\u093f\u090f, \u0938\u092e\u091d \u0928\u0939\u0940\u0902 \u0906\u092f\u093e',
      es: 'Lo siento, no entend\u00ed',
      fr: "D\u00e9sol\u00e9, je n'ai pas compris",
      de: 'Entschuldigung, das habe ich nicht verstanden',
      pt: 'Desculpe, n\u00e3o entendi',
      it: 'Scusa, non ho capito',
      tr: '\u00dczg\u00fcn\u00fcm, anlamad\u0131m',
      ru: '\u0418\u0437\u0432\u0438\u043d\u0438\u0442\u0435, \u044f \u043d\u0435 \u043f\u043e\u043d\u044f\u043b',
      ar: '\u0639\u0630\u0631\u0627\u060c \u0644\u0645 \u0623\u0641\u0647\u0645',
      zh: '\u62b1\u6b49\uff0c\u6211\u6ca1\u542c\u61c2',
      ja: '\u3059\u307f\u307e\u305b\u3093\u3001\u7406\u89e3\u3067\u304d\u307e\u305b\u3093\u3067\u3057\u305f',
      ko: '\uc8c4\uc1a1\ud569\ub2c8\ub2e4, \uc774\ud574\ud558\uc9c0 \ubabb\ud588\uc2b5\ub2c8\ub2e4',
      te: '\u0c15\u0c4d\u0c37\u0c2e\u0c3f\u0c02\u0c1a\u0c02\u0c21\u0c3f, \u0c05\u0c30\u0c4d\u0c25\u0c02 \u0c15\u0c3e\u0c32\u0c47\u0c26\u0c41',
      bn: '\u09a6\u09c1\u0983\u0996\u09bf\u09a4, \u09ac\u09c1\u099d\u09a4\u09c7 \u09aa\u09be\u09b0\u09bf\u09a8\u09bf'
    };
    showToast('Did not understand: "'+raw+'"','warn');
    speak(SORRY[lang] || SORRY.en, lang);
  }

  function speak(text,lang){
    if(!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    var utt=new SpeechSynthesisUtterance(text);
    utt.lang=getLocale(lang||'en'); utt.rate=1.0; utt.pitch=1;
    var go=function(){
      if (_cachedVoices.length === 0) loadVoices();
      var pref = findBestVoice(lang);
      if (pref) { utt.voice = pref; console.log('[Voice] Using voice:', pref.name, pref.lang); }
      else { console.log('[Voice] No voice found for', lang, '- using utt.lang:', utt.lang); }
      window.speechSynthesis.speak(utt);
    };
    if(_cachedVoices.length>0 || window.speechSynthesis.getVoices().length>0){ go(); }
    else {
      var origHandler = window.speechSynthesis.onvoiceschanged;
      window.speechSynthesis.onvoiceschanged = function() {
        loadVoices();
        if (origHandler) origHandler();
        go();
      };
    }
  }


  // Listen for a yes/no voice response (for device permission flow)
  function listenForPermission(callback) {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { callback(false); return; }

    var permRec = new SR();
    var lang = window.AppState ? AppState.language : 'en';
    permRec.lang = getLocale(lang);
    permRec.continuous = false;
    permRec.interimResults = false;
    permRec.maxAlternatives = 5;

    var YES_WORDS = /^(yes|yeah|sure|ok|okay|yep|yup|allow|right|alright|of course|\u0b86\u0bae\u0bcd|\u0b86\u0b9e\u0bcd|\u0b86\u0bae\u0bbe|\u0b86\u0bae\u0bbe\u0bae\u0bcd|\u0b9a\u0bb0\u0bbf|\u0939\u093e\u0901|\u0939\u093e\u0902|\u0939\u093e\u0928|s\u00ed|si|oui|ja|sim|da|\u306f\u3044|\u4e07|\ub124)$/i;
    var NO_WORDS  = /^(no|nope|nah|cancel|deny|stop|don't|\u0b87\u0bb2\u0bcd\u0bb2\u0bc8|\u0ba8\u0bbf\u0bb1\u0bc1\u0ba4\u0bcd\u0ba4\u0bc1|\u0bb5\u0bc7\u0ba3\u0bcd\u0b9f\u0bbe\u0bae\u0bcd|\u0bb5\u0bc7\u0ba3\u0bcd\u0b9f\u0bbe|\u0928\u0939\u0940\u0902|\u0930\u0941\u0915\u094b|\u0928\u0939\u0940\u0902|non|nein|n\u00e3o|\u043d\u0435\u0442|\u3044\u3044\u3048|\u4e0d|\uc544\ub2c8\uc694)$/i;
    var _resolved = false;

    var permTimeout = setTimeout(function() {
      if (!_resolved) { _resolved = true; try { permRec.abort(); } catch(e) {} callback(false); }
    }, 6000);

    permRec.onresult = function(e) {
      if (_resolved) return;
      var transcript = e.results[0][0].transcript.trim().toLowerCase();
      console.log('[Voice] Permission heard:', transcript);
      showTranscript(transcript);
      var words = transcript.split(/\s+/);
      for (var i = 0; i < words.length; i++) {
        if (YES_WORDS.test(words[i])) { _resolved = true; clearTimeout(permTimeout); callback(true); return; }
        if (NO_WORDS.test(words[i]))  { _resolved = true; clearTimeout(permTimeout); callback(false); return; }
      }
      _resolved = true; clearTimeout(permTimeout); callback(false);
    };
    permRec.onerror = function(e) {
      console.warn('[Voice] Permission listen error:', e.error);
      if (!_resolved) { _resolved = true; clearTimeout(permTimeout); callback(false); }
    };
    permRec.onend = function() {
      if (!_resolved) { _resolved = true; clearTimeout(permTimeout); callback(false); }
    };

    try { permRec.start(); console.log('[Voice] Listening for yes/no...'); }
    catch(e) { console.warn('[Voice] Permission listen start failed:', e); if (!_resolved) { _resolved = true; clearTimeout(permTimeout); callback(false); } }
  }

  // Speak text and call back when speech finishes
  function speakAndWait(text, lang, cb) {
    if (!window.speechSynthesis) { if (cb) cb(); return; }
    window.speechSynthesis.cancel();
    var utt = new SpeechSynthesisUtterance(text);
    utt.lang = getLocale(lang || 'en'); utt.rate = 1.0; utt.pitch = 1;
    utt.onend = function() { if (cb) cb(); };
    utt.onerror = function() { if (cb) cb(); };
    var go = function() {
      if (_cachedVoices.length === 0) loadVoices();
      var pref = findBestVoice(lang);
      if (pref) utt.voice = pref;
      window.speechSynthesis.speak(utt);
    };
    if (_cachedVoices.length > 0 || window.speechSynthesis.getVoices().length > 0) { go(); }
    else {
      var origH = window.speechSynthesis.onvoiceschanged;
      window.speechSynthesis.onvoiceschanged = function() { loadVoices(); if (origH) origH(); go(); };
    }
  }

  function onLanguageChange(lang){
    updateVoiceLangDisplay(lang);
    if(recognition) recognition.lang=getLocale(lang);
    console.log('[Voice] lang changed:',lang,getLocale(lang));
  }

  return { init:init,startListening:startListening,stopListening:stopListening,
           speak:speak,speakAndWait:speakAndWait,processIntent:processIntent,
           onLanguageChange:onLanguageChange,listenForPermission:listenForPermission };
})();
console.log('[WeatherSphere] VoiceEngine loaded');
