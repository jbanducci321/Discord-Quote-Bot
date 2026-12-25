import pool from '../../db.js';
import { GENERAL_CHANNEL_ID } from '../config.js';
import { rejectIfNotJacob } from '../utils/security.js';

async function alanitierlist(interaction) {
    await interaction.deferReply({ ephemeral: true });

    if (!interaction.guild) {
        await interaction.editReply('This command can only be used in a server.');
        return;
    }

    // 1 = post in the general channel, 2 = show privately here in the bot channel
    const location = interaction.options.getInteger('location');
    const postToGeneral = location === 1;

    let generalChannel = null;

    if (postToGeneral) {
        generalChannel = await interaction.guild.channels.fetch(
            GENERAL_CHANNEL_ID
        );

        if (
            !generalChannel ||
            !generalChannel.isTextBased() ||
            generalChannel.guildId !== interaction.guildId
        ) {
            await interaction.editReply(
                'The configured general channel could not be found in this server.'
            );
            return;
        }
    }

    const [rows] = await pool.query(`
        SELECT tier, flavor
        FROM quote_bot_alani_tier_list
        ORDER BY flavorId ASC
    `);

    if (rows.length === 0) {
        await interaction.editReply('The Alani flavor tier list is empty.');
        return;
    }

    const tierOrder = ['S', 'A', 'B', 'C', 'D', 'F'];

    const groupedTiers = new Map();

    for (const row of rows) {
        const tier = row.tier.trim();

        if (!groupedTiers.has(tier)) {
            groupedTiers.set(tier, []);
        }

        groupedTiers.get(tier).push(row.flavor);
    }

    const sortedTiers = [...groupedTiers.entries()].sort(([tierA], [tierB]) => {
        const indexA = tierOrder.indexOf(tierA);
        const indexB = tierOrder.indexOf(tierB);

        return (
            (indexA === -1 ? Number.MAX_SAFE_INTEGER : indexA) -
            (indexB === -1 ? Number.MAX_SAFE_INTEGER : indexB)
        );
    });

    const lines = ['**Alani Flavor Tier List**', ''];

    for (const [tier, flavors] of sortedTiers) {
        lines.push(`**${tier} Tier**`);
        lines.push(...flavors.map(flavor => `• ${flavor}`));
        lines.push('');
    }

    const messages = [];
    let currentMessage = '';

    for (const line of lines) {
        if ((currentMessage + line + '\n').length > 2000) {
            messages.push(currentMessage);
            currentMessage = '';
        }

        currentMessage += `${line}\n`;
    }

    if (currentMessage.trim()) {
        messages.push(currentMessage);
    }

    if (postToGeneral) {
        for (const message of messages) {
            await generalChannel.send(message);
        }

        await interaction.editReply(
            `Tier list posted in <#${GENERAL_CHANNEL_ID}>.`
        );
    } else {
        await interaction.editReply(messages[0]);

        for (const message of messages.slice(1)) {
            await interaction.followUp({ content: message, ephemeral: true });
        }
    }
}

async function addalaniflavor(interaction) {
    if (await rejectIfNotJacob(interaction)) return;

    const tier = interaction.options.getString('tier').trim();
    const flavor = interaction.options.getString('flavor').trim();

    const [duplicateRows] = await pool.query(
        `
        SELECT *
        FROM quote_bot_alani_tier_list
        WHERE LOWER(TRIM(flavor)) = LOWER(TRIM(?))
        LIMIT 1
        `,
        [flavor]
    )

    if (duplicateRows.length > 0) {
        const existing = duplicateRows[0];

        await interaction.reply({
            content:
                `That flavor already exists with ID **#${existing.flavorId}**.\n` +
                `**${tier}**: ${flavor}`,
            ephemeral: true
        });
        return
    }

    const sql = `
        INSERT INTO quote_bot_alani_tier_list
        (tier, flavor)
        VALUES (?, ?)
    `;

    const sqlParams = [
        tier,
        flavor
    ];

    const [result] = await pool.query(sql, sqlParams);

    await interaction.reply({
        content:
            `Alani flavor added with ID **${result.insertId}**.\n` +
            `**${tier}**: ${flavor}`,
        ephemeral: true
    })
}

async function changeflavortier(interaction) {
    if (await rejectIfNotJacob(interaction)) return;

    const flavor = interaction.options.getString('flavor').trim();
    const tier = interaction.options.getString('tier').trim();

    const [rows] = await pool.query(
        `
        SELECT flavorId, flavor, tier
        FROM quote_bot_alani_tier_list
        WHERE LOWER(TRIM(flavor)) = LOWER(TRIM(?))
        LIMIT 1
        `,
        [flavor]
    );

    if (rows.length === 0) {
        await interaction.reply({
            content: `No flavor named **${flavor}** was found.`,
            ephemeral: true
        });
        return;
    }

    const existingFlavor = rows[0];

    await pool.query(
        `
        UPDATE quote_bot_alani_tier_list
        SET tier = ?
        WHERE flavorId = ?
        `,
        [tier, existingFlavor.flavorId]
    );

    await interaction.reply({
        content:
            `Updated **${existingFlavor.flavor}** from tier ` +
            `**${existingFlavor.tier}** to **${tier}**.`,
        ephemeral: true
    });
}

async function deletealaniflavor(interaction) {
    if (await rejectIfNotJacob(interaction)) return;

    const flavor = interaction.options.getString('flavor').trim();

    const [rows] = await pool.query(
        `
        SELECT flavorId, flavor, tier
        FROM quote_bot_alani_tier_list
        WHERE LOWER(TRIM(flavor)) = LOWER(TRIM(?))
        LIMIT 1
        `,
        [flavor]
    );

    if (rows.length === 0) {
        await interaction.reply({
            content: `No flavor named **${flavor}** was found.`,
            ephemeral: true
        });
        return;
    }

    const existingFlavor = rows[0];

    await pool.query(
        `
        DELETE FROM quote_bot_alani_tier_list
        WHERE flavorId = ?
        `,
        [existingFlavor.flavorId]
    );

    await interaction.reply({
        content:
            `Deleted **${existingFlavor.flavor}** ` +
            `from tier **${existingFlavor.tier}**.`,
        ephemeral: true
    });
}

export const alaniCommands = {
    alanitierlist,
    addalaniflavor,
    changeflavortier,
    deletealaniflavor
};
