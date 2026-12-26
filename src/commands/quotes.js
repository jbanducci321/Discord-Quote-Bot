import pool from '../../db.js';
import { GENERAL_CHANNEL_ID } from '../config.js';
import { client } from '../client.js';
import { fetchGeneralChannel } from '../utils/discord.js';
import {
    formatQuote,
    rememberLastQuote,
    getLastPostedQuoteId,
    forgetLastQuote,
    getRandomQuote,
    getRandomQuoteByPerson,
    getQuoteById
} from '../data/quotes.js';

async function addquote(interaction) {
    const person = interaction.options.getString('person').trim();
    const quote = interaction.options.getString('quote').trim();

    const [duplicateRows] = await pool.query(
        `
        SELECT id, quote_text, quoted_person
        FROM quote_bot_quotes
        WHERE LOWER(TRIM(quoted_person)) = LOWER(TRIM(?))
          AND LOWER(TRIM(quote_text)) = LOWER(TRIM(?))
        LIMIT 1
        `,
        [person, quote]
    );

    if (duplicateRows.length > 0) {
        const existing = duplicateRows[0];

        await interaction.reply({
            content:
                `That quote already exists as **#${existing.id}**.\n` +
                `**${existing.quoted_person}**:\n"${existing.quote_text}"`,
            ephemeral: true
        });
        return;
    }

    const sql = `
        INSERT INTO quote_bot_quotes
        (quote_text, quoted_person, added_by_user_id, added_by_username, used_in_daily_cycle)
        VALUES (?, ?, ?, ?, 0)
    `;

    const sqlParams = [
        quote,
        person,
        interaction.user.id,
        interaction.user.username
    ];

    const [result] = await pool.query(sql, sqlParams);

    await interaction.reply({
        content:
            `Quote added with ID **${result.insertId}**.\n` +
            `**${person}**:\n"${quote}"`,
        ephemeral: true
    });
}

async function editquote(interaction) {
    const id = interaction.options.getInteger('id');
    const newQuote = interaction.options.getString('quote');
    const newPerson = interaction.options.getString('person');

    const [existingRows] = await pool.query(
        'SELECT * FROM quote_bot_quotes WHERE id = ?',
        [id]
    );

    if (existingRows.length === 0) {
        await interaction.reply({
            content: `Quote ID **${id}** was not found.`,
            ephemeral: true
        });
        return;
    }

    const existing = existingRows[0];

    const updatedQuote = newQuote ?? existing.quote_text;
    const updatedPerson = newPerson ?? existing.quoted_person;

    await pool.query(
        `
        UPDATE quote_bot_quotes
        SET quote_text = ?, quoted_person = ?
        WHERE id = ?
        `,
        [updatedQuote, updatedPerson, id]
    );

    await interaction.reply({
        content:
            `Quote **#${id}** updated.\n` +
            `**${updatedPerson}**:\n"${updatedQuote}"`,
        ephemeral: true
    });
}

async function deletequote(interaction) {
    const id = interaction.options.getInteger('id');

    const [rows] = await pool.query(
        'SELECT * FROM quote_bot_quotes WHERE id = ?',
        [id]
    );

    if (rows.length === 0) {
        await interaction.reply({
            content: `Quote ID **${id}** was not found.`,
            ephemeral: true
        });
        return;
    }

    await pool.query('DELETE FROM quote_bot_quotes WHERE id = ?', [id]);

    forgetLastQuote(id);

    await interaction.reply({
        content: `Deleted quote **#${id}**.`,
        ephemeral: true
    });
}

async function randomquote(interaction) {
    const row = await getRandomQuote(getLastPostedQuoteId());

    if (!row) {
        await interaction.reply({
            content: 'No quotes found yet.',
            ephemeral: true
        });
        return;
    }

    const generalChannel = await fetchGeneralChannel();

    await generalChannel.send({
        content: formatQuote(row)
    });

    rememberLastQuote(row);

    await interaction.reply({
        content: `Posted a random quote in <#${GENERAL_CHANNEL_ID}>.`,
        ephemeral: true
    });
}

async function quotesbyperson(interaction) {
    const person = interaction.options.getString('person');
    const row = await getRandomQuoteByPerson(person, getLastPostedQuoteId());

    if (!row) {
        await interaction.reply({
            content: `No quotes found for **${person}**.`,
            ephemeral: true
        });
        return;
    }

    const generalChannel = await fetchGeneralChannel();

    await generalChannel.send({
        content: formatQuote(row)
    });

    rememberLastQuote(row);

    await interaction.reply({
        content: `Posted a quote from **${person}** in <#${GENERAL_CHANNEL_ID}>.`,
        ephemeral: true
    });
}

async function quotebyid(interaction) {
    const id = interaction.options.getInteger('id');
    const row = await getQuoteById(id);

    if (!row) {
        await interaction.reply({
            content: `Quote ID **${id}** was not found.`,
            ephemeral: true
        });
        return;
    }

    const generalChannel = await fetchGeneralChannel();

    await generalChannel.send({
        content: formatQuote(row)
    });

    rememberLastQuote(row);

    await interaction.reply({
        content: `Posted quote **#${id}** in <#${GENERAL_CHANNEL_ID}>.`,
        ephemeral: true
    });
}

