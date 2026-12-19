// Towns and cities for the booking counter, in addition to the guide's own destinations.
// Positions are each town's centre, rounded to two decimals (about 1 km). The counter works out
// distances from them, so a traveller can start from home even when home is not a guide destination.
// `noRail`: the place has no railway station of its own (the last stretch is by road).
// `island`: no road or rail link to the mainland.

export const TOWNS = [
  // Andhra Pradesh
  ['guntur', 'Guntur', 'Andhra Pradesh', 16.31, 80.44],
  ['tenali', 'Tenali', 'Andhra Pradesh', 16.24, 80.64],
  ['narasaraopet', 'Narasaraopet', 'Andhra Pradesh', 16.24, 80.05],
  ['chilakaluripet', 'Chilakaluripet', 'Andhra Pradesh', 16.09, 80.17],
  ['bapatla', 'Bapatla', 'Andhra Pradesh', 15.90, 80.47],
  ['chirala', 'Chirala', 'Andhra Pradesh', 15.82, 80.35],
  ['ongole', 'Ongole', 'Andhra Pradesh', 15.51, 80.05],
  ['nellore', 'Nellore', 'Andhra Pradesh', 14.44, 79.99],
  ['kurnool', 'Kurnool', 'Andhra Pradesh', 15.83, 78.04],
  ['nandyal', 'Nandyal', 'Andhra Pradesh', 15.48, 78.48],
  ['kadapa', 'Kadapa', 'Andhra Pradesh', 14.47, 78.82],
  ['anantapur', 'Anantapur', 'Andhra Pradesh', 14.68, 77.60],
  ['chittoor', 'Chittoor', 'Andhra Pradesh', 13.22, 79.10],
  ['eluru', 'Eluru', 'Andhra Pradesh', 16.71, 81.10],
  ['machilipatnam', 'Machilipatnam', 'Andhra Pradesh', 16.19, 81.14],
  ['bhimavaram', 'Bhimavaram', 'Andhra Pradesh', 16.54, 81.52],
  ['kakinada', 'Kakinada', 'Andhra Pradesh', 16.99, 82.25],
  ['vizianagaram', 'Vizianagaram', 'Andhra Pradesh', 18.11, 83.40],
  ['srikakulam', 'Srikakulam', 'Andhra Pradesh', 18.30, 83.90],
  ['puttaparthi', 'Puttaparthi', 'Andhra Pradesh', 14.17, 77.81],
  // Telangana
  ['secunderabad', 'Secunderabad', 'Telangana', 17.44, 78.50],
  ['warangal', 'Warangal', 'Telangana', 17.97, 79.59],
  ['karimnagar', 'Karimnagar', 'Telangana', 18.44, 79.13],
  ['nizamabad', 'Nizamabad', 'Telangana', 18.67, 78.09],
  ['khammam', 'Khammam', 'Telangana', 17.25, 80.15],
  ['nalgonda', 'Nalgonda', 'Telangana', 17.06, 79.27],
  ['mahabubnagar', 'Mahabubnagar', 'Telangana', 16.74, 78.00],
  ['adilabad', 'Adilabad', 'Telangana', 19.67, 78.53],
  // Karnataka
  ['mangaluru', 'Mangaluru', 'Karnataka', 12.87, 74.84],
  ['hubballi', 'Hubballi', 'Karnataka', 15.36, 75.12],
  ['belagavi', 'Belagavi', 'Karnataka', 15.85, 74.50],
  ['kalaburagi', 'Kalaburagi', 'Karnataka', 17.33, 76.83],
  ['ballari', 'Ballari', 'Karnataka', 15.14, 76.92],
  ['davanagere', 'Davanagere', 'Karnataka', 14.46, 75.92],
  ['shivamogga', 'Shivamogga', 'Karnataka', 13.93, 75.57],
  // Tamil Nadu
  ['coimbatore', 'Coimbatore', 'Tamil Nadu', 11.02, 76.96],
  ['tiruchirappalli', 'Tiruchirappalli', 'Tamil Nadu', 10.80, 78.69],
  ['salem', 'Salem', 'Tamil Nadu', 11.66, 78.15],
  ['vellore', 'Vellore', 'Tamil Nadu', 12.92, 79.13],
  ['tirunelveli', 'Tirunelveli', 'Tamil Nadu', 8.71, 77.76],
  ['erode', 'Erode', 'Tamil Nadu', 11.34, 77.72],
  // Kerala
  ['kozhikode', 'Kozhikode', 'Kerala', 11.26, 75.78],
  ['thrissur', 'Thrissur', 'Kerala', 10.53, 76.21],
  ['kollam', 'Kollam', 'Kerala', 8.89, 76.61],
  ['kannur', 'Kannur', 'Kerala', 11.87, 75.37],
  ['kottayam', 'Kottayam', 'Kerala', 9.59, 76.52],
  ['palakkad', 'Palakkad', 'Kerala', 10.78, 76.65],
  // Maharashtra
  ['nagpur', 'Nagpur', 'Maharashtra', 21.15, 79.09],
  ['solapur', 'Solapur', 'Maharashtra', 17.66, 75.91],
  ['nanded', 'Nanded', 'Maharashtra', 19.15, 77.31],
  ['amravati', 'Amravati', 'Maharashtra', 20.93, 77.75],
  ['thane', 'Thane', 'Maharashtra', 19.22, 72.98],
  ['navi-mumbai', 'Navi Mumbai', 'Maharashtra', 19.03, 73.03],
  ['shirdi', 'Shirdi', 'Maharashtra', 19.77, 74.48],
  // Gujarat
  ['surat', 'Surat', 'Gujarat', 21.17, 72.83],
  ['rajkot', 'Rajkot', 'Gujarat', 22.30, 70.80],
  ['gandhinagar', 'Gandhinagar', 'Gujarat', 23.22, 72.65],
  ['jamnagar', 'Jamnagar', 'Gujarat', 22.47, 70.06],
  // North and centre
  ['noida', 'Noida', 'Uttar Pradesh', 28.54, 77.39],
  ['gurugram', 'Gurugram', 'Haryana', 28.46, 77.03],
  ['ghaziabad', 'Ghaziabad', 'Uttar Pradesh', 28.67, 77.45],
  ['faridabad', 'Faridabad', 'Haryana', 28.41, 77.32],
  ['kanpur', 'Kanpur', 'Uttar Pradesh', 26.45, 80.33],
  ['gorakhpur', 'Gorakhpur', 'Uttar Pradesh', 26.76, 83.37],
  ['meerut', 'Meerut', 'Uttar Pradesh', 28.98, 77.71],
  ['bareilly', 'Bareilly', 'Uttar Pradesh', 28.37, 79.43],
  ['jhansi', 'Jhansi', 'Uttar Pradesh', 25.45, 78.57],
  ['dehradun', 'Dehradun', 'Uttarakhand', 30.32, 78.03],
  ['ludhiana', 'Ludhiana', 'Punjab', 30.90, 75.85],
  ['jalandhar', 'Jalandhar', 'Punjab', 31.33, 75.58],
  ['jammu', 'Jammu', 'Jammu and Kashmir', 32.73, 74.86],
  ['kota', 'Kota', 'Rajasthan', 25.18, 75.84],
  ['jabalpur', 'Jabalpur', 'Madhya Pradesh', 23.18, 79.95],
  ['raipur', 'Raipur', 'Chhattisgarh', 21.25, 81.63],
  ['bilaspur-cg', 'Bilaspur', 'Chhattisgarh', 22.08, 82.15],
  // East and north-east
  ['patna', 'Patna', 'Bihar', 25.59, 85.14],
  ['gaya', 'Gaya', 'Bihar', 24.80, 85.00],
  ['ranchi', 'Ranchi', 'Jharkhand', 23.34, 85.31],
  ['jamshedpur', 'Jamshedpur', 'Jharkhand', 22.80, 86.20],
  ['dhanbad', 'Dhanbad', 'Jharkhand', 23.80, 86.43],
  ['cuttack', 'Cuttack', 'Odisha', 20.46, 85.88],
  ['berhampur', 'Berhampur', 'Odisha', 19.31, 84.79],
  ['siliguri', 'Siliguri', 'West Bengal', 26.73, 88.40],
  ['howrah', 'Howrah', 'West Bengal', 22.59, 88.31],
  ['dibrugarh', 'Dibrugarh', 'Assam', 27.47, 94.91],
  ['dimapur', 'Dimapur', 'Nagaland', 25.91, 93.73],
];

/** Guide destinations without a railway station of their own. */
export const NO_RAIL = new Set([
  'leh-ladakh', 'manali', 'kasol', 'spiti', 'auli', 'gulmarg', 'pahalgam', 'dalhousie', 'mussoorie', 'nainital',
  'kasauli', 'mount-abu', 'pachmarhi', 'kanha', 'bandhavgarh', 'mandu', 'mahabaleshwar', 'alibaug', 'coorg',
  'munnar', 'thekkady', 'wayanad', 'kumarakom', 'kovalam', 'kodaikanal', 'mahabalipuram', 'gangtok', 'pelling',
  'lachung', 'cherrapunji', 'tawang', 'ziro', 'kohima', 'majuli', 'sundarbans', 'srisailam', 'gandikota',
  'lepakshi', 'horsley-hills', 'amaravati', 'kondaveedu', 'suryalanka', 'kotappakonda', 'diu', 'imphal',
  'kaziranga', 'hampi',
]);

/** Guide destinations that can only be reached by air or sea. */
export const ISLANDS = new Set(['andaman', 'lakshadweep']);
