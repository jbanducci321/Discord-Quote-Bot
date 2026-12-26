import 'dotenv/config';
import { Events } from 'discord.js';
import { client } from './src/client.js';
import { handleInteraction } from './src/events/interactions.js';
import { handleMessage } from './src/events/messages.js';
import { handleReady } from './src/events/ready.js';

client.once(Events.ClientReady, handleReady);
client.on(Events.InteractionCreate, handleInteraction);
client.on(Events.MessageCreate, handleMessage);

client.login(process.env.DISCORD_TOKEN);
