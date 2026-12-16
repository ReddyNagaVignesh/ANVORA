import {
  Sunrise, Sun, Moon, MapPin, Clock, IndianRupee, Navigation, Lightbulb, Backpack, CalendarCheck,
  Users, Wallet, Star,
} from 'lucide-react';
import SmartImage from '../SmartImage.jsx';
import { Alert, SourceBadge } from '../ui.jsx';
import { formatINR } from '../../config/modules.js';

const SLOTS = [
  { key: 'morning', label: 'Morning', icon: Sunrise, tone: 'text-marigold-500' },
  { key: 'afternoon', label: 'Afternoon', icon: Sun, tone: 'text-marigold-600' },
  { key: 'evening', label: 'Evening', icon: Moon, tone: 'text-lagoon-500' },
];

const BUDGET_ROWS = [
  ['transport', 'Transport', 'bg-lagoon-600'],
  ['accommodation', 'Accommodation', 'bg-lagoon-400'],
  ['food', 'Food', 'bg-marigold-400'],
  ['sightseeing', 'Sightseeing', 'bg-marigold-600'],
  ['shopping', 'Shopping', 'bg-ink-400'],
  ['miscellaneous', 'Miscellaneous', 'bg-ink-300'],
];

const STATUS = {
  within: ['success', 'Fits your budget'],
  tight: ['warning', 'Just about fits your budget'],
  over: ['error', 'Over your budget'],
};

const fmtDate = (d) =>
  new Date(d).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });

