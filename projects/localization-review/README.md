# Localization Review

Compare a source locale with a translation before loading it into a game or web build. Report missing and obsolete keys, blank translations, and named placeholders that would disappear or appear at runtime.

```sh
node review.mjs demo
node review.mjs example/en.json example/fr.json
node --test
```

Use Node.js 22 or newer. Catalogs are nested JSON objects with strings as leaves. Findings include the path as a list of keys so literal periods in keys stay unambiguous. Simple `{player}`-style placeholders can appear in a different order, and each occurrence is counted. Double braces are treated as literal text. Use your message library's validator for ICU syntax and plural rules.

The command exits 0 for a clean comparison, 2 for findings, or 1 for invalid input. Demo mode displays intentional findings and exits 0.
