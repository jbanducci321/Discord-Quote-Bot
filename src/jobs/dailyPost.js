import cron from 'node-cron';
import { SnowflakeUtil, escapeMarkdown } from 'discord.js';
import { APP_TIMEZONE, SHANWORD_CHANCE } from '../config.js';
import { client } from '../client.js';
import { getLosAngelesNowParts } from '../utils/time.js';
import { getDailyFact, getDailyWord, getOnThisDayEvent } from '../utils/apis.js';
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
import { JAPAN_TRIP_HEADING, isJapanTrip, postJapanTripDaily } from './japanTrip.js';

// Daily at 8:00 AM LA time
const DAILY_POST_HOUR = 8;
const DAILY_CRON = `0 ${DAILY_POST_HOUR} * * *`;

// A missed post is only made up before this hour (LA time), so nobody gets pinged late at night
const CATCH_UP_CUTOFF_HOUR = 22;

// Discord rejects messages longer than this
const MAX_MESSAGE_LENGTH = 2000;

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

// For text from outside sites: keeps it from breaking the formatting or pinging anyone
function cleanOutsideText(text) {
    return escapeMarkdown(text).replaceAll('@', '@\u200b');
}

async function getUselessFactSection() {
    return `🤓 **Useless Fact**\n${cleanOutsideText(await getDailyFact())}`;
}

async function getOnThisDaySection() {
    const { month, day } = getLosAngelesNowParts();
    const event = await getOnThisDayEvent(month, day);

    return `📅 **On This Day**\n**${event.year}**: ${cleanOutsideText(event.text)}`;
}

// Adds the extra sections to the end of the daily post. Any that can't be fetched or don't fit
// are left out. To add another, write a function that returns its text and list it here.
async function addDailyExtras(content) {
    const results = await Promise.allSettled([
        getUselessFactSection(),
        getOnThisDaySection()
    ]);

    for (const result of results) {
        if (result.status === 'rejected') {
            console.error('Failed to fetch part of the daily post:', result.reason);
            continue;
        }

        const withSection = `${content}\n\n${result.value}`;

        if (withSection.length > MAX_MESSAGE_LENGTH) {
            console.warn('Part of the daily post was left out because it would be too long.');
            continue;
        }

        content = withSection;
    }

    return content;
}

// Posts the word + quote + extras, or a greeting on holidays
async function postDaily() {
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

        // Japan trip only: same post in Japanese; if it fails to send, the English one posts as normal
        if (isJapanTrip(getLosAngelesNowParts())) {
            try {
                await postJapanTripDaily(generalChannel);
                return;
            } catch (err) {
                console.error('Failed to post the Japan trip message:', err);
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
                content: await addDailyExtras(
                    dailyWordText +
                    `☀️ **Daily Quote**\n${formatQuote(overrideRow)}`
                )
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
            content: await addDailyExtras(
                dailyWordText +
                `☀️ **Daily Quote**\n${formatQuote(row)}`
            )
        });

        await markQuoteUsedInDailyCycle(row.id);
        rememberLastQuote(row);

        console.log(`Daily word and quote posted successfully. Marked quote #${row.id} as used.`);
    } catch (err) {
        console.error('Failed to post daily word/quote:', err);
    }
}

// Looks through everything sent in general since 8 AM today for the bot's own daily post
async function hasPostedToday(channel, now) {
    const secondsSincePost = (now.hour - DAILY_POST_HOUR) * 3600 + now.minute * 60 + now.second;
    const holiday = getHolidayFor(now);

    let after = SnowflakeUtil.generate({
        timestamp: Date.now() - (secondsSincePost + 1) * 1000
    }).toString();

    while (true) {
        const messages = await channel.messages.fetch({ after, limit: 100 });

        const found = messages.some(message =>
            message.author.id === client.user.id &&
            (message.content.startsWith('📚 **Daily Word**') ||
                message.content.startsWith(JAPAN_TRIP_HEADING) || // japanTrip.js
                message.content === holiday?.message)
        );

        if (found) return true;
        if (messages.size < 100) return false;

        // Carry on from the newest message in this batch
        after = [...messages.keys()].reduce((a, b) => (BigInt(a) > BigInt(b) ? a : b));
    }
}

// Runs on startup: if the bot was down at 8 AM, posts now instead of skipping the day.
// If it can't read the channel it does nothing, since a missed post beats a double @everyone.
async function catchUpMissedPost() {
    const now = getLosAngelesNowParts();

    if (now.hour < DAILY_POST_HOUR || now.hour >= CATCH_UP_CUTOFF_HOUR) {
        return;
    }

    try {
        const generalChannel = await fetchGeneralChannel();

        if (await hasPostedToday(generalChannel, now)) {
            return;
        }

        console.log('No daily post found since 8 AM, posting it now.');
        await postDaily();
    } catch (err) {
        console.error('Failed to check for a missed daily post:', err);
    }
}

export async function startDailyPostJob() {
    cron.schedule(DAILY_CRON, postDaily, {
        timezone: APP_TIMEZONE
    });

    await catchUpMissedPost();
}
