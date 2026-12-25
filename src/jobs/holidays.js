// Holiday greetings, posted to general with an @everyone ping in place of the daily word/quote.
// Each date is either fixed (month/day), the nth weekday of a month (weekday 0 = Sunday),
// or Easter. Remove a line to stop pinging for that holiday.
const HOLIDAYS = [
    { name: "New Year's Day", month: 1, day: 1, message: '🎆 Happy New Year, @everyone! Thanks for another year of questionable quotes. Here\'s to making even worse ones this year.' },
    { name: "Valentine's Day", month: 2, day: 14, message: '💘 Happy Valentine\'s Day, @everyone! Whether you\'re spending it with someone special, your friends, or a box of chocolate, you are loved.' },
    { name: "St. Patrick's Day", month: 3, day: 17, message: '🍀 Happy St. Patrick\'s Day, @everyone! Wear some green, have some fun, and stay safe out there.' },
    { name: 'Easter', easter: true, message: '🐣 Happy Easter, @everyone! Hope your day is full of family, good food, and way too much candy.' },
    { name: 'Independence Day', month: 7, day: 4, message: '🎇 Happy 4th of July, @everyone! Enjoy the food and the fireworks, and please finish the day with all ten fingers.' },
    { name: 'Halloween', month: 10, day: 31, message: '🎃 Happy Halloween, @everyone! Have fun, stay safe, and send pictures of your costumes.' },
    { name: 'Thanksgiving', month: 11, weekday: 4, nth: 4, message: '🦃 Happy Thanksgiving, @everyone! Thankful for every one of you. Enjoy the time with your families, and go back for seconds.' },
    { name: 'Christmas', month: 12, day: 25, message: '🎄 Merry Christmas, @everyone! Hope your day is full of good food, good company, and great memories. Put the phone down for a bit and enjoy the time with your families.' }
];

// Easter Sunday for a given year (anonymous Gregorian algorithm)
function getEasterDate(year) {
    const a = year % 19;
    const b = Math.floor(year / 100);
    const c = year % 100;
    const d = Math.floor(b / 4);
    const e = b % 4;
    const f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4);
    const k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const n = h + l - 7 * m + 114;

    return { month: Math.floor(n / 31), day: (n % 31) + 1 };
}

// Works out which month/day a HOLIDAYS entry falls on in a given year
function getHolidayDate(holiday, year) {
    if (holiday.easter) {
        return getEasterDate(year);
    }

    if (holiday.day) {
        return { month: holiday.month, day: holiday.day };
    }

    const firstWeekday = new Date(Date.UTC(year, holiday.month - 1, 1)).getUTCDay();
    const daysUntil = (holiday.weekday - firstWeekday + 7) % 7;

    return { month: holiday.month, day: 1 + daysUntil + (holiday.nth - 1) * 7 };
}

export function getHolidayFor({ year, month, day }) {
    return HOLIDAYS.find(holiday => {
        const date = getHolidayDate(holiday, year);
        return date.month === month && date.day === day;
    });
}
