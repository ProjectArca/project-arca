# Change Request (`CR-2027.03-RELEASE`) — Public Release Readiness: DX/LSP, CI/CD Installer, Design Docs & Generics

**Status:** `Done`  
**Target Release:** `v0.2027.01`

---

## Strategi Eksekusi (4 Fase Berurutan — Selesai & Terverifikasi)
1. **Fase 1 (`DX-01` — Done):** Upgrade `arca-lsp` (`analysis.rs` `357` lines, `completion.rs` `148` lines, `lib.rs` `117` lines, `lsp_tests.rs` `107` lines: diagnostics + import merging, semantic hover, cross-file `definition`, keyword/dot struct/enum completion, formatting; `3/3` cargo tests + live stdio JSON-RPC PASS) + ekstensi `editors/vscode-arca/` (`extension.ts` `53` lines + TextMate grammar) & `editors/zed-arca/`.
2. **Fase 2 (`DIST-01` — Done):** Portabilitas Linux `epoll` + macOS `kqueue` (`libs/arca-web/csrc/web_poll.h`, compiled clean via `zig cc -target x86_64-linux-gnu` & `aarch64-linux-gnu`), `.github/workflows/ci.yml`, `.github/workflows/release.yml`, dan `scripts/install.sh` (`sh -n`, `--dry-run`, `--local-tarball`, SHA-256 tamper rejection PASS).
3. **Fase 3 (`DOCS-01` — Done):** `docs/design/` (`README.md` + `01`–`10`, termasuk update [`03-type-system.md`](../../design/03-type-system.md) & [`09-concurrency-and-io.md`](../../design/09-concurrency-and-io.md)) + static landing page [`docs/site/index.html`](../../site/index.html).
4. **Fase 4 (`SYS-01` — Done):** User-Defined Generics (`arca/crates/arca-hir/src/mono/{mod,rewrite,infer}.rs` `<= 226` lines/file: `struct Box<T>`, `extend Box<T>`, `struct Pair<A, B>`, `fn identity<T>`, nested `Box<Box<i64>>`, dan type inference argumen — teruji di `arca/tests/corpus/28_generics.arca` via ASan+UBSan `oracle_corpus` & `showcases/tests/lang_features.arca`), cross-platform check `libs/arca-desk/csrc/{desk_linux,desk_win,desk_ipc}.c` (`zig cc` Linux + Windows 0 warning/error + `notes_ipc_test.sh` PASS), serta `libs/arca-hal/examples/esp32_rp2040_blink_sht31.arca` (`--no-std`, ARM Cortex-M0+ `thumb-freestanding-eabi -mcpu=cortex_m0plus` + RISC-V `riscv32-freestanding-none`, 0 `malloc`/libc, `0 extern fn`, `run_hal_e2e.sh` PASS).
