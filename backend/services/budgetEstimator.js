// Deterministic trip cost estimator. Shared by the trip generator (Module 1)
// and the budget planner (Module 2). All amounts are INR estimates.

const STYLE_RATES = {
  //            return transport / person, room / night, food / person / day, local transport / group / day
  budget: { transport: 3000, room: 1200, food: 500, local: 400 },
  standard: { transport: 7000, room: 3500, food: 1200, local: 1000 },
  luxury: { transport: 16000, room: 10000, food: 3000, local: 2500 },
};

const BASELINE_STANDARD_COST = 4500; // the "average" destination's standard costPerDay

export const round = (n) => Math.round(n / 50) * 50;

export function tripLength(startDate, endDate) {
  const ms = new Date(endDate) - new Date(startDate);
  const days = Math.floor(ms / 86_400_000) + 1;
  return { days, nights: Math.max(days - 1, 1) };
}

/**
 * @param {object} p
 * @param {object} [p.destination]   Destination document (optional, used for its cost level)
 * @param {number} p.days
 * @param {number} p.travellers
 * @param {'budget'|'standard'|'luxury'} p.travelStyle
 * @param {number} [p.sightseeingPerPerson]  sum of entry fees / activity costs per person
 * @param {number} [p.budget]  the user's budget, for status comparison
 */
export function estimateTripCost({ destination, days, travellers, travelStyle = 'standard', sightseeingPerPerson, budget }) {
  const rates = STYLE_RATES[travelStyle] || STYLE_RATES.standard;
  const level = destination?.costPerDay?.standard ? destination.costPerDay.standard / BASELINE_STANDARD_COST : 1;
  const nights = Math.max(days - 1, 1);
  const rooms = Math.ceil(travellers / 2);

  const transport = round(rates.transport * travellers + rates.local * days * Math.ceil(travellers / 4) * level);
  const accommodation = round(rates.room * rooms * nights * level);
  const food = round(rates.food * travellers * days * level);
  const sightseeing = round((sightseeingPerPerson ?? 400 * days) * travellers);
  const subtotal = transport + accommodation + food + sightseeing;
  const shopping = round(subtotal * 0.08);
  const miscellaneous = round(subtotal * 0.05);
  const total = transport + accommodation + food + sightseeing + shopping + miscellaneous;

  let budgetStatus = 'unknown';
  if (budget) {
    if (total <= budget * 0.9) budgetStatus = 'within';
    else if (total <= budget * 1.05) budgetStatus = 'tight';
    else budgetStatus = 'over';
  }

  return {
    breakdown: { transport, accommodation, food, sightseeing, shopping, miscellaneous, total },
    perPerson: round(total / travellers),
    perDay: round(total / days),
    budgetStatus,
    assumptions: [
      `${travelStyle} travel style, ${travellers} traveller(s), ${days} day(s) / ${nights} night(s)`,
      `${rooms} room(s) at about ₹${round(rates.room * level)} per night`,
      `Return transport to the destination at about ₹${rates.transport} per person`,
      'Shopping estimated at 8% and miscellaneous at 5% of core costs',
    ],
  };
}

/** Our estimated nightly room cost (one room, two people) for each style at a destination. */
export function nightlyRoomEstimates(destination) {
  const level = destination?.costPerDay?.standard ? destination.costPerDay.standard / BASELINE_STANDARD_COST : 1;
  return Object.fromEntries(Object.entries(STYLE_RATES).map(([style, r]) => [style, round(r.room * level)]));
}

/** Fee used for a sight whose entry fee is not confirmed yet (a rough allowance, not a price). */
export const UNCONFIRMED_FEE_ALLOWANCE = 200;

/** Average entry fee per attraction at a destination (for sightseeing estimates). */
export function averageEntryFee(destination) {
  const fees = (destination?.attractions || []).map((a) => (a.fee == null ? UNCONFIRMED_FEE_ALLOWANCE : Number(a.fee) || 0));
  return fees.length ? fees.reduce((s, f) => s + f, 0) / fees.length : 200;
}

/** Suggests the most comfortable style that fits a budget. */
export function suggestStyle(args) {
  for (const style of ['luxury', 'standard', 'budget']) {
    const est = estimateTripCost({ ...args, travelStyle: style });
    if (est.breakdown.total <= args.budget) return style;
  }
  return 'budget';
}