export default function TripPlanView({ trip, actions }) {
  const { plan } = trip;
  const days = plan.days.length;

  return (
    <article className="space-y-6">
      {/* Header */}
      <header className="card overflow-hidden">
        <SmartImage src={trip.destinationImage || trip.destination?.image} alt={trip.destinationName} className="h-48 w-full sm:h-60" />
        <div className="border-b border-sand-300 px-5 pt-5 pb-4 sm:px-6 dark:border-ink-700">
          <SourceBadge source={trip.source} provider={trip.provider} />
          <div className="mt-2">
            <h2 className="text-3xl text-ink-900 sm:text-4xl dark:text-white">{trip.title}</h2>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-500 dark:text-ink-300">
              <span className="flex items-center gap-1.5"><CalendarCheck className="size-4" /> {fmtDate(trip.startDate)} – {fmtDate(trip.endDate)}</span>
              <span className="flex items-center gap-1.5"><Users className="size-4" /> {trip.travellers} traveller{trip.travellers > 1 ? 's' : ''}</span>
              <span className="flex items-center gap-1.5 capitalize"><Wallet className="size-4" /> {trip.travelStyle} style</span>
            </div>
          </div>
        </div>
        <div className="space-y-4 p-5 sm:p-6">
          {trip.notice && <Alert type="warning">{trip.notice}</Alert>}
          <p className="leading-relaxed text-ink-600 dark:text-ink-200">{plan.summary}</p>
          {plan.highlights?.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {plan.highlights.map((h) => (
                <li key={h} className="flex items-center gap-1.5 rounded-full bg-sand-100 px-3 py-1 text-xs font-semibold text-ink-700 dark:bg-ink-800 dark:text-ink-200">
                  <Star className="size-3 fill-marigold-400 text-marigold-400" aria-hidden="true" /> {h}
                </li>
              ))}
            </ul>
          )}
          {plan.bestTimeNote && <p className="text-sm text-ink-500 dark:text-ink-300">{plan.bestTimeNote}</p>}
          {actions && <div className="no-print flex flex-wrap gap-2 pt-1">{actions}</div>}
        </div>
      </header>

      <BudgetBreakdown trip={trip} days={days} />

      {/* Day by day */}
      <section aria-labelledby="itinerary-heading">
        <h3 id="itinerary-heading" className="mb-4 text-2xl font-semibold text-ink-900 dark:text-white">Day-by-day itinerary</h3>
        <ol className="space-y-5">
          {plan.days.map((day) => (
            <li key={day.day} className="card overflow-hidden" style={{ breakInside: 'avoid' }}>
              <div className="flex items-center gap-4 border-b border-sand-200 bg-sand-50 px-5 py-4 dark:border-ink-700 dark:bg-ink-800/50">
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-lagoon-700 text-white dark:bg-lagoon-500 dark:text-ink-950">
                  <span className="text-center leading-none">
                    <span className="block text-[10px] font-bold tracking-wider uppercase opacity-80">Day</span>
                    <span className="text-lg font-bold">{day.day}</span>
                  </span>
                </span>
                <div>
                  <p className="text-xs font-semibold text-ink-400">{day.date && fmtDate(day.date)}</p>
                  <h4 className="font-sans text-base font-bold text-ink-900 dark:text-white">{day.theme}</h4>
                </div>
              </div>
              <div className="divide-y divide-sand-200 dark:divide-ink-700">
                {SLOTS.map(({ key, label, icon: Icon, tone }) =>
                  day[key]?.length ? (
                    <div key={key} className="grid gap-3 px-5 py-4 sm:grid-cols-[7rem_1fr]">
                      <p className={`flex items-center gap-2 text-sm font-bold ${tone}`}>
                        <Icon className="size-4" aria-hidden="true" /> {label}
                      </p>
                      <ul className="space-y-4">
                        {day[key].map((a, i) => (
                          <Activity key={`${a.title}-${i}`} activity={a} />
                        ))}
                      </ul>
                    </div>
                  ) : null
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <ListCard icon={Lightbulb} title="Travel tips" items={plan.tips} />
        <ListCard icon={Backpack} title="Packing list" items={plan.packingList} checklist />
      </div>
    </article>
  );
}

function Activity({ activity: a }) {
  return (
    <li>
      <div className="flex flex-wrap items-baseline gap-x-2">
        {a.time && <span className="text-sm font-bold text-ink-400 tabular-nums">{a.time}</span>}
        <span className="font-semibold text-ink-900 dark:text-white">{a.title}</span>
      </div>
      {a.description && <p className="mt-1 text-sm text-ink-500 dark:text-ink-300">{a.description}</p>}
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-400">
        {a.location && <span className="flex items-center gap-1"><MapPin className="size-3.5" /> {a.location}</span>}
        {a.durationHours > 0 && <span className="flex items-center gap-1"><Clock className="size-3.5" /> {a.durationHours} hr{a.durationHours !== 1 ? 's' : ''}</span>}
        <span className="flex items-center gap-1">
          <IndianRupee className="size-3.5" /> {a.estimatedCost > 0 ? `${formatINR(a.estimatedCost)} / person` : a.feeUnconfirmed ? 'Check fee at the gate' : 'Free entry'}
        </span>
      </div>
      {a.travelTip && (
        <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-lagoon-50 px-2.5 py-1.5 text-xs text-lagoon-800 dark:bg-lagoon-500/10 dark:text-lagoon-200">
          <Navigation className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" /> {a.travelTip}
        </p>
      )}
    </li>
  );
}

function BudgetBreakdown({ trip, days }) {
  const b = trip.plan.budgetBreakdown;
  if (!b?.total) return null;
  const [statusType, statusText] = STATUS[trip.plan.budgetStatus] || ['info', 'Estimate'];
  const diff = trip.budget - b.total;

  return (
    <section className="card p-5 sm:p-6" aria-labelledby="budget-heading">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 id="budget-heading" className="text-2xl font-semibold text-ink-900 dark:text-white">Estimated budget</h3>
          <p className="text-sm text-ink-400">For {trip.travellers} traveller{trip.travellers > 1 ? 's' : ''} over {days} day{days > 1 ? 's' : ''}</p>
        </div>
        <div className="text-right">
          <p className="text-3xl font-bold text-ink-900 dark:text-white">{formatINR(b.total)}</p>
          <p className="text-xs text-ink-400">
            ≈ {formatINR(b.total / trip.travellers)} per person · your budget {formatINR(trip.budget)}
          </p>
        </div>
      </div>

      <div className="mt-5 flex h-3 overflow-hidden rounded-full bg-sand-100 dark:bg-ink-800" role="img" aria-label="Budget split by category">
        {BUDGET_ROWS.map(([key, , color]) => (
          <span key={key} className={color} style={{ width: `${(b[key] / b.total) * 100}%` }} />
        ))}
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {BUDGET_ROWS.map(([key, label, color]) => (
          <div key={key} className="rounded-xl bg-sand-50 p-3 dark:bg-ink-800/60">
            <dt className="flex items-center gap-2 text-xs font-semibold text-ink-500 dark:text-ink-300">
              <span className={`size-2.5 rounded-full ${color}`} /> {label}
            </dt>
            <dd className="mt-1 font-bold text-ink-900 dark:text-white">{formatINR(b[key])}</dd>
          </div>
        ))}
      </dl>

      <Alert type={statusType} className="mt-5">
        <strong>{statusText}.</strong>{' '}
        {diff >= 0
          ? `About ${formatINR(diff)} of your budget is left as a buffer.`
          : `You may need about ${formatINR(-diff)} more. Try the budget style, fewer days or a cheaper destination.`}{' '}
        <span className="opacity-75">All figures are estimates, not live prices.</span>
      </Alert>
    </section>
  );
}

function ListCard({ icon: Icon, title, items, checklist }) {
  if (!items?.length) return null;
  return (
    <section className="card p-5 sm:p-6">
      <h3 className="flex items-center gap-2 font-sans text-lg font-bold text-ink-900 dark:text-white">
        <Icon className="size-5 text-marigold-500" aria-hidden="true" /> {title}
      </h3>
      <ul className="mt-4 space-y-2.5">
        {items.map((item) => (
          <li key={item} className="flex gap-2.5 text-sm text-ink-600 dark:text-ink-200">
            {checklist ? (
              <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-lagoon-600" aria-label={item} />
            ) : (
              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-lagoon-500" />
            )}
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}
