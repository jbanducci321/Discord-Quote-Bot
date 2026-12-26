import { ChannelType } from 'discord.js';
import { BOT_CHANNEL_ID } from '../config.js';
import { client } from '../client.js';
import { sendBackupToJacob } from '../jobs/backups.js';
import { rejectIfNotJacob } from '../utils/security.js';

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

async function backup(interaction) {
    if (await rejectIfNotJacob(interaction)) return;

    await interaction.deferReply({ ephemeral: true });

    try {
        await sendBackupToJacob();
        await interaction.editReply('💾 Backup sent, check your DMs.');
    } catch (err) {
        console.error('Backup command failed:', err);
        await interaction.editReply('❌ Backup failed. Make sure your DMs are open, then check the console.');
    }
}

export const adminCommands = {
    backup,
    deletebotmessage
};
