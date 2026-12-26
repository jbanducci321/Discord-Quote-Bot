import fetch from 'node-fetch';

export async function getDailyWord() {
    if (!process.env.WORDNIK_API_KEY) {
        throw new Error('WORDNIK_API_KEY missing');
    }

    const res = await fetch('https://api.wordnik.com/v4/words.json/wordOfTheDay', {
        headers: {
            api_key: process.env.WORDNIK_API_KEY
        }
    });

    if (!res.ok) {
        throw new Error(`Wordnik error: ${res.status}`);
    }

    const data = await res.json();

    const defObj = data.definitions?.[0];

    return {
        word: data.word,
        definition: defObj?.text || 'No definition found.',
        partOfSpeech: defObj?.partOfSpeech || 'unknown'
    };
}

// Today's useless fact. Gives up after 10 seconds so a slow API can't hold up the daily post.
export async function getDailyFact() {
    const res = await fetch('https://uselessfacts.jsph.pl/api/v2/facts/today?language=en', {
        signal: AbortSignal.timeout(10000)
    });

    if (!res.ok) {
        throw new Error(`Useless Facts API error: ${res.status}`);
    }

    const data = await res.json();
    const fact = data.text?.trim();

    if (!fact) {
        throw new Error('Useless Facts API returned no fact.');
    }

    return fact;
}

// A random notable event from this month/day in history, picked from Wikipedia's curated list.
// Gives up after 10 seconds, same as the useless fact.
export async function getOnThisDayEvent(month, day) {
    const date = `${String(month).padStart(2, '0')}/${String(day).padStart(2, '0')}`;

    const res = await fetch(`https://en.wikipedia.org/api/rest_v1/feed/onthisday/selected/${date}`, {
        headers: { 'User-Agent': 'discord-bot/1.0' }, // Wikipedia asks for one
        signal: AbortSignal.timeout(10000)
    });

    if (!res.ok) {
        throw new Error(`Wikipedia API error: ${res.status}`);
    }

    const data = await res.json();
    const events = (data.selected ?? []).filter(event => event.text && event.year != null);

    if (events.length === 0) {
        throw new Error(`Wikipedia returned no events for ${date}.`);
    }

    const event = events[Math.floor(Math.random() * events.length)];

    return {
        year: event.year < 0 ? `${-event.year} BC` : `${event.year}`,
        // Drops notes about Wikipedia's own images, like "(pictured)" or "(painting shown)"
        text: event.text
            .replace(/\s*\([^()]*\b(?:pictured|shown|depicted)\b[^()]*\)/gi, '')
            .replace(/\s+/g, ' ')
            .trim()
    };
}

// Readers of Wikipedia's "Dog" page on the latest day it has a count for (usually 1-2 days ago)
export async function getDogPageViews() {
    const toWikiDate = date => date.toISOString().slice(0, 10).replaceAll('-', '');
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const res = await fetch(
        'https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user/Dog/daily/' +
        `${toWikiDate(weekAgo)}/${toWikiDate(now)}`,
        {
            headers: { 'User-Agent': 'discord-bot/1.0' }, // Wikipedia asks for one
            signal: AbortSignal.timeout(10000)
        }
    );

    if (!res.ok) {
        throw new Error(`Wikipedia page views error: ${res.status}`);
    }

    const data = await res.json();
    const views = data.items?.at(-1)?.views;

    if (!Number.isFinite(views)) {
        throw new Error('Wikipedia returned no view count.');
    }

    return views;
}

async function fetchDogFact(url, pickFact) {
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) });

    if (!res.ok) {
        throw new Error(`Dog fact API error: ${res.status}`);
    }

    const fact = pickFact(await res.json())?.trim();

    if (!fact) {
        throw new Error('Dog fact API returned no fact.');
    }

    return fact;
}

// A random dog fact, from a second site if the first one is down
export async function getDogFact() {
    try {
        return await fetchDogFact(
            'https://dogapi.dog/api/v2/facts?limit=1',
            data => data.data?.[0]?.attributes?.body
        );
    } catch (err) {
        console.warn('Main dog fact API failed, trying the backup:', err);

        return fetchDogFact('https://dog-api.kinduff.com/api/facts', data => data.facts?.[0]);
    }
}

export async function getRandomJoke(category = 'Any') {
    const url =
        `https://v2.jokeapi.dev/joke/${category}`;
  // +
  //       `?safe-mode&blacklistFlags=nsfw,religious,political,racist,sexist,explicit`;

    const res = await fetch(url);

    if (!res.ok) {
        throw new Error(`JokeAPI error: ${res.status}`);
    }

    const data = await res.json();

    if (data.error) {
        throw new Error(data.message || 'JokeAPI returned an error.');
    }

    if (data.type === 'single') {
        return data.joke;
    }

    if (data.type === 'twopart') {
        return `${data.setup}\n${data.delivery}`;
    }

    return 'No joke found.';
}

export async function getInsult(who) {
    const res = await fetch(`https://insult.mattbas.org/api/en/insult.json?who=${encodeURIComponent(who)}`);

    if (!res.ok) {
        throw new Error(`Insult API error: ${res.status}`);
    }

    const data = await res.json();
    return data.insult;
}
