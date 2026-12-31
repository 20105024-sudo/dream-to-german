# Deutsch mit Beton

A free website for learning German from A1 to C2: story lessons, sound, grammar in English and Bangla, spaced repetition, listening, speaking and writing. Beton is the cat.

- Static site, no build step for the code. `js/app.js` holds the pages, `js/quiz.js` the exercise types, `js/srs.js` the FSRS-6 scheduler, `js/store.js` accounts and sync.
- `content/`, `art/` and `audio/` are generated: `python3 tools/build.py COURSE_FOLDER --audio tools/say.py`. The script also checks the lessons for mistakes.
- `tools/say.py` records sentences with Piper voices (Thorsten and Kerstin, CC0; Karlsson and Ramona from the M-AILABS dataset).
- Accounts and progress live in Supabase. The schema is kept in that project's migrations and sign-up runs in its `account` edge function. Row level security lets each person read only their own rows. The key in `js/store.js` is the public browser key.
- Fonts: Gidole, Source Sans 3 and Anek Bangla, all under the SIL Open Font License (see `fonts/`).
- Try it locally: `python3 -m http.server`, then open `http://localhost:8000`.
