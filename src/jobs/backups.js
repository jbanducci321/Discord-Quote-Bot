import cron from 'node-cron';
import { AttachmentBuilder } from 'discord.js';
import { APP_TIMEZONE, JACOB_USER_ID } from '../config.js';
import { client } from '../client.js';
import { buildBackup } from '../data/backup.js';
import { getLosAngelesNowParts } from '../utils/time.js';

// 9:00 AM LA time on the 1st of every month
const BACKUP_CRON = '0 9 1 * *';

// DMs Jacob a fresh backup. Also used by /backup.
export async function sendBackupToJacob() {
    const { sql, tableCount, rowCount } = await buildBackup();
    const { year, month, day } = getLosAngelesNowParts();
    const date = [year, String(month).padStart(2, '0'), String(day).padStart(2, '0')].join('-');

    const jacob = await client.users.fetch(JACOB_USER_ID);

    await jacob.send({
        content:
            `💾 **Quote bot backup** (${date})\n` +
            `${tableCount} tables, ${rowCount} rows. Save this somewhere outside Discord too.`,
        files: [new AttachmentBuilder(Buffer.from(sql, 'utf8'), { name: `quote-bot-backup-${date}.sql` })]
    });

    console.log(`Backup sent: ${tableCount} tables, ${rowCount} rows.`);
}

async function sendMonthlyBackup() {
    try {
        await sendBackupToJacob();
    } catch (err) {
        console.error('Monthly backup failed:', err);

        try {
            const jacob = await client.users.fetch(JACOB_USER_ID);

            await jacob.send(
                '⚠️ The monthly quote bot backup failed, so there is no new copy this month. ' +
                'Try **/backup** in the bot channel, and check the console if that fails too.'
            );
        } catch (dmErr) {
            console.error('Failed to DM Jacob about the failed backup:', dmErr);
        }
    }
}

export function startBackupJob() {
    cron.schedule(BACKUP_CRON, sendMonthlyBackup, {
        timezone: APP_TIMEZONE
    });
}
