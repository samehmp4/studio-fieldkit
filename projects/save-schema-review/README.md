# Save Schema Review

Check whether a new version of a save-data schema still accepts the records allowed by an older version. Use the findings to identify fields that need defaults or a migration before release.

```sh
node check.mjs demo
node check.mjs example/before.json example/after.json
node --test
```

Use Node.js 22 or newer. This project uses a small, strict schema format. Objects have `properties`, optional `required`, and optional `allowExtra` (default true). Arrays have `items`. Leaf types are string, boolean, number, integer, and null. Numeric integers can widen to numbers. The checker reports collection item changes with `*` in the path. It compares the accepted values of both schemas and performs no data migration.

The executable exits 0 when compatible, 2 on compatibility findings, and 1 on invalid schemas. Demo mode displays intentional findings and exits 0.
