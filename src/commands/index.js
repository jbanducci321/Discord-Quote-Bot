import { quoteCommands } from './quotes.js';
import { shanwordCommands } from './shanwords.js';
import { alaniCommands } from './alani.js';
import { birthdayCommands } from './birthdays.js';
import { reminderCommands } from './reminders.js';
import { blackjackCommands } from './blackjack.js';
import { funCommands } from './fun.js';
import { adminCommands } from './admin.js';
import { japanTripCommands } from '../jobs/japanTrip.js';

// Every slash command, keyed by its name. To add one: write its function in the file it fits
// best (or a new file here), add it to that file's exported list, and define it in deploy-commands.js.
export const commands = {
    ...quoteCommands,
    ...shanwordCommands,
    ...alaniCommands,
    ...birthdayCommands,
    ...reminderCommands,
    ...blackjackCommands,
    ...funCommands,
    ...adminCommands,
    ...japanTripCommands
};
