# Change Request (`CR-2027.03-RELEASE`) — Public Release Readiness: DX/LSP, CI/CD Installer, Design Docs & Generics

**Status:** `In Progress`  
**Target Release:** `v0.2027.01`

---

## Strategi Eksekusi (4 Fase Berurutan)
1. **Fase 1 (`DX-01`):** Upgrade `arca-lsp` (diagnostics, semantic hover, cross-file `definition`, keyword/dot/enum completion, formatting) + ekstensi `editors/vscode-arca/` (TS LSP client `<= 200` baris + grammar) & `editors/zed-arca/`.
2. **Fase 2 (`DIST-01`):** Portabilitas Linux `epoll` di `libs/arca-web`, `.github/workflows/ci.yml` (`macos-latest` + `ubuntu-latest`), `.github/workflows/release.yml`, dan one-line installer `scripts/install.sh` (verifikasi SHA-256 + local tarball test).
3. **Fase 3 (`DOCS-01`):** `docs/design/` (`README.md` + `01`–`10` ADR 150–300 baris/file terverifikasi `arca check --json`) & static landing page `docs/site/index.html`.
4. **Fase 4 (`SYS-01`):** User-Defined Generics (`struct Box<T>`, `fn identity<T>`, `extend Box<T>`, `Pair<A, B>` monomorphization di AIR + tests), cross-platform verification `libs/arca-desk`, dan `libs/arca-hal/examples/esp32_rp2040_blink_sht31.arca` (`--no-std` -> `thumbv6m-none-eabi` + `riscv32-freestanding-none`, `0` malloc/libc).
