# Railroader Mods Catalog

Static GitHub Pages catalog for [jamesplotts](https://github.com/jamesplotts)'s open-source **Railroader 0.6+ (Maintenance of Way)** mods.

**Live site:** https://jamesplotts.github.io/railroader-mods/

## Updating Release Versions

Whenever you publish a new GitHub Release on any mod repository, refresh `mods.json` and push:

```bash
python3 scripts/sync_releases.py
git commit -am "Sync latest mod releases"
git push
```

GitHub Actions automatically redeploys GitHub Pages on every push to `main`.
