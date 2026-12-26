import pool from '../../db.js';

// Sets all Shanwords to not used to restart their cycle
async function resetShanwordCycle() {
    await pool.query(`
        UPDATE quote_bot_shanwords
        SET used_in_daily_cycle = 0
    `);

    console.log('Shannyn word cycle reset — all Shanwords marked as unused again.');
}

// Gets a Shanword for the daily word, makes sure it hasn't been used in the current cycle
export async function getNextCycleShanword() {
    let [rows] = await pool.query(`
        SELECT id, word, definition
        FROM quote_bot_shanwords
        WHERE used_in_daily_cycle = 0
        ORDER BY RAND()
        LIMIT 1
    `);

    if (rows.length === 0) { // If no more Shanwords are available, restarts the cycle and tries again
        await resetShanwordCycle();

        [rows] = await pool.query(`
            SELECT id, word, definition
            FROM quote_bot_shanwords
            WHERE used_in_daily_cycle = 0
            ORDER BY RAND()
            LIMIT 1
        `);
    }

    return rows[0] ?? null;
}

// After a Shanword has been used its boolean value is changed to true
export async function markShanwordUsedInCycle(id, word) {
    await pool.query(
        `
        UPDATE quote_bot_shanwords
        SET used_in_daily_cycle = 1
        WHERE id = ?
        `,
        [id]
    );

    console.log(`Shannyn word used today, marked "${word}" (#${id}) as used.`);
}

export async function getShanwordById(id) {
    const [rows] = await pool.query(
        `
        SELECT id, word, definition
        FROM quote_bot_shanwords
        WHERE id = ?
        LIMIT 1
        `,
        [id]
    );

    return rows[0] ?? null;
}
