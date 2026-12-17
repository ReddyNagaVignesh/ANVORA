// Nationwide emergency and help numbers in India (Government of India / state services).
// 112 is the single emergency number that reaches police, fire and ambulance in every state and UT.

export const HELPLINES = [
  { number: '112', name: 'All emergencies', detail: 'Police, fire and ambulance through one number, in every state and union territory.', group: 'emergency' },
  { number: '100', name: 'Police', detail: 'Still works everywhere; in many states it now connects to the 112 control room.', group: 'emergency' },
  { number: '101', name: 'Fire', detail: 'Fire and rescue services.', group: 'emergency' },
  { number: '108', name: 'Ambulance', detail: 'Free emergency ambulance in most states.', group: 'emergency' },
  { number: '102', name: 'Ambulance (mother and child)', detail: 'Government ambulance mainly for pregnant women and infants.', group: 'emergency' },
  { number: '1363', name: 'Tourist helpline', detail: 'Ministry of Tourism, 24×7 and multilingual. Also 1800-11-1363 (toll free).', group: 'travel' },
  { number: '139', name: 'Rail Madad', detail: 'Indian Railways help on a train or at a station: security, medical help and complaints.', group: 'travel' },
  { number: '1033', name: 'National highway emergency', detail: 'Accidents and breakdowns on national highways (NHAI).', group: 'travel' },
  { number: '1091', name: 'Women helpline (police)', detail: 'For women in distress or facing harassment.', group: 'people' },
  { number: '181', name: 'Women helpline', detail: 'Ministry of Women and Child Development, 24×7 support and referral.', group: 'people' },
  { number: '1098', name: 'Child Helpline', detail: 'Run by the Ministry of Women and Child Development, for children in need of care or protection.', group: 'people' },
  { number: '14567', name: 'Elderline', detail: 'Help and information for senior citizens.', group: 'people' },
  { number: '1930', name: 'Cyber crime', detail: 'Report online or UPI fraud immediately; also cybercrime.gov.in.', group: 'other' },
  { number: '1070', name: 'State disaster control room', detail: 'State emergency operations centre for floods, landslides and earthquakes; dial 1077 for the district control room, or 112.', group: 'other' },
];

export const GENERAL_TIPS = [
  'Save 112 and your hotel’s number in your phone before you arrive, and share your plans with someone at home.',
  'Use prepaid taxi counters at airports and stations, or app cabs, and check the plate matches before you get in.',
  'Keep a photo of your ID and a copy offline. Hotels in India are required to see ID at check-in.',
  'Drink sealed bottled or filtered water. Hotels and many cafés will refill bottles if you ask.',
  'For UPI or card payments, check the merchant name before paying and never share an OTP with anyone.',
  'Dress modestly at temples, mosques and gurudwaras; carry a scarf and be ready to remove your shoes.',
  'Ask before photographing people, especially at religious sites and ceremonies.',
  'Fake “official” guides and touts gather at big monuments. Buy tickets only at the counter or the official website.',
];

/** Place-specific cautions, where there is a real, well-known risk. */
export const DESTINATION_SAFETY = {
  'leh-ladakh': 'Leh is at about 3,500 m. Rest completely for the first 24–48 hours to acclimatise, drink water, avoid alcohol, and come down if headache, breathlessness or vomiting get worse.',
  manali: 'High passes such as Rohtang can close without notice in snow. Check the road status in the morning, and carry warm layers even in summer.',
  rishikesh: 'The Ganga is fast and cold even where it looks calm. Swim only at marked ghats, and raft only with licensed operators who give life jackets and helmets.',
  goa: 'The sea is rough from June to September and swimming is banned at many beaches then. Swim between lifeguard flags at other times.',
  munnar: 'Heavy monsoon rain (June to September, with more rain in October and November) can cause landslides on hill roads. Avoid driving after dark in that season.',
  darjeeling: 'Monsoon landslides can block the roads from Siliguri. Leave a buffer day before onward flights or trains.',
  andaman: 'Saltwater crocodiles live in some creeks and mangroves. Obey warning signs and swim only at designated beaches.',
  varanasi: 'Ghat steps get slippery, especially near the river. Boats should carry life jackets; ask for them.',
  mumbai: 'Local trains are extremely crowded at rush hour (roughly 8–11 am and 5–9 pm). Keep phones and wallets in front pockets.',
  delhi: 'Air quality is often very poor from late October to January. Check the AQI and carry an N95 mask if you are sensitive.',
  spiti: 'Kaza is at about 3,800 m and Kunzum Pass at about 4,550 m. Acclimatise slowly, carry cash (ATMs are few) and check road status; routes close in heavy snow.',
  tawang: 'Indian visitors need an Inner Line Permit for Arunachal Pradesh (foreign visitors need a Protected Area Permit). Sela Pass is above 4,000 m and can close in snow.',
  ziro: 'Indian visitors need an Inner Line Permit for Arunachal Pradesh (foreign visitors need a Protected Area Permit).',
  kohima: 'Indian visitors need an Inner Line Permit for Nagaland. Book stays well ahead for the Hornbill Festival in December.',
  imphal: 'Indian visitors need an Inner Line Permit for Manipur. Check current government travel advisories before you go.',
  lachung: 'North Sikkim needs a protected-area permit arranged through a registered tour operator. Landslides and snow can close roads, so keep a buffer day.',
  lakshadweep: 'Every visitor needs an entry permit from the Lakshadweep administration, arranged before travel.',
  sundarbans: 'Enter the tiger reserve only with a permit and a licensed boat and guide, and never step off the boat in the forest.',
  srinagar: 'Check current travel advisories for Jammu and Kashmir before you go. Prepaid SIM cards from other states may not work there.',
  gandikota: 'The gorge edges have no fences. Keep well back from the drop, above all at sunrise and after dark.',
  cherrapunji: 'Paths and steps to root bridges and falls are steep and slippery in rain. Wear shoes with grip and start treks early.',
};
