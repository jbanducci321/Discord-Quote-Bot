import pool from '../../db.js';

async function addshanword(interaction) {
    const word = interaction.options.getString('word').trim();
    const definition = interaction.options.getString('definition').trim();

    const [duplicateRows] = await pool.query(
        `
        SELECT id, word, definition
        FROM quote_bot_shanwords
        WHERE LOWER(TRIM(word)) = LOWER(TRIM(?))
        LIMIT 1
        `,
        [word]
    );

    if (duplicateRows.length > 0) {
        const existing = duplicateRows[0];

        await interaction.reply({
            content:
                `That word already exists as **#${existing.id}**.\n` +
                `**${existing.word}**: ${existing.definition}`,
            ephemeral: true
        });
        return;
    }

    const sql = `
        INSERT INTO quote_bot_shanwords
        (word, definition, added_by_user_id, added_by_username, used_in_daily_cycle)
        VALUES (?, ?, ?, ?, 0)
    `;

    const sqlParams = [
        word,
        definition,
        interaction.user.id,
        interaction.user.username
    ];

    const [result] = await pool.query(sql, sqlParams);

    await interaction.reply({
        content:
            `Shanword added with ID **${result.insertId}**.\n` +
            `**${word}**: ${definition}`,
        ephemeral: true
    });
}

async function editshanword(interaction) {
    const id = interaction.options.getInteger('id');
    const newWord = interaction.options.getString('word');
    const newDefinition = interaction.options.getString('definition');

    const [existingRows] = await pool.query(
        'SELECT * FROM quote_bot_shanwords WHERE id = ?',
        [id]
    );

    if (existingRows.length === 0) {
        await interaction.reply({
            content: `Shanword ID **${id}** was not found.`,
            ephemeral: true
        });
        return;
    }

    const existing = existingRows[0];

    const updatedWord = newWord ?? existing.word;
    const updatedDefinition = newDefinition ?? existing.definition;

    await pool.query(
        `
        UPDATE quote_bot_shanwords
        SET word = ?, definition = ?
        WHERE id = ?
        `,
        [updatedWord, updatedDefinition, id]
    );

    await interaction.reply({
        content:
            `Shanword **#${id}** updated.\n` +
            `**${updatedWord}**: ${updatedDefinition}`,
        ephemeral: true
    });
}

export const shanwordCommands = {
    addshanword,
    editshanword
};
