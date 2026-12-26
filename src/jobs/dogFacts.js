import cron from 'node-cron';
import { escapeMarkdown } from 'discord.js';
import {
    APP_TIMEZONE,
    DOG_FACT_DEFAULT_CHANCE,
    DOG_FACT_MAX_CHANCE,
    DOG_VIEWS_DIVISOR
} from '../config.js';
import { getDogFact, getDogPageViews } from '../utils/apis.js';

// Wikipedia adds one new count a day. Checking every 6 hours picks it up and retries failed checks.
const DOG_ODDS_CRON = '0 */6 * * *';

let dogFactChance = DOG_FACT_DEFAULT_CHANCE;

async function updateDogFactChance() {
    try {
        const views = await getDogPageViews();
        dogFactChance = Math.min(views / DOG_VIEWS_DIVISOR, DOG_FACT_MAX_CHANCE);

        console.log(`Dog fact odds: ${(dogFactChance * 100).toFixed(3)}% (${views} Wikipedia views).`);
    } catch (err) {
        // Keeps the last odds
        console.error('Failed to update dog fact odds:', err);
    }
}

export function startDogOddsJob() {
    cron.schedule(DOG_ODDS_CRON, updateDogFactChance, { timezone: APP_TIMEZONE });
    updateDogFactChance();
}

// Very rarely replies to a message with a dog fact, with no explanation and no ping
export async function maybeReplyWithDogFact(message) {
    if (Math.random() >= dogFactChance) {
        return;
    }

    try {
        const fact = await getDogFact();

        await message.reply({
            content: escapeMarkdown(fact),
            allowedMentions: { parse: [], repliedUser: false }
        });
    } catch (err) {
        console.error('Failed to send a dog fact:', err);
    }
}
