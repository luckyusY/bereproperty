// The logo dresses up by itself every year, on Kigali's calendar: 1 to 26 December, then 27 December to 7 January.
export function season(now = Date.now()) {
  const kigali = new Date(now + 2 * 3600 * 1000);
  const day = (kigali.getUTCMonth() + 1) * 100 + kigali.getUTCDate();
  if (day >= 1201 && day <= 1226) return 'christmas';
  return day >= 1227 || day <= 107 ? 'newyear' : null;
}
