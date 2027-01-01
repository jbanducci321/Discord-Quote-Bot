import 'dotenv/config';
import { REST, Routes, SlashCommandBuilder } from 'discord.js';

const commands = [
    new SlashCommandBuilder()
        .setName('addquote')
        .setDescription('Add a new quote')
        .addStringOption(option =>
            option.setName('person')
                .setDescription('Who said the quote')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('quote')
                .setDescription('The quote text')
                .setRequired(true)),

    new SlashCommandBuilder()
        .setName('addshanword')
        .setDescription('Add a new Shannafied word')
        .addStringOption(option =>
            option.setName('word')
                .setDescription('The Shannafied word')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('definition')
                .setDescription('The definition, mentioning Shannyn')
                .setRequired(true)),

    new SlashCommandBuilder()
            .setName('addalaniflavor')
            .setDescription('Add an alani flavor to the tier list')
            .addStringOption(option =>
                option.setName('tier')
                    .setDescription('Tier of the flavor (S, A, B, C, D, F)')
                    .setRequired(true))
            .addStringOption(option =>
                option.setName('flavor')
                    .setDescription('Alani flavor')
                    .setRequired(true)),

    new SlashCommandBuilder()
            .setName('changeflavortier')
            .setDescription('Change an Alani flavor\'s tier')
            .addStringOption(option =>
                option.setName('flavor')
                    .setDescription('Alani flavor')
                    .setRequired(true))
            .addStringOption(option =>
                option.setName('tier')
                    .setDescription('New tier for the flavor')
                    .setRequired(true)),

    new SlashCommandBuilder()
            .setName('deletealaniflavor')
            .setDescription('Deletes an Alani flavor.')
            .addStringOption(option => 
                option.setName('flavor')
                    .setDescription('Alani flavor to be deleted')
                    .setRequired(true)),

    new SlashCommandBuilder()
            .setName('alanitierlist')
            .setDescription('Show the Alani tier list in the general channel or privately in the bot channel')
            .addIntegerOption(option =>
                option.setName('location')
                    .setDescription('Where to show it: 1 = general channel, 2 = bot channel (only you see it)')
                    .setRequired(true)
                    .setMinValue(1)
                    .setMaxValue(2)),

    new SlashCommandBuilder()
        .setName('randomquote')
        .setDescription('Post a random quote in the general channel'),

    new SlashCommandBuilder()
        .setName('quotesbyperson')
        .setDescription('Post a random quote from a specific person in the general channel')
        .addStringOption(option =>
            option.setName('person')
                .setDescription('Person name')
                .setRequired(true)),

    new SlashCommandBuilder()
        .setName('listquotes')
        .setDescription('List saved quotes')
        .addStringOption(option =>
            option.setName('person')
                .setDescription('Optional: filter by person')
                .setRequired(false)),

    new SlashCommandBuilder()
        .setName('stats')
        .setDescription('Show quote statistics'),

    new SlashCommandBuilder()
        .setName('addbirthday')
        .setDescription('Add or update a birthday for a user')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('Whose birthday this is')
                .setRequired(true))
        .addIntegerOption(option =>
            option.setName('month')
                .setDescription('Birth month (1-12)')
                .setRequired(true)
                .setMinValue(1)
                .setMaxValue(12))
        .addIntegerOption(option =>
            option.setName('day')
                .setDescription('Birth day (1-31)')
                .setRequired(true)
                .setMinValue(1)
                .setMaxValue(31)),

    new SlashCommandBuilder()
        .setName('editquote')
        .setDescription('Edit an existing quote')
        .addIntegerOption(option =>
            option.setName('id')
                .setDescription('Quote ID')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('quote')
                .setDescription('New quote text')
                .setRequired(false))
        .addStringOption(option =>
            option.setName('person')
                .setDescription('New person name')
                .setRequired(false)),

    new SlashCommandBuilder()
        .setName('editshanword')
        .setDescription('Edit an existing Shannafied word')
        .addIntegerOption(option =>
            option.setName('id')
                .setDescription('Shanword ID')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('word')
                .setDescription('New word')
                .setRequired(false))
        .addStringOption(option =>
            option.setName('definition')
                .setDescription('New definition')
                .setRequired(false)),

    new SlashCommandBuilder()
        .setName('deletequote')
        .setDescription('Delete a quote by ID')
        .addIntegerOption(option =>
            option.setName('id')
                .setDescription('Quote ID')
                .setRequired(true)),

    new SlashCommandBuilder()
        .setName('everyonequote')
        .setDescription('Ping everyone in general with a random quote'),

    new SlashCommandBuilder()
    .setName('annoydaniel')
    .setDescription('Send Daniel a nice DM'),

    new SlashCommandBuilder()
        .setName('purebrainrot')
        .setDescription('Use at your own risk'),

    new SlashCommandBuilder()
        .setName('setreminder')
        .setDescription('Set a reminder that DMs you until you stop it')
        .addIntegerOption(option =>
            option.setName('month')
                .setDescription('Month number (1-12)')
                .setRequired(true)
                .setMinValue(1)
                .setMaxValue(12))
        .addIntegerOption(option =>
            option.setName('day')
                .setDescription('Day of month')
                .setRequired(true)
                .setMinValue(1)
                .setMaxValue(31))
        .addIntegerOption(option =>
            option.setName('hour')
                .setDescription('Hour in 24-hour time, LA time zone')
                .setRequired(true)
                .setMinValue(0)
                .setMaxValue(23))
        .addIntegerOption(option =>
            option.setName('minute')
                .setDescription('Minute')
                .setRequired(true)
                .setMinValue(0)
                .setMaxValue(59))
        .addStringOption(option =>
            option.setName('message')
                .setDescription('Reminder message')
                .setRequired(true)),

    new SlashCommandBuilder()
        .setName('stopreminder')
        .setDescription('Stop your currently active reminder spam'),

    new SlashCommandBuilder()
        .setName('playthehits')
        .setDescription('Play the hits'),
    
    new SlashCommandBuilder()
        .setName('joke')
        .setDescription('Post a random joke'),

    new SlashCommandBuilder()
        .setName('backup')
        .setDescription('DM Jacob a backup of the quote bot tables. Can only be used by Jacob.'),

    new SlashCommandBuilder()
        .setName('deletebotmessage')
        .setDescription('Delete the bot’s messages in bot channel'),
    
    new SlashCommandBuilder()
        .setName('quotebyid')
        .setDescription('Post a specific quote by its ID in the general channel')
        .addIntegerOption(option =>
            option.setName('id')
                .setDescription('Quote ID')
                .setRequired(true)),

    new SlashCommandBuilder()
        .setName('lodgecomplaint')
        .setDescription('Lodge a complaint')
        .addStringOption(option =>
            option.setName('complaint')
                .setDescription('Your complaint')
                .setRequired(true)),

    new SlashCommandBuilder()
        .setName('bjsolo')
        .setDescription('Play a solo game of blackjack against the bot'),

    // Temporary, for the Japan trip (src/jobs/japanTrip.js). Hidden from everyone but server admins.
    new SlashCommandBuilder()
        .setName('testtranslate')
        .setDescription('Can only be used by Jacob.')
        .setDefaultMemberPermissions(0),

].map(command => command.toJSON());

const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

try {
    console.log('Registering slash commands...');
    await rest.put(
        Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
        { body: commands }
    );
    console.log('Slash commands registered successfully.');
} catch (error) {
    console.error(error);
}