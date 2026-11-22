export const businessTimeZone = 'Asia/Kolkata';
export function businessGreeting(now = new Date()) {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: businessTimeZone, hour: '2-digit', hourCycle: 'h23' }).format(now));
  return hour >= 5 && hour < 12 ? 'Good morning' : hour >= 12 && hour < 17 ? 'Good afternoon' : 'Good evening';
}
export function businessDate(now = new Date()) {
  return new Intl.DateTimeFormat('en-IN', { timeZone: businessTimeZone, weekday: 'long', month: 'long', day: 'numeric' }).format(now);
}
