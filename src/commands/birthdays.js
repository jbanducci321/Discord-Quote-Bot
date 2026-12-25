import pool from '../../db.js';
import { isValidMonthDay } from '../utils/time.js';

async function addbirthday(interaction) {
    const targetUser = interaction.options.getUser('user');
    const month = interaction.options.getInteger('month');
    const day = interaction.options.getInteger('day');

    if (!isValidMonthDay(month, day)) {
        await interaction.reply({
            content: 'That is not a valid month/day combination.',
            ephemeral: true
        });
        return;
    }

    await pool.query(
        `
        INSERT INTO quote_bot_birthdays
            (birthday_user_id, birthday_username, month, day, created_by_user_id, created_by_username)
        VALUES (?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
            birthday_username = VALUES(birthday_username),
            month = VALUES(month),
            day = VALUES(day),
            created_by_user_id = VALUES(created_by_user_id),
            created_by_username = VALUES(created_by_username)
        `,
        [
            targetUser.id,
            targetUser.username,
            month,
            day,
            interaction.user.id,
            interaction.user.username
        ]
    );

    await interaction.reply({
        content:
            `Saved birthday for <@${targetUser.id}> as **${month}/${day}**.`,
        ephemeral: true
    });
}

export const birthdayCommands = {
    addbirthday
};
