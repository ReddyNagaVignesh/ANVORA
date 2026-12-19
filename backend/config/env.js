import 'dotenv/config';

const isProd = process.env.NODE_ENV === 'production';

if (isProd && process.env.JWT_SECRET && process.env.JWT_SECRET.startsWith('change-me')) {
  throw new Error('JWT_SECRET must be a strong value in production, or left unset so one is generated.');
}

// Postgres schema that holds the app's tables. A dedicated schema keeps this app isolated from any
// other tables in the same database (e.g. in "public"). Tests use their own schema too.
const dbSchema = process.env.DB_SCHEMA || 'atp';
if (!/^[a-z_][a-z0-9_]{0,62}$/.test(dbSchema)) {
  throw new Error('DB_SCHEMA may only contain lowercase letters, digits and underscores.');
}

/** Reads a number from the environment, falling back when it is missing or out of range. */
const num = (name, fallback, min, max) => {
  const v = Number(process.env[name]);
  return process.env[name] && Number.isFinite(v) && v >= min && v <= max ? v : fallback;
};

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  // POSTGRES_URL is what the Supabase integration on Vercel sets (the pooled connection string).
  databaseUrl: process.env.DATABASE_URL || process.env.POSTGRES_URL || '',
  databaseSslCa: process.env.DATABASE_SSL_CA || '',
  // Serverless hosts run many small instances, so keep each one's pool small there (for example 2).
  dbPoolMax: Number.parseInt(process.env.DB_POOL_MAX || '10', 10),
  dbSchema,
  // In production with no JWT_SECRET, connectDB() loads (or creates) a random secret kept in the database.
  jwtSecret: process.env.JWT_SECRET || (isProd ? '' : 'dev-only-insecure-secret'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  ai: {
    provider: (process.env.AI_PROVIDER || 'demo').toLowerCase(),
    anthropicKey: process.env.ANTHROPIC_API_KEY || '',
    anthropicModel: process.env.ANTHROPIC_MODEL || 'claude-opus-5-5',
    geminiKey: (process.env.GEMINI_API_KEY || '').trim(),
    geminiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
    // The travel assistant chat uses free AI services when their keys are set, whatever AI_PROVIDER is.
    // GEMINI_API_KEY alone does not switch the trip planner to Gemini; that still needs AI_PROVIDER=gemini.
    geminiChatModel: process.env.GEMINI_CHAT_MODEL || 'gemini-3.1-flash-lite',
    // Read-aloud for the language assistant when the visitor's browser has no voice for a language (free tier).
    geminiTtsModel: process.env.GEMINI_TTS_MODEL || 'gemini-3.8-flash-lite-tts',
    geminiBaseUrl: (process.env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta').replace(/\/+$/, ''),
    groqKey: (process.env.GROQ_API_KEY || '').trim(),
    groqModel: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
    groqBaseUrl: (process.env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1').replace(/\/+$/, ''),
  },
  // Sign in with Google / Apple. Each turns on once its id is set; the browser only ever sees these public ids.
  social: {
    // Google Cloud Console > APIs & Services > Credentials > OAuth client ID (Web application). No secret needed.
    googleClientId: (process.env.GOOGLE_CLIENT_ID || '').trim(),
    // Apple Developer > Identifiers > Services IDs (for example com.anvora.web). No private key needed.
    appleServicesId: (process.env.APPLE_SERVICES_ID || '').trim(),
    // Must match a Return URL registered on that Services ID. Defaults to <first CLIENT_URL>/login.
    appleRedirectUri: (process.env.APPLE_REDIRECT_URI || '').trim(),
  },
  map: {
    // OpenStreetMap tiles are free; their usage policy requires the attribution below.
    tileUrl: process.env.MAP_TILE_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution:
      process.env.MAP_ATTRIBUTION ||
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: num('MAP_MAX_ZOOM', 19, 1, 22),
    // Saved "home" point on the map. Default: openstreetmap.org/#map=17/16.699798/81.056464
    home: {
      label: process.env.MAP_HOME_LABEL || 'Eluru, Andhra Pradesh',
      lat: num('MAP_HOME_LAT', 16.699798, -90, 90),
      lng: num('MAP_HOME_LNG', 81.056464, -180, 180),
      zoom: num('MAP_HOME_ZOOM', 17, 1, 22),
    },
  },
};
