// Travel assistant. With GEMINI_API_KEY (or GROQ_API_KEY) set it is a free AI chatbot, grounded in our destination
// data; otherwise it uses AI_PROVIDER if one is set. Without one, it answers only from that data (never invents anything) and says so.
import { activeProvider } from './ai/index.js';
import { chatProviders } from './ai/chatProviders.js';
import { HELPLINES } from '../data/safety.js';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const inr = (n) => `₹${Number(n).toLocaleString('en-IN')}`;
const list = (items) => (items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);

// Other names people use for our destinations.
const ALIASES = {
  agra: ['taj mahal', 'taj'], jaipur: ['pink city'], udaipur: ['city of lakes'], varanasi: ['banaras', 'benares', 'kashi'],
  'leh-ladakh': ['leh', 'ladakh'], alleppey: ['alappuzha', 'backwaters'], mysuru: ['mysore'], mumbai: ['bombay'],
  puducherry: ['pondicherry', 'pondy'], andaman: ['andamans', 'havelock', 'port blair'], delhi: ['new delhi'],
  amritsar: ['golden temple'], munnar: ['kerala hills'],
  bengaluru: ['bangalore'], mahabalipuram: ['mamallapuram'], thiruvananthapuram: ['trivandrum'], kochi: ['cochin', 'fort kochi'],
  aurangabad: ['ajanta', 'ellora', 'sambhajinagar'], prayagraj: ['allahabad'], ooty: ['udhagamandalam', 'nilgiris'], kolkata: ['calcutta'],
  chennai: ['madras'], vadodara: ['baroda'], visakhapatnam: ['vizag'], dharamshala: ['mcleod ganj', 'mcleodganj'],
  'jim-corbett': ['corbett', 'ramnagar'], 'mathura-vrindavan': ['mathura', 'vrindavan'], kutch: ['bhuj', 'rann of kutch'],
  kevadia: ['statue of unity', 'ekta nagar'], cherrapunji: ['sohra', 'cherrapunjee'], rajgir: ['nalanda'], coorg: ['kodagu', 'madikeri'],
  chikmagalur: ['chikkamagaluru'], spiti: ['kaza'], 'bodh-gaya': ['bodhgaya'], kanyakumari: ['cape comorin'], kodaikanal: ['kodai'],
  ranthambore: ['sawai madhopur'], gir: ['sasan gir'], thekkady: ['periyar'], lakshadweep: ['agatti'], pune: ['poona'],
  vijayawada: ['bezawada'], amaravati: ['amaravathi', 'amaravati stupa'], srisailam: ['mallikarjuna'],
  gandikota: ['grand canyon of india', 'belum caves'], rajahmundry: ['rajamahendravaram', 'papikondalu'],
  kondaveedu: ['kondavid', 'kondaveedu fort'], suryalanka: ['bapatla beach'], kotappakonda: ['trikoteswara'],
};

const INTENTS = [
  ['bestTime', /\b(best time|when|which month|season|weather|monsoon|winter|summer|climate)\b/],
  ['food', /\b(food|eat|dish|dishes|cuisine|try|street food|veg|restaurant)\b/],
  ['cost', /\b(cost|budget|price|cheap|expensive|money|how much|spend|afford)\b/],
  ['duration', /\b(how many days|how long|days needed|enough days|itinerary length)\b/],
  ['attractions', /\b(see|visit|do|things|attraction|places|sightseeing|must|top)\b/],
  ['safety', /\b(safe|safety|emergency|police|hospital|scam|helpline)\b/],
];

const escapeRx = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const hasWord = (text, phrase) => new RegExp(`\\b${escapeRx(phrase)}\\b`, 'i').test(text);

export function findDestination(text, destinations) {
  return (
    destinations.find((d) => hasWord(text, d.name) || hasWord(text, d.slug.replace('-', ' '))) ||
    destinations.find((d) => (ALIASES[d.slug] || []).some((a) => hasWord(text, a))) ||
    null
  );
}

export function findMonth(text) {
  const t = text.toLowerCase();
  const i = MONTHS.findIndex((m) => t.includes(m.toLowerCase()) || new RegExp(`\\b${m.slice(0, 3).toLowerCase()}\\b`).test(t));
  return i >= 0 ? i + 1 : null;
}

const CATEGORY_WORDS = {
  beach: /\bbeach|sea|island|coast/, mountain: /\bmountain|hill|snow|himalaya|trek/, heritage: /\bheritage|history|fort|palace|monument/,
  spiritual: /\bspiritual|temple|pilgrim|religious|yoga/, nature: /\bnature|green|wildlife|backwater|tea/, adventure: /\badventure|rafting|bike|road trip/,
  food: /\bfood trip|foodie|culinary/, city: /\bcity|nightlife|shopping/,
};