async function everyonequote(interaction) {
    const row = await getRandomQuote(getLastPostedQuoteId());

    if (!row) {
        await interaction.reply({
            content: 'No quotes found yet.',
            ephemeral: true
        });
        return;
    }

    const generalChannel = await fetchGeneralChannel();

    await generalChannel.send({
        content: `@everyone\n${formatQuote(row)}`,
        allowedMentions: { parse: ['everyone'] }
    });

    rememberLastQuote(row);

    await interaction.reply({
        content: `Posted an @everyone quote in <#${GENERAL_CHANNEL_ID}>.`,
        ephemeral: true
    });
}

async function playthehits(interaction) {
    await interaction.deferReply({ ephemeral: true });

    try {

        console.time('playTheHits_total');

        const sql = `
            SELECT
                quoted_person,
                quote_text
            FROM quote_bot_quotes
            WHERE quoted_person IN (
                'Shannyn',
                'Neil',
                'Daniel',
                'Tim',
                'Kris',
                'Jacob'
            )
        `;

        console.time('sql_query');

        const [rows] = await pool.query(sql);

        console.timeEnd('sql_query');

        if (!rows.length) {

            await interaction.editReply({
                content: 'No quotes found.'
            });

            return;
        }

        // Group quotes by person
        const groupedQuotes = {};

        for (const row of rows) {

            if (!groupedQuotes[row.quoted_person]) {
                groupedQuotes[row.quoted_person] = [];
            }

            groupedQuotes[row.quoted_person].push(row);
        }

        // Pick one random quote per person
        const selectedQuotes = Object.values(groupedQuotes).map(quotes => {
            return quotes[Math.floor(Math.random() * quotes.length)];
        });

        // Shuffle final output order
        selectedQuotes.sort(() => Math.random() - 0.5);

        const output =
            'Playing the hits!\n\n' +
            selectedQuotes.map(formatQuote).join('\n\n');

        console.time('fetch_channel');

        // Prefer cache over fetch for speed
        const generalChannel =
            client.channels.cache.get(GENERAL_CHANNEL_ID);

        console.timeEnd('fetch_channel');

        if (!generalChannel) {

            await interaction.editReply({
                content: 'Could not find the general channel.'
            });

            return;
        }

        console.time('send_message');

        await generalChannel.send({
            content:
                output.length > 1900
                    ? output.slice(0, 1900) + '\n\n...'
                    : output
        });

        console.timeEnd('send_message');

        await interaction.editReply({
            content: `Playing the hits in <#${GENERAL_CHANNEL_ID}>.`
        });

        console.timeEnd('playTheHits_total');

    } catch (err) {

        console.error('playTheHits error:', err);

        if (interaction.deferred || interaction.replied) {

            await interaction.editReply({
                content: 'Something went wrong.'
            });

        } else {

            await interaction.reply({
                content: 'Something went wrong.',
                ephemeral: true
            });
        }
    }
}

async function listquotes(interaction) {
    const person = interaction.options.getString('person');

    let sql = `
        SELECT id, quote_text, quoted_person
        FROM quote_bot_quotes
    `;
    const sqlParams = [];

    if (person) {
        sql += ` WHERE LOWER(quoted_person) = LOWER(?)`;
        sqlParams.push(person);
    }

    sql += ` ORDER BY id DESC LIMIT 15`;

    const [rows] = await pool.query(sql, sqlParams);

    if (rows.length === 0) {
        await interaction.reply({
            content: person
                ? `No quotes found for **${person}**.`
                : 'No quotes found yet.',
            ephemeral: true
        });
        return;
    }

    const output = rows.map(formatQuote).join('\n\n');

    await interaction.reply({
        content: output.length > 1900
            ? output.slice(0, 1900) + '\n\n...'
            : output,
        ephemeral: true
    });
}

async function stats(interaction) {
    const [[totalsRow]] = await pool.query(`
        SELECT
            COUNT(*) AS total_quotes,
            COUNT(DISTINCT quoted_person) AS total_people
        FROM quote_bot_quotes
    `);

    const [topQuotedRows] = await pool.query(`
        SELECT quoted_person, COUNT(*) AS quote_count
        FROM quote_bot_quotes
        GROUP BY quoted_person
        ORDER BY quote_count DESC, quoted_person ASC
        LIMIT 1
    `);

    const [topAdderRows] = await pool.query(`
        SELECT
            added_by_username,
            added_by_user_id,
            COUNT(*) AS added_count
        FROM quote_bot_quotes
        GROUP BY added_by_user_id, added_by_username
        ORDER BY added_count DESC, added_by_username ASC
        LIMIT 1
    `);

    const topQuoted = topQuotedRows[0];
    const topAdder = topAdderRows[0];

    let message =
        `📊 **Quote Stats**\n` +
        `Total quotes: **${totalsRow.total_quotes}**\n` +
        `People quoted: **${totalsRow.total_people}**\n`;

    if (topQuoted) {
        message += `Most quoted person: **${topQuoted.quoted_person}** (${topQuoted.quote_count})\n`;
    }

    if (topAdder) {
        message += `Top quote adder: **${topAdder.added_by_username}** (${topAdder.added_count})\n`;
    }

    await interaction.reply({
        content: message,
        ephemeral: true
    });
}

export const quoteCommands = {
    addquote,
    editquote,
    deletequote,
    randomquote,
    quotesbyperson,
    quotebyid,
    everyonequote,
    playthehits,
    listquotes,
    stats
};
