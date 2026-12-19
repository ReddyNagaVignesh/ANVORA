import { Link } from 'react-router-dom';
import { PageHeader } from '../components/ui.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

const UPDATED = '17 December 2026';

const SECTIONS = [
  {
    title: 'What we collect',
    points: [
      'Your account: your name and email address. If you sign up with a password, we keep only a scrambled (hashed) copy of it, never the password itself.',
      'If you continue with Google: your name, email address, profile picture and Google account ID, which Google shares with us when you agree on its sign-in screen. We use these only to create your account and sign you in.',
      'Your profile details, if you add them: home city, phone number, interests and travel style. Only you can see them.',
      'Trips you save: the destination, dates, number of travellers, budget, interests and the day-by-day plan.',
      'Messages you send from the Contact page: your name, email address, topic and message.',
    ],
  },
  {
    title: 'What we don’t do',
    points: [
      'We don’t sell or rent your information, and we don’t show ads.',
      'We don’t use tracking or analytics cookies.',
      'We don’t use your Google account data for anything except signing you in.',
    ],
  },
  {
    title: 'The AI planner, assistant and translator',
    points: [
      'When you plan a trip, chat with the assistant or use the language translator, we send your trip details, your chat messages or the text to translate to an AI service to write the answer. Today that is Google’s Gemini, and Groq if it is switched on. We don’t send your name or email address with them.',
      'On the language page, when you use the microphone, your short recording is sent to Google’s Gemini to write down what you said; we don’t keep it. When your device has no voice for a language, Gemini also makes the read-aloud sound for the text you play.',
      'Assistant chats aren’t saved on our servers. Your browser keeps them until you close the tab.',
    ],
  },
  {
    title: 'Services that help run the site',
    points: [
      'Vercel hosts the website and its server, and Supabase hosts our database. Like any web host, they see technical details such as your IP address when your browser connects.',
      'Your browser also loads map tiles from OpenStreetMap, fonts from Google Fonts and photos from Unsplash, so those services see your IP address too.',
      'Weather and places come from Open-Meteo and OpenStreetMap. Our server asks them about destinations, not about you.',
    ],
  },
  {
    title: 'What your browser stores',
    points: [
      'A sign-in token, so you stay signed in, and your light or dark theme choice. Signing out removes the token.',
      'Your assistant chat and a trip you haven’t saved yet, only until you close the tab.',
      'If you turn on notifications: your reminder choices and which trip reminders were already shown. Reminders are made in your browser from your saved trips; our server doesn’t send them.',
    ],
  },
  {
    title: 'Keeping and deleting your data',
    points: [
      'We keep your account and saved trips until you ask us to delete them. You can delete any trip yourself from My trips.',
      'To see, correct or delete your account and everything linked to it, send us a message from the Contact page.',
      'If you signed in with Google, you can also remove ANVORA’s access from your Google account settings at any time.',
    ],
  },
];

export default function PrivacyPage() {
  useDocumentTitle('Privacy policy');
  return (
    <>
      <PageHeader
        eyebrow="Privacy"
        title="Privacy policy"
        subtitle="What ANVORA collects, why, and who else sees it, in plain words."
      />
      <div className="container-page max-w-3xl space-y-10 py-12 text-ink-700 dark:text-ink-200">
        <p className="text-sm text-ink-500">Last updated {UPDATED}</p>
        {SECTIONS.map((s) => (
          <section key={s.title}>
            <h2 className="border-b border-ink-900 pb-1 text-2xl text-ink-900 dark:border-ink-300 dark:text-white">{s.title}</h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed">
              {s.points.map((p) => <li key={p}>{p}</li>)}
            </ul>
          </section>
        ))}
        <section>
          <h2 className="border-b border-ink-900 pb-1 text-2xl text-ink-900 dark:border-ink-300 dark:text-white">Changes and questions</h2>
          <p className="mt-4 leading-relaxed">
            If this policy changes, we’ll update this page and the date above. Questions? Reach us from the{' '}
            <Link to="/contact" className="link-draw text-marigold-600 dark:text-marigold-300">Contact page</Link>.
          </p>
        </section>
      </div>
    </>
  );
}
