import { escapeMarkdown } from 'discord.js';
import fetch from 'node-fetch';
import { SHANWORD_CHANCE } from '../config.js';
import {
    getNextDailyCycleQuote,
    getRandomQuote,
    markQuoteUsedInDailyCycle,
    rememberLastQuote
} from '../data/quotes.js';
import { getNextCycleShanword, markShanwordUsedInCycle } from '../data/shanwords.js';
import { getDailyFact, getDailyWord, getOnThisDayEvent } from '../utils/apis.js';
import { rejectIfNotJacob } from '../utils/security.js';
import { getLosAngelesNowParts } from '../utils/time.js';

// One-time Japan trip: the 8 AM post is in Japanese from 1/8/2027 through 1/24/2027 (LA time).
// To remove it, delete this file and every line that mentions japanTrip in dailyPost.js and
// commands/index.js, plus /testtranslate in deploy-commands.js.
const TRIP_YEAR = 2027;
const TRIP_MONTH = 1;
const TRIP_FIRST_DAY = 8;
const TRIP_LAST_DAY = 24;

// dailyPost.js looks for this to tell whether today's post already went out
export const JAPAN_TRIP_HEADING = '📚 **今日の単語**';

const MAX_MESSAGE_LENGTH = 2000; // Discord's limit
const MAX_TRANSLATE_BYTES = 500; // MyMemory's limit per request

const PARTS_OF_SPEECH = {
    noun: '名詞',
    verb: '動詞',
    adjective: '形容詞',
    adverb: '副詞',
    interjection: '感動詞'
};

export function isJapanTrip({ year, month, day }) {
    return year === TRIP_YEAR && month === TRIP_MONTH && day >= TRIP_FIRST_DAY && day <= TRIP_LAST_DAY;
}

// =========================
// TRANSLATION
// =========================

// Breaks text into pieces that fit, between sentences if possible, then words, then characters
function splitText(text, fits, level = 0) {
    if (fits(text)) return [text];

    const pieces = [
        () => text.split(/(?<=[.!?]\s+|[。！？\n])/),
        () => text.split(/(?<=\s)/),
        () => [...text]
    ][level]();

    const chunks = [];

    for (const piece of pieces) {
        if (chunks.length > 0 && fits(chunks.at(-1) + piece)) {
            chunks[chunks.length - 1] += piece;
        } else {
            chunks.push(...splitText(piece, fits, level + 1));
        }
    }

    return chunks;
}

async function requestTranslation(text) {
    const res = await fetch('https://api.mymemory.translated.net/get', {
        method: 'POST',
        body: new URLSearchParams({ q: text, langpair: 'en|ja' }),
        signal: AbortSignal.timeout(10000)
    });

    if (!res.ok) {
        throw new Error(`MyMemory error: ${res.status}`);
    }

    const data = await res.json();
    const translated = data.responseData?.translatedText?.trim();

    // Errors can come back as a normal response with the error message as the "translation"
    if (Number(data.responseStatus) !== 200 || !translated || translated.startsWith('MYMEMORY WARNING')) {
        throw new Error(`MyMemory error: ${data.responseStatus} ${data.responseDetails || translated}`);
    }

    return translated;
}

// Tries each piece twice. If one still fails, the whole text stays in English.
async function toJapanese(text) {
    try {
        let result = '';

        for (const chunk of splitText(text, piece => Buffer.byteLength(piece) <= MAX_TRANSLATE_BYTES)) {
            if (!chunk.trim()) continue;

            result += await requestTranslation(chunk).catch(() => requestTranslation(chunk));
        }

        return result || text;
    } catch (err) {
        console.error('Translation failed, leaving this part in English:', err);
        return text;
    }
}

// =========================
// MESSAGE
// =========================

async function getWordSection(word, definition, partOfSpeech) {
    const type = partOfSpeech ? ` *(${PARTS_OF_SPEECH[partOfSpeech] ?? partOfSpeech})*` : '';

    return `${JAPAN_TRIP_HEADING}\n**${word}**${type}\n${await toJapanese(definition)}`;
}

