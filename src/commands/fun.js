import { GENERAL_CHANNEL_ID, DANIEL_USER_ID } from '../config.js';
import { client } from '../client.js';
import { getRandomJoke, getInsult } from '../utils/apis.js';
import { fetchGeneralChannel, getServerMemberIds } from '../utils/discord.js';

async function joke(interaction) {
    try {
        const joke = await getRandomJoke('Any');
        const generalChannel = await fetchGeneralChannel();

        await generalChannel.send({
            content: `**Random Joke**\n${joke}`
        });

        await interaction.reply({
            content: `Posted a random joke in <#${GENERAL_CHANNEL_ID}>.`,
            ephemeral: true
        });
    } catch (err) {
        console.error('joke command failed:', err);

        await interaction.reply({
            content: 'Could not fetch a joke right now.',
            ephemeral: true
        });
    }
}

async function annoydaniel(interaction) {
    try {
        const user = await client.users.fetch(DANIEL_USER_ID);

        const candidateIds = getServerMemberIds().filter(
            id => id !== DANIEL_USER_ID && id !== client.user.id
        );
        const randomSenderId = candidateIds.length > 0
            ? candidateIds[Math.floor(Math.random() * candidateIds.length)]
            : interaction.user.id;

        const senderMention = `<@${randomSenderId}>`;

        let taunt;

        try {
            taunt = await getInsult('Daniel');
        } catch (err) {
            console.error('Failed to fetch insult, falling back to default taunt:', err);
            taunt = 'You suck, Daniel.';
        }

        await user.send(`${taunt} -from ${senderMention}`);

        await interaction.reply({
            content: `✅ DM sent successfully, from ${senderMention}.`,
            ephemeral: true
        });

    } catch (err) {
        console.error('DM failed:', err);

        await interaction.reply({
            content: '❌ Failed to send DM. Check console.',
            ephemeral: true
        });
    }
}

async function purebrainrot(interaction) {
    let count = 0;
    try {
        const user = interaction.user;

        await interaction.reply({
            content: 'Prepare for pure brainrot',
            ephemeral: true
        });

        console.log('Starting pure brainrot');

    const totalMessages = 67;
    const totalDuration = 60000; // 60 seconds
    const startTime = Date.now();

    

    const sendNext = async () => {
        if (count >= totalMessages) {
            console.log('Finished pure brainrot spam.');
            console.log(`Total sent DMs: ${count}`);
            return;
        }

        try {
            await user.send('67');
            count++;
            // console.log(`Sent DM #${count}`);
        } catch (err) {
            console.error('Failed to send DM:', err);
        }

        // Calculate when the NEXT message should be sent
        const nextTargetTime = startTime + ((count + 1) * totalDuration / totalMessages);
        const delay = nextTargetTime - Date.now();

        setTimeout(sendNext, Math.max(0, delay));
    };

    // Start immediately
    sendNext();
    } catch (err) {
        console.error('purebrainrot command failed:', err);

        if (interaction.replied || interaction.deferred) {
            await interaction.followUp({
                content: 'Failed to start DM spam.',
                ephemeral: true
            });
        } else {
            await interaction.reply({
                content: 'Failed to start DM spam.',
                ephemeral: true
            });
        }
    }
}

async function lodgecomplaint(interaction) {
    const complaint = interaction.options.getString('complaint');

    console.log(`${interaction.user.username} lodged a complaint: "${complaint}"`);

    await interaction.reply({
        content: '✅ Your complaint has been lodged.',
        ephemeral: true
    });

    await new Promise(resolve => setTimeout(resolve, 5000));

    try {
        const user = await client.users.fetch(interaction.user.id);

        await user.send('Pussy');
    } catch (err) {
        console.error('lodgecomplaint DM failed:', err);
    }
}

export const funCommands = {
    joke,
    annoydaniel,
    purebrainrot,
    lodgecomplaint
};
