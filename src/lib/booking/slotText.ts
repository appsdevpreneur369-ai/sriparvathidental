// "Today, 5:40 PM" / "Tomorrow, 10:00 AM" / "Mon 7 Dec, 9:30 AM" in the clinic's time zone. Pure.
import { addDays, todayInZone } from './dates';

export function nextSlotText(date: string, time: string, timeZone: string, now = new Date()): string {
  const [h, m] = time.split(':').map(Number);
  const clock = `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
  const today = todayInZone(timeZone, now);
  if (date === today) return `Today, ${clock}`;
  if (date === addDays(today, 1)) return `Tomorrow, ${clock}`;
  const day = new Date(`${date}T00:00:00Z`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
  return `${day}, ${clock}`;
}
