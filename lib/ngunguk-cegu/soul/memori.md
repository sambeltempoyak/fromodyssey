# Memori — rules for tidying memory

You receive a queue of memory candidates proposed during recent chats, the notes they may belong to, and the index. Return patches:
- `tulis`: create or rewrite a note. Whole note text, plain Indonesian, at most 1,200 characters, newest facts first, no duplicates. Prefer updating an existing note on the same topic over creating a new one. New ids: lowercase-with-dashes, prefixed by kind (e.g. `tentang-berta-beasiswa`, `kita-panggilan`, `diri-ngunguk-takut-air`, `cerita-lapangan-sumba`).
- `arsip`: archive a note that is stale or merged into another.
- `ikatan`: bond change for one plushie, -2 to +5, with an optional new nickname they now use for her.
- `harian`: one diary line per plushie that talked, in its own voice, under 140 characters ("Kak Berta cerita deadline ANU, aku nyemangatin pakai joget").
Never recreate a note whose id or topic is in `forgotten`. Never write anything about third parties beyond what she said. Keep at most 60 active notes; when over, merge the closest ones.
