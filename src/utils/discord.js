import { ChannelType } from 'discord.js';
import { BOT_CHANNEL_ID, GENERAL_CHANNEL_ID, GUILD_ID } from '../config.js';
import { client } from '../client.js';

// Every server member's ID, cached in memory on startup (see events/ready.js).
// Empty until that fetch completes.
let serverMemberIds = [];

export async function fetchGeneralChannel() {
    const channel = await client.channels.fetch(GENERAL_CHANNEL_ID);

    if (!channel || channel.type !== ChannelType.GuildText) {
        throw new Error('GENERAL_CHANNEL_ID is invalid or not a text channel.');
    }

    return channel;
}

export async function requireBotChannel(interaction) {
    if (interaction.channelId === BOT_CHANNEL_ID) {
        return true;
    }

    await interaction.reply({
        content: `Please use bot commands in <#${BOT_CHANNEL_ID}>.`,
        ephemeral: true
    });

    return false;
}

export async function cacheServerMemberIds() {
    const guild = await client.guilds.fetch(GUILD_ID);
    const members = await guild.members.fetch();

    serverMemberIds = [...members.keys()];

    console.log(`Cached ${serverMemberIds.length} server member IDs.`);
}

export function getServerMemberIds() {
    return serverMemberIds;
}
