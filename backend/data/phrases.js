// Everyday travel phrases in nine Indian languages, written in each language's own script with a
// simple English-letter pronunciation. `speech` is the BCP-47 code browsers use for text-to-speech.

export const PHRASE_KEYS = [
  { key: 'hello', english: 'Hello' },
  { key: 'thanks', english: 'Thank you' },
  { key: 'yes', english: 'Yes' },
  { key: 'no', english: 'No' },
  { key: 'sorry', english: 'Sorry / Excuse me' },
  { key: 'howMuch', english: 'How much is this?' },
  { key: 'expensive', english: 'That is too expensive' },
  { key: 'toilet', english: 'Where is the toilet?' },
  { key: 'station', english: 'Where is the railway station?' },
  { key: 'water', english: 'Water' },
  { key: 'lessSpicy', english: 'Less spicy, please' },
  { key: 'tasty', english: 'The food is delicious' },
  { key: 'notUnderstand', english: "I don't understand" },
  { key: 'help', english: 'Please help me' },
  { key: 'police', english: 'Call the police' },
];

export const LANGUAGES = [
  {
    code: 'hi', name: 'Hindi', native: 'हिन्दी', speech: 'hi-IN',
    spokenIn: 'Delhi, Uttar Pradesh, Rajasthan, Uttarakhand, Himachal Pradesh and widely across North India',
    phrases: {
      hello: ['नमस्ते', 'namaste'], thanks: ['धन्यवाद', 'dhanyavaad'], yes: ['हाँ', 'haan'], no: ['नहीं', 'nahin'],
      sorry: ['माफ़ कीजिए', 'maaf kijiye'], howMuch: ['यह कितने का है?', 'yeh kitne ka hai?'],
      expensive: ['बहुत महँगा है', 'bahut mehenga hai'], toilet: ['टॉयलेट कहाँ है?', 'toilet kahaan hai?'],
      station: ['रेलवे स्टेशन कहाँ है?', 'railway station kahaan hai?'], water: ['पानी', 'paani'],
      lessSpicy: ['कम तीखा, प्लीज़', 'kam teekha, please'], tasty: ['खाना बहुत स्वादिष्ट है', 'khaana bahut swaadisht hai'],
      notUnderstand: ['मुझे समझ नहीं आया', 'mujhe samajh nahin aaya'], help: ['कृपया मेरी मदद कीजिए', 'kripya meri madad kijiye'],
      police: ['पुलिस को बुलाइए', 'police ko bulaaiye'],
    },
  },
  {
    code: 'ta', name: 'Tamil', native: 'தமிழ்', speech: 'ta-IN',
    spokenIn: 'Tamil Nadu and Puducherry',
    phrases: {
      hello: ['வணக்கம்', 'vanakkam'], thanks: ['நன்றி', 'nandri'], yes: ['ஆமாம்', 'aamaam'], no: ['இல்லை', 'illai'],
      sorry: ['மன்னிக்கவும்', 'mannikkavum'], howMuch: ['இது எவ்வளவு?', 'idhu evvalavu?'],
      expensive: ['ரொம்ப விலை அதிகம்', 'romba vilai adhigam'], toilet: ['கழிப்பறை எங்கே?', 'kazhipparai enge?'],
      station: ['ரயில் நிலையம் எங்கே?', 'rayil nilaiyam enge?'], water: ['தண்ணீர்', 'thanneer'],
      lessSpicy: ['காரம் குறைவாக', 'kaaram kuraivaaga'], tasty: ['சாப்பாடு ரொம்ப சுவையாக இருக்கிறது', 'saappaadu romba suvaiyaaga irukkiradhu'],
      notUnderstand: ['எனக்குப் புரியவில்லை', 'enakku puriyavillai'], help: ['தயவுசெய்து எனக்கு உதவுங்கள்', 'thayavuseidhu enakku udhavungal'],
      police: ['போலீஸைக் கூப்பிடுங்கள்', 'police-ai koopidungal'],
    },
  },
  {
    code: 'te', name: 'Telugu', native: 'తెలుగు', speech: 'te-IN',
    spokenIn: 'Andhra Pradesh and Telangana',
    phrases: {
      hello: ['నమస్కారం', 'namaskaaram'], thanks: ['ధన్యవాదాలు', 'dhanyavaadaalu'], yes: ['అవును', 'avunu'], no: ['వద్దు / కాదు', 'vaddu (no thanks) / kaadu (it is not)'],
      sorry: ['క్షమించండి', 'kshaminchandi'], howMuch: ['ఇది ఎంత?', 'idi enta?'],
      expensive: ['చాలా ఖరీదు', 'chaala khareedu'], toilet: ['టాయిలెట్ ఎక్కడ ఉంది?', 'toilet ekkada undi?'],
      station: ['రైల్వే స్టేషన్ ఎక్కడ ఉంది?', 'railway station ekkada undi?'], water: ['నీళ్ళు', 'neellu'],
      lessSpicy: ['కారం తక్కువగా', 'kaaram takkuvaga'], tasty: ['భోజనం చాలా రుచిగా ఉంది', 'bhojanam chaala ruchiga undi'],
      notUnderstand: ['నాకు అర్థం కాలేదు', 'naaku artham kaaledu'], help: ['దయచేసి నాకు సహాయం చేయండి', 'dayachesi naaku sahaayam cheyandi'],
      police: ['పోలీసులను పిలవండి', 'poleesulanu pilavandi'],
    },
  },
  {
    code: 'kn', name: 'Kannada', native: 'ಕನ್ನಡ', speech: 'kn-IN',
    spokenIn: 'Karnataka, including Hampi and Mysuru',
    phrases: {
      hello: ['ನಮಸ್ಕಾರ', 'namaskaara'], thanks: ['ಧನ್ಯವಾದಗಳು', 'dhanyavaadagalu'], yes: ['ಹೌದು', 'haudu'], no: ['ಇಲ್ಲ', 'illa'],
      sorry: ['ಕ್ಷಮಿಸಿ', 'kshamisi'], howMuch: ['ಇದು ಎಷ್ಟು?', 'idu eshtu?'],
      expensive: ['ತುಂಬಾ ದುಬಾರಿ', 'tumba dubaari'], toilet: ['ಶೌಚಾಲಯ ಎಲ್ಲಿದೆ?', 'shauchaalaya ellide?'],
      station: ['ರೈಲ್ವೆ ನಿಲ್ದಾಣ ಎಲ್ಲಿದೆ?', 'railve nildaana ellide?'], water: ['ನೀರು', 'neeru'],
      lessSpicy: ['ಖಾರ ಕಡಿಮೆ', 'khaara kadime'], tasty: ['ಊಟ ತುಂಬಾ ರುಚಿಯಾಗಿದೆ', 'oota tumba ruchiyaagide'],
      notUnderstand: ['ನನಗೆ ಅರ್ಥ ಆಗಲಿಲ್ಲ', 'nanage artha aagalilla'], help: ['ದಯವಿಟ್ಟು ನನಗೆ ಸಹಾಯ ಮಾಡಿ', 'dayavittu nanage sahaaya maadi'],
      police: ['ಪೊಲೀಸರನ್ನು ಕರೆಯಿರಿ', 'poleesarannu kareyiri'],
    },
  },
  {
    code: 'ml', name: 'Malayalam', native: 'മലയാളം', speech: 'ml-IN',
    spokenIn: 'Kerala, including Munnar and Alleppey',
    phrases: {
      hello: ['നമസ്കാരം', 'namaskaaram'], thanks: ['നന്ദി', 'nanni'], yes: ['അതെ', 'athe'], no: ['ഇല്ല', 'illa'],
      sorry: ['ക്ഷമിക്കണം', 'kshamikkanam'], howMuch: ['ഇതിന് എത്രയാണ്?', 'ithinu ethrayaanu?'],
      expensive: ['വളരെ വില കൂടുതലാണ്', 'valare vila kooduthalaanu'], toilet: ['ടോയ്‌ലറ്റ് എവിടെയാണ്?', 'toilet evideyaanu?'],
      station: ['റെയിൽവേ സ്റ്റേഷൻ എവിടെയാണ്?', 'railway station evideyaanu?'], water: ['വെള്ളം', 'vellam'],
      lessSpicy: ['എരിവ് കുറച്ച്', 'erivu kuracchu'], tasty: ['ഭക്ഷണം വളരെ രുചികരമാണ്', 'bhakshanam valare ruchikaramaanu'],
      notUnderstand: ['എനിക്ക് മനസ്സിലായില്ല', 'enikku manassilaayilla'], help: ['ദയവായി എന്നെ സഹായിക്കൂ', 'dayavaayi enne sahaayikkoo'],
      police: ['പോലീസിനെ വിളിക്കൂ', 'poleesine vilikkoo'],
    },
  },
  {
    code: 'bn', name: 'Bengali', native: 'বাংলা', speech: 'bn-IN',
    spokenIn: 'West Bengal, including Kolkata, and parts of the Andaman Islands; widely understood in Darjeeling',
    phrases: {
      hello: ['নমস্কার', 'nomoshkar'], thanks: ['ধন্যবাদ', 'dhonnobad'], yes: ['হ্যাঁ', 'hyan'], no: ['না', 'na'],
      sorry: ['মাফ করবেন', 'maaf korben'], howMuch: ['এটার দাম কত?', 'etar dam koto?'],
      expensive: ['খুব দামি', 'khub dami'], toilet: ['টয়লেট কোথায়?', 'toilet kothay?'],
      station: ['রেলস্টেশন কোথায়?', 'rail station kothay?'], water: ['জল', 'jol'],
      lessSpicy: ['ঝাল কম দেবেন', 'jhal kom deben'], tasty: ['খাবারটা খুব সুস্বাদু', 'khabar-ta khub shushadu'],
      notUnderstand: ['আমি বুঝতে পারছি না', 'ami bujhte parchhi na'], help: ['দয়া করে আমাকে সাহায্য করুন', 'doya kore amake shahajjo korun'],
      police: ['পুলিশ ডাকুন', 'pulish dakun'],
    },
  },
  {
    code: 'mr', name: 'Marathi', native: 'मराठी', speech: 'mr-IN',
    spokenIn: 'Maharashtra, including Mumbai, and widely understood in Goa',
    phrases: {
      hello: ['नमस्कार', 'namaskaar'], thanks: ['धन्यवाद', 'dhanyavaad'], yes: ['हो', 'ho'], no: ['नाही', 'naahi'],
      sorry: ['माफ करा', 'maaf kara'], howMuch: ['याची किंमत किती?', 'yaachi kimmat kiti?'],
      expensive: ['खूप महाग आहे', 'khoop mahaag aahe'], toilet: ['शौचालय कुठे आहे?', 'shauchaalay kuthe aahe?'],
      station: ['रेल्वे स्टेशन कुठे आहे?', 'railway station kuthe aahe?'], water: ['पाणी', 'paani'],
      lessSpicy: ['कमी तिखट', 'kami tikhat'], tasty: ['जेवण खूप छान आहे', 'jevan khoop chhaan aahe'],
      notUnderstand: ['मला समजलं नाही', 'mala samajla naahi'], help: ['कृपया मला मदत करा', 'krupaya mala madat kara'],
      police: ['पोलिसांना बोलवा', 'polisaanna bolva'],
    },
  },
  {
    code: 'gu', name: 'Gujarati', native: 'ગુજરાતી', speech: 'gu-IN',
    spokenIn: 'Gujarat, and by large communities in Mumbai',
    phrases: {
      hello: ['નમસ્તે', 'namaste'], thanks: ['આભાર', 'aabhaar'], yes: ['હા', 'haa'], no: ['ના', 'naa'],
      sorry: ['માફ કરજો', 'maaf karjo'], howMuch: ['આ કેટલાનું છે?', 'aa ketlaanu chhe?'],
      expensive: ['બહુ મોંઘું છે', 'bahu monghu chhe'], toilet: ['શૌચાલય ક્યાં છે?', 'shauchaalay kyaan chhe?'],
      station: ['રેલવે સ્ટેશન ક્યાં છે?', 'railway station kyaan chhe?'], water: ['પાણી', 'paani'],
      lessSpicy: ['ઓછું તીખું', 'ochhu teekhu'], tasty: ['જમવાનું બહુ સ્વાદિષ્ટ છે', 'jamvaanu bahu swaadisht chhe'],
      notUnderstand: ['મને સમજાયું નહીં', 'mane samjaayu nahin'], help: ['કૃપા કરીને મને મદદ કરો', 'krupa karine mane madad karo'],
      police: ['પોલીસને બોલાવો', 'police ne bolaavo'],
    },
  },
  {
    code: 'pa', name: 'Punjabi', native: 'ਪੰਜਾਬੀ', speech: 'pa-IN',
    spokenIn: 'Punjab, including Amritsar',
    phrases: {
      hello: ['ਸਤ ਸ੍ਰੀ ਅਕਾਲ', 'sat sri akaal'], thanks: ['ਧੰਨਵਾਦ', 'dhanvaad'], yes: ['ਹਾਂ', 'haan'], no: ['ਨਹੀਂ', 'nahin'],
      sorry: ['ਮਾਫ਼ ਕਰਨਾ', 'maaf karna'], howMuch: ['ਇਹ ਕਿੰਨੇ ਦਾ ਹੈ?', 'eh kinne da hai?'],
      expensive: ['ਬਹੁਤ ਮਹਿੰਗਾ ਹੈ', 'bahut mehnga hai'], toilet: ['ਟਾਇਲਟ ਕਿੱਥੇ ਹੈ?', 'toilet kitthe hai?'],
      station: ['ਰੇਲਵੇ ਸਟੇਸ਼ਨ ਕਿੱਥੇ ਹੈ?', 'railway station kitthe hai?'], water: ['ਪਾਣੀ', 'paani'],
      lessSpicy: ['ਘੱਟ ਮਿਰਚ', 'ghatt mirch'], tasty: ['ਖਾਣਾ ਬਹੁਤ ਸੁਆਦੀ ਹੈ', 'khaana bahut suaadi hai'],
      notUnderstand: ['ਮੈਨੂੰ ਸਮਝ ਨਹੀਂ ਆਈ', 'mainu samajh nahin aayi'], help: ['ਕਿਰਪਾ ਕਰਕੇ ਮੇਰੀ ਮਦਦ ਕਰੋ', 'kirpa karke meri madad karo'],
      police: ['ਪੁਲਿਸ ਨੂੰ ਬੁਲਾਓ', 'police nu bulao'],
    },
  },
];

