import { ChannelType } from 'discord.js';
import { BOT_CHANNEL_ID, MY_FRIEND_NEIL } from '../config.js';
import { client } from '../client.js';
import { toggleNeilPings } from '../jobs/neilPings.js';

async function deletebotmessage(interaction) {
    try {
        const botChannel = await client.channels.fetch(BOT_CHANNEL_ID);

        if (!botChannel || botChannel.type !== ChannelType.GuildText) {
            await interaction.reply({
                content: 'Bot channel not found.',
                ephemeral: true
            });
            return;
        }

        await interaction.deferReply({ ephemeral: true });

        let deletedCount = 0;

        while (true) {
            const messages = await botChannel.messages.fetch({ limit: 100 });

            // Only bot messages
            const botMessages = messages.filter(msg =>
                msg.author.id === client.user.id
            );

            if (botMessages.size === 0) break;

            const recentMessages = botMessages.filter(msg =>
                Date.now() - msg.createdTimestamp < 14 * 24 * 60 * 60 * 1000
            );

            const oldMessages = botMessages.filter(msg =>
                Date.now() - msg.createdTimestamp >= 14 * 24 * 60 * 60 * 1000
            );

            // Bulk delete recent messages
            if (recentMessages.size > 0) {
                const deleted = await botChannel.bulkDelete(recentMessages, true);
                deletedCount += deleted.size;
            }

            // Delete old messages one by one
            for (const msg of oldMessages.values()) {
                try {
                    await msg.delete();
                    deletedCount++;
                } catch (err) {
                    console.error('Failed to delete old message:', err);
                }
            }

            // If less than 100 messages fetched, we reached the end
            if (messages.size < 100) break;
        }

        await interaction.editReply({
            content: `🧹 Deleted ${deletedCount} bot messages in the bot channel.`
        });

    } catch (err) {
        console.error('deletebotmessage failed:', err);

        if (interaction.deferred || interaction.replied) {
            await interaction.editReply({
                content: 'Failed to clean bot messages.'
            });
        } else {
            await interaction.reply({
                content: 'Failed to clean bot messages.',
                ephemeral: true
            });
        }
    }
}

async function myfriendneil(interaction) {
    if (interaction.user.id === MY_FRIEND_NEIL) {
        await interaction.reply({
            content: '❌ You cannot toggle this yourself, Neil.',
            ephemeral: true
        });
        return;
    }

    const neilPingsEnabled = toggleNeilPings();

    await interaction.reply({
        content: neilPingsEnabled
            ? '🔔 Neil\'s class pings in this server are now **ON**.'
            : '🔕 Neil\'s class pings in this server are now **OFF**.',
        ephemeral: true
    });
}

export const adminCommands = {
    deletebotmessage,
    myfriendneil
};
