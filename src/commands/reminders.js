import pool from '../../db.js';
import { getLosAngelesNowParts, buildReminderDateString, isFutureReminder, isValidMonthDay } from '../utils/time.js';
import { stopAllReminderLoopsForUser } from '../jobs/reminders.js';

async function setreminder(interaction) {
    const month = interaction.options.getInteger('month');
    const day = interaction.options.getInteger('day');
    const hour = interaction.options.getInteger('hour');
    const minute = interaction.options.getInteger('minute');
    const message = interaction.options.getString('message').trim();

    if (!isValidMonthDay(month, day)) {
        await interaction.reply({
            content: 'That is not a valid month/day combination.',
            ephemeral: true
        });
        return;
    }

    if (!isFutureReminder(month, day, hour, minute)) {
        await interaction.reply({
            content: 'That reminder time must be later than the current LA time.',
            ephemeral: true
        });
        return;
    }

    const now = getLosAngelesNowParts();
    const remindAt = buildReminderDateString(
        now.year,
        month,
        day,
        hour,
        minute
    );

    const [result] = await pool.query(
        `
        INSERT INTO quote_bot_reminders
            (user_id, username, reminder_message, remind_at, is_active, has_triggered)
        VALUES (?, ?, ?, ?, 1, 0)
        `,
        [
            interaction.user.id,
            interaction.user.username,
            message,
            remindAt
        ]
    );

    await interaction.reply({
        content:
            `✅ Reminder set.\n` +
            `Time: **${month}/${day} ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}** LA time\n` +
            `Message: **${message}**\n\n` +
            `When it triggers, I will DM you every 10 seconds until you use **/stopreminder**.`,
        ephemeral: true
    });
}

async function stopreminder(interaction) {
    const stoppedCount = await stopAllReminderLoopsForUser(interaction.user.id);

    if (stoppedCount === 0) {
        await interaction.reply({
            content: 'You do not have any active triggered reminders right now.',
            ephemeral: true
        });
        return;
    }

    await interaction.reply({
        content: `✅ Stopped and deleted **${stoppedCount}** active reminder(s).`,
        ephemeral: true
    });
}

export const reminderCommands = {
    setreminder,
    stopreminder
};