async function getApiWordSection() {
    const { word, definition, partOfSpeech } = await getDailyWord();
    return getWordSection(word, definition, partOfSpeech);
}

async function getQuoteSection(quote) {
    return `☀️ **今日の名言**\n**${quote.quoted_person}**:\n「${await toJapanese(quote.quote_text)}」`;
}

async function getFactSection() {
    return `🤓 **無駄な豆知識**\n${escapeMarkdown(await toJapanese(await getDailyFact()))}`;
}

async function getOnThisDaySection() {
    const { month, day } = getLosAngelesNowParts();
    const event = await getOnThisDayEvent(month, day);
    const year = event.year.endsWith(' BC') ? `紀元前${event.year.slice(0, -3)}年` : `${event.year}年`;

    return `📅 **今日は何の日**\n**${year}**: ${escapeMarkdown(await toJapanese(event.text))}`;
}

// Puts the post together as one message, or more if it goes over Discord's limit.
// A fact or event that can't be fetched is left out.
async function buildMessages(wordSection, quote) {
    const [word, quoteText, ...extras] = await Promise.allSettled([
        wordSection,
        getQuoteSection(quote),
        getFactSection(),
        getOnThisDaySection()
    ]);

    if (word.status === 'rejected') {
        console.error('Failed to fetch daily word:', word.reason);
    }

    const sections = [
        word.status === 'fulfilled' ? word.value : `${JAPAN_TRIP_HEADING}\n今日の単語はお休みです。`,
        quoteText.value
    ];

    for (const extra of extras) {
        if (extra.status === 'fulfilled') {
            sections.push(extra.value);
        } else {
            console.error('Failed to fetch part of the daily post:', extra.reason);
        }
    }

    const messages = [];

    for (const section of sections) {
        const combined = messages.length > 0 ? `${messages.at(-1)}\n\n${section}` : section;

        if (combined.length <= MAX_MESSAGE_LENGTH) {
            messages[Math.max(messages.length - 1, 0)] = combined;
        } else {
            messages.push(...splitText(section, piece => piece.length <= MAX_MESSAGE_LENGTH));
        }
    }

    // Translated text should never ping anyone
    return messages.map(content => ({ content, allowedMentions: { parse: [] } }));
}

// The real 8 AM post. Only throws if nothing was sent, so dailyPost.js can safely post in English instead.
export async function postJapanTripDaily(channel) {
    const quote = await getNextDailyCycleQuote();

    if (!quote) {
        throw new Error('No quotes found for the Japan trip post.');
    }

    let shanword = null;

    if (Math.random() < SHANWORD_CHANCE) {
        try {
            shanword = await getNextCycleShanword();
        } catch (err) {
            console.error('Failed to fetch Shanword, using the API word:', err);
        }
    }

    const [first, ...rest] = await buildMessages(
        shanword ? getWordSection(shanword.word, shanword.definition) : getApiWordSection(),
        quote
    );

    await channel.send(first);

    try {
        rememberLastQuote(quote);
        await markQuoteUsedInDailyCycle(quote.id);
        if (shanword) await markShanwordUsedInCycle(shanword.id, shanword.word);

        for (const message of rest) {
            await channel.send(message);
        }

        console.log(`Japan trip post sent using quote #${quote.id}.`);
    } catch (err) {
        console.error('Japan trip post was sent, but a later step failed:', err);
    }
}

// =========================
// /testtranslate
// =========================

// Shows Jacob a sample of the post. Uses a fully random quote and never marks anything as used.
async function testtranslate(interaction) {
    if (await rejectIfNotJacob(interaction)) return;

    await interaction.deferReply({ ephemeral: true });

    const quote = await getRandomQuote();

    if (!quote) {
        await interaction.editReply({ content: 'No quotes found.' });
        return;
    }

    const [first, ...rest] = await buildMessages(getApiWordSection(), quote);

    await interaction.editReply(first);

    for (const message of rest) {
        await interaction.followUp({ ...message, ephemeral: true });
    }
}

export const japanTripCommands = { testtranslate };
