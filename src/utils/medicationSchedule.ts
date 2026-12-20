import { MedicationItem } from '../types/health';

export type DayPeriod = 'Morning' | 'Afternoon' | 'Evening';

export type DoseStatus = 'taken' | 'due_now' | 'upcoming' | 'missed';

export interface ScheduledDoseEntry {
  id: string;
  medication: MedicationItem;
  period: DayPeriod;
  slotKey: string;
  scheduledMinutes: number | null;
  scheduledTimeLabel: string;
  instructions: string;
  frequency: string;
  status: DoseStatus;
  nextDoseLabel: string;
  timeRemainingLabel: string;
  takenAtTodayLabel?: string;
}

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatMinutes12h(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const h24 = Math.floor(normalized / 60);
  const mins = normalized % 60;
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(mins).padStart(2, '0')} ${suffix}`;
}

export function getPeriodForMinutes(minutes: number): DayPeriod {
  if (minutes < 12 * 60) return 'Morning';
  if (minutes < 17 * 60) return 'Afternoon';
  return 'Evening';
}

export function formatDurationRemaining(diffMinutes: number): string {
  if (diffMinutes <= 0) return 'Due now';
  const hrs = Math.floor(diffMinutes / 60);
  const mins = diffMinutes % 60;
  if (hrs > 0 && mins > 0) return `In ${hrs}h ${mins}m`;
  if (hrs > 0) return `In ${hrs}h`;
  return `In ${mins}m`;
}

function parseTimeTokens(text: string): number[] {
  const found: number[] = [];
  // Match 12-hour formats like "8:00 AM", "08:30am", "9 PM"
  const rx12 = /\b(1[0-2]|0?[1-9])(?::([0-5]\d))?\s*(am|pm)\b/gi;
  let match: RegExpExecArray | null;
  while ((match = rx12.exec(text)) !== null) {
    let h = parseInt(match[1], 10);
    const m = match[2] ? parseInt(match[2], 10) : 0;
    const ampm = match[3].toLowerCase();
    if (ampm === 'pm' && h < 12) h += 12;
    if (ampm === 'am' && h === 12) h = 0;
    found.push(h * 60 + m);
  }

  if (found.length > 0) {
    return Array.from(new Set(found)).sort((a, b) => a - b);
  }

  // Match 24-hour formats like "08:00", "13:30", "20:00"
  const rx24 = /\b([01]?\d|2[0-3]):([0-5]\d)\b/g;
  while ((match = rx24.exec(text)) !== null) {
    const h = parseInt(match[1], 10);
    const m = parseInt(match[2], 10);
    found.push(h * 60 + m);
  }

  return Array.from(new Set(found)).sort((a, b) => a - b);
}

interface RawTimeSlot {
  minutes: number | null;
  period: DayPeriod;
  slotIdSuffix: string;
  timeLabel: string;
}

function inferSlotsForMedication(med: MedicationItem): RawTimeSlot[] {
  const combined = `${med.timeOfDay || ''} ${med.schedule || ''} ${med.instructions || ''} ${med.notes || ''}`.toLowerCase();
  const parsedMinutes = parseTimeTokens(`${med.timeOfDay || ''} ${med.schedule || ''}`);

  if (parsedMinutes.length > 0) {
    return parsedMinutes.map((mins) => ({
      minutes: mins,
      period: getPeriodForMinutes(mins),
      slotIdSuffix: `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`,
      timeLabel: formatMinutes12h(mins),
    }));
  }

  const slots: RawTimeSlot[] = [];
  const hasMorning = /morning|breakfast|am\b|wake/.test(combined);
  const hasAfternoon = /afternoon|lunch|noon|midday/.test(combined);
  const hasEvening = /evening|night|dinner|bedtime|sleep|pm\b/.test(combined);

  if (hasMorning) {
    slots.push({ minutes: 8 * 60, period: 'Morning', slotIdSuffix: '08:00', timeLabel: '8:00 AM' });
  }
  if (hasAfternoon) {
    slots.push({ minutes: 13 * 60, period: 'Afternoon', slotIdSuffix: '13:00', timeLabel: '1:00 PM' });
  }
  if (hasEvening) {
    slots.push({ minutes: 20 * 60, period: 'Evening', slotIdSuffix: '20:00', timeLabel: '8:00 PM' });
  }

  if (slots.length > 0) return slots;

  // Check frequency hints if no explicit time words exist
  if (/twice|2x|bid|two times/.test(combined)) {
    return [
      { minutes: 8 * 60, period: 'Morning', slotIdSuffix: '08:00', timeLabel: '8:00 AM' },
      { minutes: 20 * 60, period: 'Evening', slotIdSuffix: '20:00', timeLabel: '8:00 PM' },
    ];
  }
  if (/thrice|three times|3x|tid/.test(combined)) {
    return [
      { minutes: 8 * 60, period: 'Morning', slotIdSuffix: '08:00', timeLabel: '8:00 AM' },
      { minutes: 13 * 60, period: 'Afternoon', slotIdSuffix: '13:00', timeLabel: '1:00 PM' },
      { minutes: 20 * 60, period: 'Evening', slotIdSuffix: '20:00', timeLabel: '8:00 PM' },
    ];
  }

  // Fallback for flexible / PRN medication without explicit clock time
  return [
    {
      minutes: null,
      period: 'Morning',
      slotIdSuffix: 'flex',
      timeLabel: med.timeOfDay?.trim() || 'Anytime today',
    },
  ];
}

function extractInstructionSnippet(med: MedicationItem): string {
  if (med.instructions && med.instructions.trim()) return med.instructions.trim();
  if (med.notes && med.notes.trim()) return med.notes.trim();
  // Extract contextual timing text like "with breakfast" from timeOfDay if present
  const tod = med.timeOfDay?.trim() || '';
  const cleaned = tod
    .replace(/\b(1[0-2]|0?[1-9])(?::[0-5]\d)?\s*(?:am|pm)\b/gi, '')
    .replace(/\b([01]?\d|2[0-3]):[0-5]\d\b/g, '')
    .replace(/^[\s\-·,]+|[\s\-·,]+$/g, '')
    .trim();
  if (cleaned) return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  return 'Follow prescribed directions';
}

export function isTakenTimestampOnDate(iso: string | undefined, dateKey: string): boolean {
  if (!iso) return false;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return false;
  return getLocalDateKey(d) === dateKey;
}

export function buildTodaysMedicationSchedule(medications: MedicationItem[], now: Date = new Date()): {
  entries: ScheduledDoseEntry[];
  grouped: Record<DayPeriod, ScheduledDoseEntry[]>;
  nextDose: ScheduledDoseEntry | null;
  dueNowList: ScheduledDoseEntry[];
  takenCount: number;
  totalCount: number;
} {
  const todayKey = getLocalDateKey(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const entries: ScheduledDoseEntry[] = [];

  for (const med of medications) {
    if (!med.active) continue;
    const rawSlots = inferSlotsForMedication(med);
    const isAsNeeded = /as needed|prn|when required/i.test(`${med.schedule} ${med.timeOfDay || ''}`);
    const instructions = extractInstructionSnippet(med);
    const takenKeys = Array.isArray(med.takenSlotKeys) ? med.takenSlotKeys : [];

    rawSlots.forEach((slot) => {
      const slotKey = `${todayKey}|${slot.slotIdSuffix}`;
      const takenByKey = takenKeys.includes(slotKey);
      const takenFallbackSingle = rawSlots.length === 1 && isTakenTimestampOnDate(med.lastTakenAt, todayKey);
      const isTaken = takenByKey || takenFallbackSingle;

      let status: DoseStatus;
      let timeRemainingLabel = '';
      let nextDoseLabel = '';

      if (isTaken) {
        status = 'taken';
        const takenAtDate = med.lastTakenAt ? new Date(med.lastTakenAt) : null;
        const takenStr =
          takenAtDate && !Number.isNaN(takenAtDate.getTime())
            ? new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' }).format(takenAtDate)
            : 'Earlier today';
        nextDoseLabel = slot.minutes !== null ? `Tomorrow · ${slot.timeLabel}` : 'Completed for today';
        timeRemainingLabel = `Confirmed at ${takenStr}`;
      } else if (isAsNeeded && slot.minutes === null) {
        status = 'upcoming';
        nextDoseLabel = 'As needed today';
        timeRemainingLabel = 'Take when required';
      } else if (slot.minutes !== null) {
        const diff = slot.minutes - nowMinutes;
        if (Math.abs(diff) <= 30) {
          status = 'due_now';
          nextDoseLabel = `Today · ${slot.timeLabel}`;
          timeRemainingLabel = diff >= 0 ? (diff === 0 ? 'Due right now' : `Due in ${diff}m`) : `${Math.abs(diff)}m past window`;
        } else if (diff > 30) {
          status = 'upcoming';
          nextDoseLabel = `Today · ${slot.timeLabel}`;
          timeRemainingLabel = formatDurationRemaining(diff);
        } else if (isAsNeeded) {
          status = 'upcoming';
          nextDoseLabel = `Today · ${slot.timeLabel}`;
          timeRemainingLabel = 'As needed';
        } else {
          status = 'missed';
          const overdue = Math.abs(diff);
          const hrs = Math.floor(overdue / 60);
          const mins = overdue % 60;
          nextDoseLabel = `Missed (${slot.timeLabel}) · Next tomorrow`;
          timeRemainingLabel = hrs > 0 ? `${hrs}h ${mins}m ago` : `${mins}m ago`;
        }
      } else {
        status = 'upcoming';
        nextDoseLabel = slot.timeLabel;
        timeRemainingLabel = 'Scheduled today';
      }

      entries.push({
        id: `${med.id}__${slot.slotIdSuffix}`,
        medication: med,
        period: slot.period,
        slotKey,
        scheduledMinutes: slot.minutes,
        scheduledTimeLabel: slot.timeLabel,
        instructions,
        frequency: med.schedule,
        status,
        nextDoseLabel,
        timeRemainingLabel,
        takenAtTodayLabel:
          isTaken && med.lastTakenAt && !Number.isNaN(new Date(med.lastTakenAt).getTime())
            ? new Intl.DateTimeFormat('en-IN', {
                month: 'short',
                day: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
              }).format(new Date(med.lastTakenAt))
            : undefined,
      });
    });
  }

  // Chronological sorting: timed slots first by minute ascending, flexible slots after
  entries.sort((a, b) => {
    const am = a.scheduledMinutes ?? 1441;
    const bm = b.scheduledMinutes ?? 1441;
    if (am !== bm) return am - bm;
    return a.medication.name.localeCompare(b.medication.name);
  });

  const grouped: Record<DayPeriod, ScheduledDoseEntry[]> = {
    Morning: entries.filter((e) => e.period === 'Morning'),
    Afternoon: entries.filter((e) => e.period === 'Afternoon'),
    Evening: entries.filter((e) => e.period === 'Evening'),
  };

  const dueNowList = entries.filter((e) => e.status === 'due_now');
  const upcomingList = entries.filter((e) => e.status === 'upcoming');
  const missedList = entries.filter((e) => e.status === 'missed');

  const nextDose = dueNowList[0] || upcomingList[0] || missedList[0] || entries[0] || null;
  const takenCount = entries.filter((e) => e.status === 'taken').length;

  return {
    entries,
    grouped,
    nextDose,
    dueNowList,
    takenCount,
    totalCount: entries.length,
  };
}
