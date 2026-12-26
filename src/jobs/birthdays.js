import cron from 'node-cron';
import pool from '../../db.js';
import { APP_TIMEZONE } from '../config.js';
import { fetchGeneralChannel } from '../utils/discord.js';

// Every day at 00:00 LA time
const BIRTHDAY_CHECK_CRON = '0 0 * * *';

// Birthday checker: every day right at 00:00 LA time
export function startBirthdayJob() {
    cron.schedule(BIRTHDAY_CHECK_CRON, async () => {
        try {
            const now = new Date();
            const formatter = new Intl.DateTimeFormat('en-US', {
                timeZone: APP_TIMEZONE,
                month: 'numeric',
                day: 'numeric'
            });

            const parts = formatter.formatToParts(now);
            const month = Number(parts.find(part => part.type === 'month')?.value);
            const day = Number(parts.find(part => part.type === 'day')?.value);

            const [rows] = await pool.query(
                `
                SELECT birthday_user_id, birthday_username
                FROM quote_bot_birthdays
                WHERE month = ? AND day = ?
                `,
                [month, day]
            );

            if (rows.length === 0) {
                console.log(`No birthdays found for ${month}/${day}.`);
                return;
            }

            const generalChannel = await fetchGeneralChannel();
            const mentions = rows.map(row => `<@${row.birthday_user_id}>`).join(' ');

            await generalChannel.send({
                content: `🎉 Happy birthday ${mentions}!`
            });

            // TODO: Later, try sending each birthday user a DM too.
            // This can fail depending on privacy settings / DM availability.

            console.log(`Posted birthday message for ${month}/${day}.`);
        } catch (err) {
            console.error('Failed birthday check:', err);
        }
    }, {
        timezone: APP_TIMEZONE
    });
}
