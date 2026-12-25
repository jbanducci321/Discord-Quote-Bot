import cron from 'node-cron';
import { APP_TIMEZONE, MY_FRIEND_NEIL } from '../config.js';
import { fetchGeneralChannel } from '../utils/discord.js';

// Toggled in memory by /myfriendneil; resets to false (off) on every bot restart
let neilPingsEnabled = false;

// Same classes Neil has, firing 10 minutes before each one — used for the general channel ping
//Every Tuesday, Thursday at 3:50 PM LA time
const NEIL_LOGIC_PING_CRON = '50 15 * * 2,4'

//Every Tuesday, Thursday at 1:50 PM LA time
const NEIL_DATA_SCIENCE_PING_CRON = '50 13 * * 2,4'

//Every Wednesday, Friday at 11:50 AM LA time
const NEIL_CAPSTONE_PING_CRON = '50 11 * * 3,5'

//Every Friday at 9:50 AM LA time
const NEIL_SERVICE_LEARNING_PING_CRON = '50 9 * * 5'

// Flips the pings on/off and returns the new state
export function toggleNeilPings() {
    neilPingsEnabled = !neilPingsEnabled;
    return neilPingsEnabled;
}

async function pingNeilInGeneral(message, cronName) {
    try {
        if (!MY_FRIEND_NEIL) {
            throw new Error('MY_FRIEND_NEIL is missing from environment variables');
        }

        if (!neilPingsEnabled) {
            return;
        }

        const generalChannel = await fetchGeneralChannel();

        await generalChannel.send({
            content: `<@${MY_FRIEND_NEIL}> ${message}`
        })
    } catch (err) {
        console.error(`${cronName} failed:`, err);
    }
}

// General channel pings, 10 minutes before each class
export function startNeilPingJobs() {
    cron.schedule(NEIL_LOGIC_PING_CRON, () => pingNeilInGeneral(
        'you have CST329 - Reasoning with Logic in 10 minutes, at 4:00 PM in BIT222!',
        'NEIL_LOGIC_PING_CRON'
    ), {
        timezone: APP_TIMEZONE
    });

    cron.schedule(NEIL_DATA_SCIENCE_PING_CRON, () => pingNeilInGeneral(
        'you have CST383 - Introduction to Data Science in 10 minutes, at 2:00 PM in BIT110!',
        'NEIL_DATA_SCIENCE_PING_CRON'
    ), {
        timezone: APP_TIMEZONE
    });

    cron.schedule(NEIL_CAPSTONE_PING_CRON, () => pingNeilInGeneral(
        'you have CST499 - Computer Science Capstone in 10 minutes, at 12:00 PM in BIT110!',
        'NEIL_CAPSTONE_PING_CRON'
    ), {
        timezone: APP_TIMEZONE
    });

    cron.schedule(NEIL_SERVICE_LEARNING_PING_CRON, () => pingNeilInGeneral(
        'you have CST462S - Race, Gender, Class in the Digital World in 10 minutes, at 10:00 AM in BIT224!',
        'NEIL_SERVICE_LEARNING_PING_CRON'
    ), {
        timezone: APP_TIMEZONE
    });
}
