import { Client, GatewayIntentBits } from 'discord.js';

// The one Discord client. Import it from here anywhere the bot needs to reach Discord.
export const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers
    ]
});
