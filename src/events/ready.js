import pool from '../../db.js';
import { APP_TIMEZONE } from '../config.js';
import { client } from '../client.js';
import { cacheServerMemberIds } from '../utils/discord.js';
import { startDailyPostJob } from '../jobs/dailyPost.js';
import { startReminderJob } from '../jobs/reminders.js';
import { startBirthdayJob } from '../jobs/birthdays.js';
import { startBackupJob } from '../jobs/backups.js';
import { startDogOddsJob } from '../jobs/dogFacts.js';

// Runs once when the bot logs in: checks the database, caches members, starts every scheduled job
export async function handleReady() {
    console.log(`Logged in as ${client.user.tag}`);

    try {
        const [rows] = await pool.query('SELECT 1 + 1 AS test');
        console.log('Database connected:', rows[0]);
    } catch (err) {
        console.error('Database connection failed:', err);
    }

    try {
        await cacheServerMemberIds();
    } catch (err) {
        console.error('Failed to cache server member IDs:', err);
    }

    startReminderJob();
    startBirthdayJob();
    startBackupJob();
    startDogOddsJob();
    startDailyPostJob();

    console.log(`Daily quote scheduler started (${APP_TIMEZONE}).`);
    console.log(`Birthday scheduler started (${APP_TIMEZONE}).`);
}
