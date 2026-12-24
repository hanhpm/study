# Study

A side project: a study website that plays like a game. Each day has three boxes (Statistics, IELTS, French). Finish all three and the streak grows by one.

**Live site: https://hanhpm.github.io/study/**

Plain HTML, CSS and JavaScript. No framework, no build dependencies, no server, no account. The interface is in Vietnamese, and the Statistics part is in English.

## What is inside

| Page | Content |
|---|---|
| **Today** | The three boxes of the day, streak, points, notes, and a short version for tired days |
| **Statistics** | 14 practice sessions and 8 video pages, in small steps, with the maths explained from zero |
| **IELTS** | A map of 30 levels, each with listening, speaking, reading and writing; more than 8,600 words from A1 to C2; grammar; original Writing and Speaking tasks |
| **French** | A map of 66 levels from A1 to B1, verb conjugation, and 6 original practice tests in the style of DELF |
| **Profile** | Streak, total points, a chart of this week against last week, finished and unfinished work, backup |

Wrong answers come back at the end of a level until they are right. Words and grammar return after 1, 3, 7, 14, 30, 60 and 120 days.

## How progress is stored

Everything stays in the browser. `assets/store.js` is the only module that defines the records and how they are read, checked and merged.

| Record (`localStorage`) | Holds |
|---|---|
| `destination-v1`, `francais-v1` | One language site: answers per day, words with their next review date, finished levels, the place in the current level, history |
| `study-today-v1` | The daily game: finished boxes, notes, and the frozen result of each past day |
| `stats-lesson-N`, `stats-video-N` | `1` when finished; `stats-lesson-N-at` is the place in an unfinished session |
| `destination-drafts`, `francais-drafts` | Texts that are not handed in yet |

Finished work is stored. Unfinished work is not: it is the list of levels minus the finished ones, so adding levels never needs a migration.

- **Two tabs.** Before a page saves, it checks whether another tab has saved since, and merges that work instead of writing over it.
- **Merge, never replace.** Words keep the most recent review, levels keep the most stars, and history is joined. Opening a backup file uses the same merge and can be undone.
- **Past days are frozen.** A new daily goal or new rules cannot change an old streak.
- **Damaged records.** A record that cannot be read is set aside, and the last daily copy comes back.
- **Daily copies.** The first visit of each day copies all records to IndexedDB. The last 7 copies are kept.
- **Size.** In a simulation of daily study, one language site reaches about 0.6 million characters after a year, and one save takes about 6 ms.

There is no sync between devices. To move, save a file on the Profile page and merge it on the other device. Clearing the browser data removes the progress and the daily copies, so keep a file now and then.

## Security

- Nothing to steal on a server: no accounts, cookies, API keys or tokens.
- Every page has a Content Security Policy. Only this site's own scripts run, pages cannot send data out (`connect-src 'none'`), and workers and WebAssembly are off, which is what browser coin miners need.
- No third-party libraries, CDN, ads or tracking.
- A backup file is treated as untrusted: unknown records are dropped, known ones are checked, and characters that could become HTML are replaced.
- `.gitignore` blocks everything except `docs/`, `tools/` and this file. Books, test papers and private notes are not in this repository.

## Development

`docs/` is generated, so do not edit it by hand. The sources live on the author's computer together with the study material, which is why only the built site is here.

```sh
git config core.hooksPath tools/hooks   # once: run the checks before every commit
node tools/build_site.mjs               # rebuild docs/ (needs the sources)
node tools/test_store.mjs               # storage, merge and backup tests
node tools/check_site.mjs               # looks for books, secrets, private paths, foreign code, broken links
```

GitHub Pages serves the `docs/` folder of `main`.

## Sources and licences

- English words: [CEFR-J Vocabulary Profile](https://github.com/openlanguageprofiles/olp-en-cefrj) (Yukio Tono, TUFS), Octanove Vocabulary Profile C1/C2 (CC BY-SA 4.0), WordNet 3.0 (Princeton University), [ipa-dict](https://github.com/open-dict-data/ipa-dict) (MIT).
- French words: [Lexique 3.83](http://www.lexique.org) (CC BY-SA), ipa-dict (MIT).
- Vietnamese meanings: Vietnamese Wiktionary through [kaikki.org](https://kaikki.org/viwiktionary/) (CC BY-SA). Example sentences: [Tatoeba](https://tatoeba.org) (CC BY 2.0 FR), each with a link and its author.
- Audio: synthetic voices from [Piper](https://github.com/rhasspy/piper) (siwis, upmc, cori, joe).
- Exercises, practice tests and explanations are original. They are not official IELTS or DELF material. The word data in `docs/` keeps the CC BY-SA licence of its sources.
