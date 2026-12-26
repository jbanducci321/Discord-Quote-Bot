import { APP_TIMEZONE } from '../config.js';

export function getLosAngelesNowParts() {
    const now = new Date();

    const formatter = new Intl.DateTimeFormat('en-US', {
        timeZone: APP_TIMEZONE,
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
        hour: 'numeric',
        minute: 'numeric',
        second: 'numeric',
        hourCycle: 'h23'
    });

    const parts = formatter.formatToParts(now);

    const get = type => Number(parts.find(part => part.type === type)?.value);

    return {
        year: get('year'),
        month: get('month'),
        day: get('day'),
        hour: get('hour'),
        minute: get('minute'),
        second: get('second')
    };
}

export function buildReminderDateString(year, month, day, hour, minute) {
    const yyyy = String(year);
    const mm = String(month).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    const hh = String(hour).padStart(2, '0');
    const min = String(minute).padStart(2, '0');

    return `${yyyy}-${mm}-${dd} ${hh}:${min}:00`;
}

// Year in which a reminder for this month/day should fire: this year, or the next year the date
// exists in if it has already gone by (Feb 29 can skip ahead a few years). Returns null for a
// time that already passed today, since that is far more likely a typo than a year-long reminder.
export function getReminderYear(month, day, hour, minute) {
    const now = getLosAngelesNowParts();

    if (month === now.month && day === now.day) {
        const isLaterToday = hour * 60 + minute > now.hour * 60 + now.minute;
        return isLaterToday ? now.year : null;
    }

    const alreadyPassed = month < now.month || (month === now.month && day < now.day);
    let year = alreadyPassed ? now.year + 1 : now.year;

    // Day 0 of the following month is the last day of this one
    while (day > new Date(Date.UTC(year, month, 0)).getUTCDate()) {
        year++;
    }

    return year;
}

export function isValidMonthDay(month, day) {
    const daysInMonth = {
        1: 31,
        2: 29,
        3: 31,
        4: 30,
        5: 31,
        6: 30,
        7: 31,
        8: 31,
        9: 30,
        10: 31,
        11: 30,
        12: 31
    };

    return day >= 1 && day <= (daysInMonth[month] ?? 0);
}
