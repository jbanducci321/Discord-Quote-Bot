import pool from '../../db.js';

// Track last displayed quote so random posts do not repeat back-to-back
let lastPostedQuoteId = null;

export function formatQuote(row) {
    return `**${row.quoted_person}**:\n"${row.quote_text}"`;
}

// Keep IDs here so listquotes is useful for edit/delete
export function formatQuoteInline(row) {
    return `#${row.id} - ${row.quoted_person}: "${row.quote_text}"`;
}

export function rememberLastQuote(row) {
    if (row?.id != null) {
        lastPostedQuoteId = row.id;
    }
}

export function getLastPostedQuoteId() {
    return lastPostedQuoteId;
}

// Clears the last displayed quote if it was this one, e.g. because it was deleted
export function forgetLastQuote(id) {
    if (lastPostedQuoteId === id) {
        lastPostedQuoteId = null;
    }
}

export async function getRandomQuote(excludeId = null) {
    let sql = `
        SELECT id, quote_text, quoted_person
        FROM quote_bot_quotes
    `;
    const params = [];

    if (excludeId !== null) {
        sql += ` WHERE id != ?`;
        params.push(excludeId);
    }

    sql += `
        ORDER BY RAND()
        LIMIT 1
    `;

    const [rows] = await pool.query(sql, params);

    if (rows.length === 0 && excludeId !== null) {
        const [fallbackRows] = await pool.query(`
            SELECT id, quote_text, quoted_person
            FROM quote_bot_quotes
            ORDER BY RAND()
            LIMIT 1
        `);

        return fallbackRows[0] ?? null;
    }

    return rows[0] ?? null;
}

export async function getRandomQuoteByPerson(person, excludeId = null) {
    let sql = `
        SELECT id, quote_text, quoted_person
        FROM quote_bot_quotes
        WHERE LOWER(quoted_person) = LOWER(?)
    `;
    const params = [person];

    if (excludeId !== null) {
        sql += ` AND id != ?`;
        params.push(excludeId);
    }

    sql += `
        ORDER BY RAND()
        LIMIT 1
    `;

    const [rows] = await pool.query(sql, params);

    if (rows.length === 0 && excludeId !== null) {
        const [fallbackRows] = await pool.query(`
            SELECT id, quote_text, quoted_person
            FROM quote_bot_quotes
            WHERE LOWER(quoted_person) = LOWER(?)
            ORDER BY RAND()
            LIMIT 1
        `, [person]);

        return fallbackRows[0] ?? null;
    }

    return rows[0] ?? null;
}

export async function getQuoteById(id) {
    const [rows] = await pool.query(
        `
        SELECT id, quote_text, quoted_person
        FROM quote_bot_quotes
        WHERE id = ?
        LIMIT 1
        `,
        [id]
    );

    return rows[0] ?? null;
}

// Sets all quotes to not used to restart daily quote cycle
async function resetDailyQuoteCycle() {
    await pool.query(`
        UPDATE quote_bot_quotes
        SET used_in_daily_cycle = 0
    `);

    console.log('Quote cycle reset — all quotes marked as unused again.');
}

// Gets the quote for the daily quote, makes sure it hasn't been used in the current cycle
export async function getNextDailyCycleQuote() {
    let [rows] = await pool.query(`
        SELECT id, quote_text, quoted_person
        FROM quote_bot_quotes
        WHERE used_in_daily_cycle = 0
        ORDER BY RAND()
        LIMIT 1
    `);

    if (rows.length === 0) { // If no more quotes are availible, restarts the cycle and tries again
        await resetDailyQuoteCycle();

        [rows] = await pool.query(`
            SELECT id, quote_text, quoted_person
            FROM quote_bot_quotes
            WHERE used_in_daily_cycle = 0
            ORDER BY RAND()
            LIMIT 1
        `);
    }

    return rows[0] ?? null;
}

// After a quote has been used its boolean value is changed to true
export async function markQuoteUsedInDailyCycle(id) {
    await pool.query(
        `
        UPDATE quote_bot_quotes
        SET used_in_daily_cycle = 1
        WHERE id = ?
        `,
        [id]
    );

    console.log(`Quote used today, marked quote (#${id}) as used.`);
}
