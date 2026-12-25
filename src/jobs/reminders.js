import cron from 'node-cron';
import pool from '../../db.js';
import { APP_TIMEZONE } from '../config.js';
import { client } from '../client.js';
import { getLosAngelesNowParts, buildReminderDateString } from '../utils/time.js';

const REMINDER_POLL_CRON = '* * * * *';

// Track reminder DM loops in memory so we do not start duplicates
const activeReminderLoops = new Map();

async function startReminderLoop(reminder) {
    if (activeReminderLoops.has(reminder.id)) {
        return;
    }

    const user = await client.users.fetch(reminder.user_id);

    const interval = setInterval(async () => {
        try {
            await user.send(
                `⏰ Reminder: ${reminder.reminder_message}\n` +
                `Use /stopreminder in the bot channel to stop this reminder.`
            );
        } catch (err) {
            console.error(`Failed to send reminder DM for reminder ${reminder.id}:`, err);
        }
    }, 10000);

    activeReminderLoops.set(reminder.id, interval);

    // Send one immediately too
    try {
        await user.send(
            `⏰ Reminder: ${reminder.reminder_message}\n` +
            `Use /stopreminder in the bot channel to stop this reminder.`
        );
    } catch (err) {
        console.error(`Failed to send initial reminder DM for reminder ${reminder.id}:`, err);
    }
}

export async function stopAllReminderLoopsForUser(userId) {
    const [rows] = await pool.query(
        `
        SELECT id
        FROM quote_bot_reminders
        WHERE user_id = ? AND is_active = 1
        `,
        [userId]
    );

    for (const row of rows) {
        const interval = activeReminderLoops.get(row.id);

        if (interval) {
            clearInterval(interval);
            activeReminderLoops.delete(row.id);
        }
    }

    if (rows.length > 0) {
        await pool.query(
            `
            DELETE FROM quote_bot_reminders
            WHERE user_id = ? AND is_active = 1
            `,
            [userId]
        );
    }

    return rows.length;
}

// Reminder checker: every minute LA time
export function startReminderJob() {
    cron.schedule(REMINDER_POLL_CRON, async () => {
        try {
            const now = getLosAngelesNowParts();
            const nowString = buildReminderDateString(
                now.year,
                now.month,
                now.day,
                now.hour,
                now.minute
            );

            const [rows] = await pool.query(
                `
                SELECT id, user_id, username, reminder_message, remind_at
                FROM quote_bot_reminders
                WHERE is_active = 1
                  AND has_triggered = 0
                  AND remind_at <= ?
                `,
                [nowString]
            );

            for (const row of rows) {
                await pool.query(
                `
                UPDATE quote_bot_reminders
                SET has_triggered = 1,
                    is_active = 1
                WHERE id = ?
                `,
                [row.id]
            );

                await startReminderLoop(row);
                console.log(`Started reminder loop for reminder ${row.id}.`);
            }
        } catch (err) {
            console.error('Failed reminder poll:', err);
        }
    }, {
        timezone: APP_TIMEZONE
    });
}
