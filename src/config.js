import 'dotenv/config';

// Settings shared across the bot. Secrets and IDs come from .env.

export const BOT_CHANNEL_ID = process.env.BOT_CHANNEL_ID;
export const GENERAL_CHANNEL_ID = process.env.GENERAL_CHANNEL_ID;
export const GUILD_ID = process.env.GUILD_ID;
export const APP_TIMEZONE = 'America/Los_Angeles';

export const DANIEL_USER_ID = process.env.DANIEL_DISCORD_ID;
export const MY_FRIEND_NEIL = process.env.NEIL_DISCORD_ID;
export const JACOB_USER_ID = process.env.JACOB_USER_ID;

// Blackjack hit draws are rigged against this one user only — everyone else plays fair odds
export const RIG_BUST_CHANCE = 0.8;

// Chance (0-1) that the daily word is a Shannafied word instead of the real Wordnik word of the day
export const SHANWORD_CHANCE = 0.67;
