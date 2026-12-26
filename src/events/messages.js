import { BOT_CHANNEL_ID, GENERAL_CHANNEL_ID } from '../config.js';
import { maybeReplyWithDogFact } from '../jobs/dogFacts.js';
import { messageDeletionPenalties } from '../utils/security.js';

// Reactions and message-deletion penalties for normal (non-command) messages
export async function handleMessage(message) {
    try {
        // Ignores bots
        if (message.author.bot) {
            return;
        }

        // Failed the Jacob-only security question: delete everything they post in general/bot
        const penaltyEndsAt = messageDeletionPenalties.get(message.author.id);

        if (penaltyEndsAt !== undefined) {
            if (Date.now() >= penaltyEndsAt) {
                messageDeletionPenalties.delete(message.author.id);
            } else if (
                message.channelId === GENERAL_CHANNEL_ID ||
                message.channelId === BOT_CHANNEL_ID
            ) {
                await message.delete();
                return;
            }
        }

        // Only runs this code in the general channel
        if (message.channelId !== GENERAL_CHANNEL_ID) {
            return;
        }

        // Normalizes the message for case-insensitive checks
        const content = message.content.toLowerCase();

        // @everyone detector
        if (message.mentions.everyone) {
            await message.react('1499476464683323463'); // Reacts with specified emote when @everyone used
            await message.react('1499892336161718430');
            await message.react('1545294906493247579');
        }

        // =========================================
        // Keyword → emoji reaction system
        // =========================================
        const keywordReactions = [
            {
                words: [
                    'fish', 'tilapia', 'tuna', 'salmon',
                    'cod', 'trout', 'bass', 'catfish',
                    'sardine', 'anchovy', 'mackerel',
                    'halibut', 'snapper'
                ],
                emoji: '1499476519028916254'
            },
            {
                words: ['plane', 'airplane', 'jet', 'flight', 'planes', 'daniel'],
                emoji: '1499479493331386470'
            },
            {
                words: ['penis', 'goon', 'gooning', 'pussy', 'dick', 'cock', 'gooner', 'hentai', 'cum',
                    'cumming', 'sex',
                ],
                emoji: '1499518517311963166'
            },
            {
                words: ['67', '6 7', 'six seven', 'sixseven', 'sixty seven', 'brainrot'],
                emoji: '1501600308172689438'
            },
            {
                words: ['thank you'],
                emoji: '1586206405336109136' // thank_you_danny
            },
        ];

        for (const entry of keywordReactions) {
            if (entry.words.some(word => content.includes(word))) {
                await message.react(entry.emoji);
            }
        }

        // Skips notices like joins, boosts and pins
        if (!message.system) {
            await maybeReplyWithDogFact(message);
        }
    } catch (err) {
        console.error('Message handler failed:', err);
    }
}
