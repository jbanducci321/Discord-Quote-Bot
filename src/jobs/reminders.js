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

    // Delete before clearing the loops, or the next poll could start a loop for a row about to vanish
    if (rows.length > 0) {
        await pool.query(
            `
            DELETE FROM quote_bot_reminders
            WHERE user_id = ? AND is_active = 1
            `,
            [userId]
        );
    }

    for (const row of rows) {
        const interval = activeReminderLoops.get(row.id);

        if (interval) {
            clearInterval(interval);
            activeReminderLoops.delete(row.id);
        }
    }

    return rows.length;
}

// Reminder checker: every minute LA time. Also picks up reminders that already triggered but have no
// loop running, so ones that were still going when the bot restarted carry on by themselves.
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
                  AND remind_at <= ?
                `,
                [nowString]
            );

            for (const row of rows) {
                if (activeReminderLoops.has(row.id)) {
                    continue;
                }

                // One failure must not block the others; it gets retried on the next poll
                try {
                    const [result] = await pool.query(
                        `
                        UPDATE quote_bot_reminders
                        SET has_triggered = 1
                        WHERE id = ? AND is_active = 1
                        `,
                        [row.id]
                    );

                    // Stopped by its owner since the query above
                    if (result.affectedRows === 0) {
                        continue;
                    }

                    await startReminderLoop(row);
                    console.log(`Started reminder loop for reminder ${row.id}.`);
                } catch (err) {
                    console.error(`Failed to start reminder ${row.id}, will retry:`, err);
                }
            }
        } catch (err) {
            console.error('Failed reminder poll:', err);
        }
    }, {
        timezone: APP_TIMEZONE
    });
}