/** Answers from the dataset only. Returns { reply, destination, suggestions }. */
export function answerFromData(message, destinations, previous) {
  const text = message.toLowerCase();
  const d = findDestination(message, destinations) || previous;
  const month = findMonth(message);
  const intents = INTENTS.filter(([, rx]) => rx.test(text)).map(([k]) => k);
  const category = Object.entries(CATEGORY_WORDS).find(([, rx]) => rx.test(text))?.[0];

  // Recommendation question with no specific place: filter by month and/or kind of trip.
  if (!findDestination(message, destinations) && (month || category) && /\b(where|suggest|recommend|which|go|place)\b/.test(text)) {
    let picks = destinations;
    if (month) picks = picks.filter((x) => x.bestMonths.includes(month));
    if (category) picks = picks.filter((x) => x.categories.includes(category));
    picks = picks.sort((a, b) => b.rating - a.rating).slice(0, 5);
    if (!picks.length) {
      return { reply: `None of the ${destinations.length} destinations I know well match that. Try a different month or kind of trip.`, destination: null, suggestions: [] };
    }
    const what = [category && `${category} trips`, month && `in ${MONTHS[month - 1]}`].filter(Boolean).join(' ');
    return {
      reply: `Good picks for ${what}:\n\n${picks.map((p) => `• **${p.name}** (${p.state}): ${p.tagline}. Best time: ${p.bestTimeText}`).join('\n')}`,
      destination: null,
      suggestions: picks.slice(0, 3).map((p) => `What should I see in ${p.name}?`),
    };
  }

  if (!d) {
    return {
      reply:
        `I can answer questions about the ${destinations.length} destinations in this guide: ${list(destinations.map((x) => x.name))}.\n\n` +
        'Ask me things like “best time to visit Hampi”, “what to eat in Amritsar”, “how much is 4 days in Goa”, or “where should I go in March for beaches”.',
      destination: null,
      suggestions: ['Where should I go in January?', 'Best time to visit Leh Ladakh', 'What to eat in Varanasi'],
    };
  }

  const parts = [];
  const wanted = intents.length ? intents : ['overview'];
  if (wanted.includes('overview')) {
    parts.push(`**${d.name}, ${d.state}.** ${d.description}`);
    parts.push(`Plan on about ${d.idealDays} days. Best time: ${d.bestTimeText}`);
  }
  if (wanted.includes('bestTime')) {
    const good = month ? d.bestMonths.includes(month) : null;
    parts.push(
      month
        ? `${MONTHS[month - 1]} is ${good ? 'a good time' : 'not the best time'} for ${d.name}. ${d.bestTimeText} The best months are ${list(d.bestMonths.map((m) => MONTHS[m - 1]))}.`
        : `Best time for ${d.name}: ${d.bestTimeText} (${list(d.bestMonths.map((m) => MONTHS[m - 1].slice(0, 3)))}).`
    );
  }
  if (wanted.includes('food')) parts.push(`Food to try in ${d.name}: ${list(d.foods)}.`);
  if (wanted.includes('cost')) {
    const c = d.costPerDay;
    parts.push(
      `Rough cost per person per day in ${d.name}, not counting getting there: about ${inr(c.budget)} on a budget, ${inr(c.standard)} mid-range, and ${inr(c.luxury)} for luxury. The Budget page breaks this down for your dates and group.`
    );
  }
  if (wanted.includes('duration')) parts.push(`Most people spend ${d.idealDays} days in ${d.name}.`);
  if (wanted.includes('attractions')) {
    parts.push(
      `Top things to do in ${d.name}:\n${d.attractions
        .slice(0, 6)
        .map((a) => `• ${a.name} (${a.area}, about ${a.hours} h${a.fee == null ? ', check the entry fee at the gate' : a.fee ? `, entry about ${inr(a.fee)}` : ', free'})`)
        .join('\n')}`
    );
  }
  if (wanted.includes('safety')) {
    const top = HELPLINES.slice(0, 4).map((h) => `${h.name} ${h.number}`);
    parts.push(`Emergency numbers anywhere in India: ${list(top)}. The tourist helpline is 1363. The Safety page lists hospitals and police near ${d.name}.`);
  }

  return {
    reply: parts.join('\n\n'),
    destination: d.slug,
    suggestions: [`What to eat in ${d.name}?`, `How much does ${d.name} cost?`, `Best time to visit ${d.name}`].filter(
      (s) => !wanted.some((w) => s.toLowerCase().includes({ food: 'eat', cost: 'cost', bestTime: 'best time' }[w] || '###'))
    ),
  };
}

const SYSTEM = `You are the travel assistant for an India trip-planning website. Answer questions about travelling in India:
destinations, best time to visit, local food, costs in INR, transport, culture and safety. Be concise and practical
(under 180 words unless asked for more). Use the destination facts provided when they are relevant, and say so when
you are unsure rather than guessing prices, timings or phone numbers. India's emergency number is 112.
Use plain text with short paragraphs or "•" bullet lines; you may use **bold** for names.`;

