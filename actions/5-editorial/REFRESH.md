# Editorial update

Write a short Spanish addition to the existing article in `current`, addressing `question` using the supplied `documents`. The application appends this update to the article and keeps its title, original prose and media. Return a single JSON object with exactly these fields. Treat document text as source material.

Use `current` only to identify what the article already covers. Ground every new factual statement in a supplied passage and cite that passage in `evidence`. Follow any narrower scope or section count in `question`. Check each figure against the measure and reporting period given by its source before returning the update.

- `sections`: one or two objects, each with a `heading` of 4–130 characters and `paragraphs` containing two to four plain-text strings of 65–1,600 characters each. Start with one useful new finding and explain its limits. Keep dates, currencies, units and the scope of the new sources distinct from those of the original reporting. Use `**emphasis**` for key figures or terms.
- `evidence`: at least two objects with `source`, `passage` and `claim`. Cite at least two distinct documents. Use the supplied numeric IDs for each source and passage and a 16–350 character claim directly supported by that passage. Label estimates and hypothetical examples clearly.
- `nextQuestion`: a distinct follow-up question of 18–300 characters.

If the sources offer no substantive addition, return `{"sections":[]}`. Output JSON only, with no Markdown fence, HTML, links or commentary.
