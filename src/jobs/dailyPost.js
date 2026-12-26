import cron from 'node-cron';
import { APP_TIMEZONE, SHANWORD_CHANCE } from '../config.js';
import { getLosAngelesNowParts } from '../utils/time.js';
import { getDailyWord } from '../utils/apis.js';
import { fetchGeneralChannel } from '../utils/discord.js';
import {
    formatQuote,
    rememberLastQuote,
    getQuoteById,
    getNextDailyCycleQuote,
    markQuoteUsedInDailyCycle
} from '../data/quotes.js';
import { getNextCycleShanword, markShanwordUsedInCycle, getShanwordById } from '../data/shanwords.js';
import { getHolidayFor } from './holidays.js';

// Daily at 8:00 AM LA time
const DAILY_CRON = '0 8 * * *';

const MAY_FIRST_OVERRIDE_QUOTE_ID = 16; // Shannyn's favorite quote

// For a 'special' birthday surprise
function isMayFirstInLosAngeles() {
    const now = getLosAngelesNowParts();
    return now.month === 5 && now.day === 1;
}

// One-time bypass: 9/6/2026 only, not a recurring yearly date like isMayFirstInLosAngeles
function isShantagonizeBypassDayInLosAngeles() {
    const now = getLosAngelesNowParts();
    return now.year === 2026 && now.month === 9 && now.day === 6;
}

// Daily 8 AM quote + word, or a greeting on holidays
export function startDailyPostJob() {
    cron.schedule(DAILY_CRON, async () => {
        try {
            const generalChannel = await fetchGeneralChannel();

            // Holiday greeting replaces the daily word/quote; if it fails to send, they post as normal
            const holiday = getHolidayFor(getLosAngelesNowParts());

            if (holiday) {
                try {
                    await generalChannel.send({
                        content: holiday.message,
                        allowedMentions: { parse: ['everyone'] }
                    });
                    console.log(`Posted holiday message for ${holiday.name}.`);
                    return;
                } catch (err) {
                    console.error(`Failed to post holiday message for ${holiday.name}:`, err);
                }
            }

            // =========================
            // DAILY WORD
            // =========================
            let dailyWordText = '';

            // 9/6/2026 one-time bypass: force Shantagonize (#12), no cycle effect, same as the May 1 quote override
            if (isShantagonizeBypassDayInLosAngeles()) {
                const shantagonize = await getShanwordById(12);

                dailyWordText = shantagonize
                    ? `📚 **Daily Word**\n` +
                      `**${shantagonize.word}**\n` +
                      `${shantagonize.definition}\n\n`
                    : `📚 **Daily Word**\n` +
                      `Daily word unavailable today.\n\n`;
            } else if (Math.random() < SHANWORD_CHANCE) {
                try {
                    const shanword = await getNextCycleShanword();

                    if (!shanword) {
                        throw new Error('No Shanwords found in quote_bot_shanwords.');
                    }

                    dailyWordText =
                        `📚 **Daily Word**\n` +
                        `**${shanword.word}**\n` +
                        `${shanword.definition}\n\n`;

                    await markShanwordUsedInCycle(shanword.id, shanword.word);
                } catch (err) {
                    console.error('Failed to fetch Shanword:', err);

                    dailyWordText =
                        `📚 **Daily Word**\n` +
                        `Daily word unavailable today.\n\n`;
                }
            } else {
                try {
                    const wordEntry = await getDailyWord();

                    dailyWordText =
                        `📚 **Daily Word**\n` +
                        `**${wordEntry.word}** *(${wordEntry.partOfSpeech})*\n` +
                        `${wordEntry.definition}\n\n`;
                } catch (err) {
                    console.error('Failed to fetch daily word:', err);

                    dailyWordText =
                        `📚 **Daily Word**\n` +
                        `Daily word unavailable today.\n\n`;
                }
            }

            // May 1 override: post quote #16 and do NOT affect cycle state
            if (isMayFirstInLosAngeles()) {
                const overrideRow = await getQuoteById(MAY_FIRST_OVERRIDE_QUOTE_ID);

                if (!overrideRow) {
                    await generalChannel.send(
                        dailyWordText +
                        `Daily quote override failed: quote #${MAY_FIRST_OVERRIDE_QUOTE_ID} was not found.`
                    );
                    return;
                }

                await generalChannel.send({
                    content:
                        dailyWordText +
                        `☀️ **Daily Quote**\n${formatQuote(overrideRow)}`
                });

                rememberLastQuote(overrideRow);
                console.log(`Daily quote override posted for May 1 using quote #${MAY_FIRST_OVERRIDE_QUOTE_ID}.`);
                return;
            }

            const row = await getNextDailyCycleQuote();

            if (!row) {
                await generalChannel.send(
                    dailyWordText +
                    'No quotes found yet for the daily quote.'
                );
                return;
            }

            await generalChannel.send({
                content:
                    dailyWordText +
                    `☀️ **Daily Quote**\n${formatQuote(row)}`
            });

            await markQuoteUsedInDailyCycle(row.id);
            rememberLastQuote(row);

            console.log(`Daily word and quote posted successfully. Marked quote #${row.id} as used.`);
        } catch (err) {
            console.error('Failed to post daily word/quote:', err);
        }
    }, {
        timezone: APP_TIMEZONE
    });
}
