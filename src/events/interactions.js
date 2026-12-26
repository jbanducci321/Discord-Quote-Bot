import { requireBotChannel } from '../utils/discord.js';
import { commands } from '../commands/index.js';

// Runs the matching command from commands/index.js for every slash command
export async function handleInteraction(interaction) {
    if (!interaction.isChatInputCommand()) return;

    if (!(await requireBotChannel(interaction))) return;

    const { commandName } = interaction;
    const command = commands[commandName];

    if (!command) {
        console.warn(`No handler found for /${commandName}. Is it in src/commands?`);
        return;
    }

    try {
        await command(interaction);
    } catch (err) {
        console.error(err);

        if (interaction.replied || interaction.deferred) {
            await interaction.followUp({
                content: 'Something went wrong while processing that command.',
                ephemeral: true
            });
        } else {
            await interaction.reply({
                content: 'Something went wrong while processing that command.',
                ephemeral: true
            });
        }
    }
}