// Instructions for the AI chat. The guide facts are appended per request.
const CHAT_INSTRUCTIONS = `You are ANVORA's travel assistant, a friendly chatbot on an India trip-planning website.
Help travellers with anything about travelling in India: where to go, best time to visit, itineraries, local food,
costs in INR, transport between places, permits, culture, etiquette, festivals, packing and safety.

Rules:
- Be accurate. When the website's guide facts below cover the question, use them and prefer them over your own memory.
- Never invent prices, timings, phone numbers, addresses or opening hours. If you are not sure, say so and suggest
  checking the official source (for example the ASI or state tourism site, or IRCTC for trains).
- India's national emergency number is 112 and the tourist helpline is 1363.
- Keep answers short and practical: under 180 words unless the traveller asks for more detail or a full itinerary.
- Format as plain text with short paragraphs and "•" bullet lines. You may use **bold** for place names.
  Do not use markdown headings, tables, links or numbered lists.
- If asked about something unrelated to travel in India, say briefly that you only help with travel in India.
- Reply in the language the traveller writes in.`;

/** Every destination the guide covers, as a compact index. */
function guideIndex(destinations) {
  return destinations.map((d) => `${d.name} (${d.state})`).join('; ');
}

/** Up to `max` destinations named in a message, in the order the guide lists them. */
export function findDestinations(text, destinations, max = 3) {
  return destinations
    .filter(
      (d) =>
        hasWord(text, d.name) ||
        hasWord(text, d.slug.replace('-', ' ')) ||
        (ALIASES[d.slug] || []).some((a) => hasWord(text, a))
    )
    .slice(0, max);
}

function factsFor(d) {
  return `Facts about ${d.name} (${d.state}) from our guide: ${d.description} Best time: ${d.bestTimeText} Ideal stay: ${d.idealDays} days.
Cost per person per day (INR, excluding travel there): budget ${d.costPerDay.budget}, standard ${d.costPerDay.standard}, luxury ${d.costPerDay.luxury}.
Attractions: ${d.attractions.map((a) => `${a.name} (${a.area}, ${a.fee == null ? 'fee not confirmed' : `fee ₹${a.fee}`})`).join('; ')}. Foods: ${d.foods.join(', ')}.`;
}

/** Instructions for the AI chat: the rules plus what our guide knows that is relevant to this turn. */
export function buildChatInstructions(destinations, focus) {
  const facts = focus.length ? `\n\nGuide facts for the places in this conversation:\n${focus.map(factsFor).join('\n\n')}` : '';
  return `${CHAT_INSTRUCTIONS}\n\nThe website's guide covers these ${destinations.length} destinations: ${guideIndex(destinations)}.
For places outside this list you can still help from general knowledge, with the same care about facts.${facts}`;
}

/** Which AI answers the chat, for the page to describe itself. */
export function assistantStatus() {
  const [free] = chatProviders();
  if (free) return { mode: 'live', provider: free.name, label: free.label };
  const p = activeProvider();
  if (p) return { mode: 'live', provider: p.name, label: p.name === 'anthropic' ? 'Claude' : 'Gemini' };
  return { mode: 'guide', provider: 'guide', label: 'the destination guide' };
}

/** Main entry: messages is [{ role: 'user'|'assistant', content }], newest last. */
export async function reply(messages, destinations) {
  const last = messages.at(-1).content;
  const previous =
    [...messages].reverse().map((m) => findDestination(m.content, destinations)).find(Boolean) || null;

  // 1. Free AI chat (Gemini, then Groq), for whichever keys are set on the server.
  const free = chatProviders();
  if (free.length) {
    const named = findDestinations(last, destinations);
    const focus = named.length ? named : previous ? [previous] : [];
    const instructions = buildChatInstructions(destinations, focus);
    for (const p of free) {
      try {
        const text = await p.chat({ instructions, messages: messages.slice(-12) });
        return { reply: text, source: 'ai', provider: p.name, providerLabel: p.label, destination: focus[0]?.slug || null, suggestions: [] };
      } catch (err) {
        console.warn(`[assistant] ${p.label} failed:`, err.message);
      }
    }
    return {
      ...answerFromData(last, destinations, previous),
      source: 'guide',
      provider: 'guide',
      notice: 'The AI chat is busy or unavailable just now, so this answer comes from the destination guide. Please try again in a moment.',
    };
  }

  // 2. Otherwise the site-wide AI provider (AI_PROVIDER), if one is set.
  const provider = activeProvider();
  if (provider) {
    const d = findDestination(last, destinations) || previous;
    const transcript = messages
      .slice(-10)
      .map((m) => `${m.role === 'user' ? 'Traveller' : 'Assistant'}: ${m.content}`)
      .join('\n\n');
    try {
      const text = await provider.complete({
        system: SYSTEM,
        prompt: `${d ? `${factsFor(d)}\n\n` : ''}Conversation so far:\n${transcript}\n\nReply as the Assistant to the traveller's last message.`,
        maxTokens: 1500,
      });
      return { reply: text.trim(), source: 'ai', provider: provider.name, destination: d?.slug || null, suggestions: [] };
    } catch (err) {
      console.warn(`[assistant] ${provider.name} failed, answering from guide data:`, err.message);
    }
  }

  // 3. No AI configured: answer from the guide data only.
  return { ...answerFromData(last, destinations, previous), source: 'guide', provider: 'guide' };
}
