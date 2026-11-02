# Backups

| File | Made | Contents |
| --- | --- | --- |
| `press-system-backup-2026-11-02-1257.tar.gz` | 2 Nov 2026, 12:57 | Full project: the current system (ERP, layered design editor, 3D proofs, View as role menu, visual QA fixes), stock photos, docs, scripts and project files. SHA-256 in the matching `.sha256` file: `a068ba2a9b22d386691c5ec96c0637341853225f556e563ef0aefcd595ef2c7f` |
| `saas-snapshot-2026-11-02.tar.gz` | 2 Nov 2026 | Source of the multi-tenant SaaS version, before it was removed. Stock photos not included. |

Not included in either: `node_modules` and `.next` (rebuilt by `npm install` and `npm run build`) and `.env.local`, which holds a Vercel access token. Pull it again with `vercel env pull` if needed.

## Restore

```sh
mkdir restored && cd restored
shasum -a 256 -c ../archive/press-system-backup-2026-11-02-1257.tar.gz.sha256   # run from the folder containing archive/
tar -xzf ../archive/press-system-backup-2026-11-02-1257.tar.gz
npm install
npm run dev
```

The live Vercel site currently serves the original CetakPro deployment from 23 Oct 2026. Deploying the restored code with `vercel deploy --prod` replaces it.
