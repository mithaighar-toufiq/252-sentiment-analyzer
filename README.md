# 252 Sentiment Analyzer - AI

Built by MITHAIGHAR TOUFIQ

## What it is

A local, rule-based sentiment analyzer. Paste English text and it labels the text Positive, Negative or Neutral, with a compound score between -1 and +1 and a per-word breakdown showing exactly why.

Honest limits: this is a lexicon demo, not a cloud LLM and not a neural network. Nothing is uploaded and no network calls are made. It understands only the words in its built-in dictionary, so sarcasm, irony, context, slang and non-English text can fool it. Treat the score as a transparent word-counting exercise, not as true language understanding.

## Features

- Built-in lexicon of about 160 scored English words (excellent +4 down to terrible -4)
- Negation handling: not, never, do not and similar words flip the next scored word within a three-word window, softened to 85 percent, so "not good" reads negative and "not bad" reads mildly positive
- Intensifiers and diminishers: very x1.5, extremely x2, slightly x0.5, and more
- ALL CAPS words and exclamation marks add a small emphasis boost
- Compound score squashed into the -1 to +1 range, with a gauge and positive / negative / neutral word-balance bars
- Per-word breakdown table: base score, modifiers applied, final score
- Five one-click sample texts, including a negation test and a neutral report
- History of the last 20 analyses in localStorage, with a score chart, average, click-to-reload and delete
- Copyable result summary, input validation (empty text, 5000 character limit), XSS-escaped rendering of user text
- Fully offline: open index.html from disk, no CDN, no fonts, no images, no network

## How to run

Open `index.html` in any modern browser. No server or install step is needed. Press Ctrl+Enter inside the text box to analyze quickly.

## How the algorithm works

1. Tokenize: the text is split into words, keeping apostrophes so forms like "don't" survive.
2. Lexicon lookup: each word is checked against the scored dictionary; unknown words score 0.
3. Modifiers: intensifiers seen just before a scored word multiply its score. A negation inside the previous three words flips the sign at 85 percent strength. ALL CAPS multiplies by 1.3.
4. Sum and squash: word scores are added, a small exclamation emphasis is applied, and the total is normalized with compound = sum / sqrt(sum^2 + 15), the same style of squash used by the classic VADER lexicon approach.
5. Label: compound at or above +0.05 is Positive, at or below -0.05 is Negative, otherwise Neutral.

## Files

- `index.html` - page structure and inline SVG logo
- `style.css` - warm paper and teal design, responsive
- `script.js` - lexicon, analyzer, history and UI wiring
- `README.md` - this file

Built by MITHAIGHAR TOUFIQ
