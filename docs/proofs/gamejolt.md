# Proof: running on Game Jolt

**Status: waiting for the real upload.** Everything below passed in a local stand-in: the game inside a frame on a different address, in Chrome.

| Check | Local frame | Game Jolt |
|---|---|---|
| 3D graphics | pass | |
| Mouse capture | pass | |
| Saving in the browser | pass | |
| Second build reads the first build's save | pass | |
| Saving a file | pass | |

## What to do on Game Jolt

1. Add a new game and keep it hidden or unlisted.
2. Add a browser build and upload `the-shed-proof-1.zip`. Turn on "fit to screen".
3. Open it. Press both buttons, then reload. Note anything that does not say PASS.
4. Upload `the-shed-proof-2.zip` as a new version and open it. "Reading an earlier save" should say "written by proof-1".
5. If you have Firefox, open it there too.

To make these files again: `VITE_PROOF=1 VITE_LABEL=proof-1 npx vite build --outDir .superpowers/proof-1`, then `node scripts/zip.mjs the-shed-proof-1.zip .superpowers/proof-1`.
