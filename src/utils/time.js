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
        hour12: false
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

export function isFutureReminder(month, day, hour, minute) {
    const now = getLosAngelesNowParts();

    const currentNumber =
        now.year * 100000000 +
        now.month * 1000000 +
        now.day * 10000 +
        now.hour * 100 +
        now.minute;

    const targetNumber =
        now.year * 100000000 +
        month * 1000000 +
        day * 10000 +
        hour * 100 +
        minute;

    return targetNumber > currentNumber;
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
