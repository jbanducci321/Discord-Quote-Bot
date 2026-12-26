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