/** Which languages help most at each destination (first is the main local language). */
export const DESTINATION_LANGUAGES = {
  agra: ['hi'], jaipur: ['hi'], udaipur: ['hi'], varanasi: ['hi'], rishikesh: ['hi'], manali: ['hi'], delhi: ['hi'],
  'leh-ladakh': ['hi'], goa: ['mr', 'hi'], munnar: ['ml', 'ta'], alleppey: ['ml'], hampi: ['kn', 'te'], mysuru: ['kn'],
  darjeeling: ['hi', 'bn'], andaman: ['hi', 'bn', 'ta'], mumbai: ['mr', 'hi', 'gu'], amritsar: ['pa', 'hi'], puducherry: ['ta'],
};

/** Local-language notes for places whose own language is not in the list above. */
export const DESTINATION_LANGUAGE_NOTES = {
  goa: 'The local language is Konkani. Marathi and Hindi are widely understood, and English is common in tourist areas.',
  'leh-ladakh': 'The local language is Ladakhi; "Julley" (hello, thank you, goodbye) is the one word everyone uses. Hindi is widely understood.',
  darjeeling: 'Nepali is the most common language in the hills; Bengali and Hindi are widely understood.',
  andaman: 'Hindi is the most common shared language on the islands, with Bengali, Tamil and Telugu also spoken.',
  puducherry: 'Tamil is the main language. French is still seen on street signs in the old town.',
};
