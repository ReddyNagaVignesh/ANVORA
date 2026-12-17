// Who each destination suits, for the "Children / Adults / Both" filter on the Explore page.
// Every destination suits both unless it is listed here. The reasons are kept next to each entry.
//
// children: a family favourite with well-known sights made for children.
// adults:   better without young children, because of high altitude (above about 3,000 m,
//           where altitude sickness is a real risk for small children) or a trekking and
//           backpacker focus.

export const AUDIENCES = ['children', 'adults', 'both'];

const AUDIENCE = {
  // children
  'darjeeling': 'children', // Darjeeling Himalayan Railway toy train, Padmaja Naidu Himalayan Zoological Park
  'shimla': 'children', // Kalka–Shimla toy train, the Ridge and Mall Road
  'nainital': 'children', // boating on Naini Lake, the cable car and the High Altitude Zoo
  'ooty': 'children', // Nilgiri Mountain Railway toy train, boating on Ooty Lake, Botanical Garden
  'mysuru': 'children', // Mysuru Zoo, Brindavan Gardens musical fountain, the lit-up palace
  'hyderabad': 'children', // Ramoji Film City, Nehru Zoological Park
  'kevadia': 'children', // Children Nutrition Park and Jungle Safari at the Statue of Unity

  // adults
  'leh-ladakh': 'adults', // Leh is about 3,500 m high
  'spiti': 'adults', // Kaza is about 3,800 m high
  'tawang': 'adults', // about 3,000 m high, over the 4,170 m Sela Pass
  'lachung': 'adults', // trips go up to Yumthang (about 3,600 m) and Zero Point
  'kasol': 'adults', // a trekking and backpacker base for the Parvati valley
};

export const audienceFor = (slug) => AUDIENCE[slug] || 'both';
