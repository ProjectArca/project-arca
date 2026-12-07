import type { WikiArticle } from './wikiTypes'

const REPO_DOCS = 'https://github.com/ProjectArca/project-arca/blob/main/docs'

export const WIKI_GUIDE_ARTICLES: WikiArticle[] = [
  {
    slug: 'getting-started/overview',
    title: 'Arca Overview & Core Philosophy',
    group: 'getting-started',
    groupLabel: 'Getting Started',
    badge: 'v0.2027.01',
    summary:
      'Zero-GC systems-to-web programming language compiling to native C (-O3), Cranelift, WASM, and freestanding --no-std firmware.',
    paragraphs: [
      'Arca bridges TypeScript/Go readability with predictable C execution speed without runtime garbage collection or borrow-lifetime ceremony. Request handlers and frames run on deterministic arena allocators, while native OS/hardware libraries bind directly via zero-cost [c_sources] manifests.',
      'Canonical Arca follows the "One Obvious Way" principle: omit trailing semicolons, use dot notation (.) for both methods and enum variants (Status.Ok), enforce mutability explicitly via let vs let mut (E0213), handle errors strictly via T ! E + ? + fail(...), and keep 0 extern fn in application code.',
    ],
    apiGroups: [
      {
        title: 'Core Language Pillars',
        rows: [
          { symbol: 'Memory Model', signature: 'Per-Request Arena + FrameArena', description: 'O(1) arena reset between HTTP requests or 60 FPS native frames with zero GC pauses.' },
          { symbol: 'Error Handling', signature: 'T ! E / ? / fail(err)', description: 'Single checked error union ABI across functions, stdlib, and main() -> i32 ! string.' },
          { symbol: 'Generics', signature: 'struct Box<T>, fn id<T>(x: T)', description: 'Zero-overhead HIR monomorphization with explicit args or automatic type inference.' },
          { symbol: 'FFI Boundary', signature: '0 extern fn in apps', description: 'All C/OS shims live inside std/* or libs/*/src/*; consumers import clean Arca APIs.' },
        ],
      },
    ],
    exampleTitle: 'Canonical Program (Errors, Template Literals & Dot Variants)',
    exampleCode: `enum Mode { Fast, Safe(i32) }

fn classify(m: Mode) -> i32 ! string {
    match m {
        Mode.Fast => 1,
        Mode.Safe(level) => if level < 0 { fail("invalid safety level") } else { level },
    }
}

fn main() -> i32 ! string {
    let mut score = classify(Mode.Safe(10))?
    score += 32
    println(\`{"mode":"safe","score":\${score}}\`)
    0
}`,
    verifyCmd: 'arca check --json src/main.arca && arca run src/main.arca',
    docsUrl: `${REPO_DOCS}/design/01-philosophy-and-goals.md`,
  },
  {
    slug: 'getting-started/quickstart',
    title: '60-Second Quick Start & CLI Workflow',
    group: 'getting-started',
    groupLabel: 'Getting Started',
    badge: 'Workflow',
    summary:
      'Scaffold a project, run machine-readable diagnostics for editors/AI agents, compile optimized release binaries, and start the LSP server.',
    paragraphs: [
      'After installing the Arca CLI, scaffold a project directory containing arca.toml and src/main.arca. During development, arca check --json validates syntax, mutability (E0213), exhaustive pattern matching (E0214), and borrow rules in milliseconds.',
      'For fast local iteration use arca run or arca build --backend=cranelift (< 200 ms). For production builds, arca build defaults to -O3 via deterministic C99/zig cc compilation with security mitigations (-fstack-protector-strong, -fPIE, -D_FORTIFY_SOURCE=2) and ~/.arca/cache object caching.',
    ],
    install: {
      label: 'Project Scaffold & Daily Commands',
      snippet: `arca init my-service
cd my-service
arca check --json src/main.arca
arca fmt src/main.arca
arca run src/main.arca
arca build src/main.arca`,
      prereqs: 'arca CLI in global PATH (plus zig cc or system C compiler for C backend)',
    },
    apiGroups: [
      {
        title: 'CLI Subcommands',
        rows: [
          { symbol: 'arca init <dir>', signature: 'Scaffold workspace', description: 'Creates arca.toml and starter src/main.arca.' },
          { symbol: 'arca check [--json] <file>', signature: 'Type + borrow check', description: 'Returns [] or structured JSON diagnostics [{file,line,col,code,message,hint}].' },
          { symbol: 'arca fmt <file|dir>', signature: 'Canonical formatter', description: 'Formats to 4-space K&R semicolon-free syntax while preserving comments.' },
          { symbol: 'arca build <file>', signature: '[-O0..-O3|--backend=cranelift|wasm|--no-std|--emit-c]', description: 'Produces optimized native executable (default -O3 hardened binary).' },
          { symbol: 'arca test <dir>', signature: 'Integrated test runner', description: 'Discovers and executes test "..." blocks with timeout enforcement.' },
          { symbol: 'arca lsp', signature: 'stdio JSON-RPC LSP', description: 'Powers VS Code (editors/vscode-arca) and Zed (editors/zed-arca).' },
        ],
      },
    ],
    exampleTitle: 'Starter src/main.arca with Stdlib Imports',
    exampleCode: `import { name, arch, cpu_count } from "std/os"
import { Instant } from "std/time"

fn main() -> i32 {
    let t = Instant.now()
    println(\`Running on \${name()}/\${arch()} (\${cpu_count()} cores) in \${t.elapsed_ms()} ms\`)
    0
}`,
    verifyCmd: 'arca check src/main.arca && arca build src/main.arca && ./build/output',
    docsUrl: `${REPO_DOCS}/guides/language-guide.md`,
  },
  {
    slug: 'getting-started/generics',
    title: 'Parametric Generics & Monomorphization',
    group: 'getting-started',
    groupLabel: 'Getting Started',
    badge: 'v0.2027.01',
    summary:
      'Write generic struct Box<T>, Pair<A, B>, extend Box<T> methods, nested Box<Box<T>>, and generic functions with zero runtime boxing.',
    paragraphs: [
      'Starting in Arca v0.2027.01, user-defined generics are monomorphized at the HIR level (arca-hir/src/mono) before typechecking, AIR optimization, and C/Cranelift code generation. Every concrete type instantiation expands into specialized native code identical to hand-written structs.',
      'Type arguments can be specified explicitly (Box<i64> { val: 42 }, identity<string>("ok")) or inferred automatically from argument/field expressions (Box { val: 9 }, pick_second(1, "yes")).',
    ],
    apiGroups: [
      {
        title: 'Supported Generic Forms',
        rows: [
          { symbol: 'struct Name<T, U>', signature: 'Generic structs', description: 'Zero-overhead monomorphized struct definitions with 1 or more type parameters.' },
          { symbol: 'extend Name<T>', signature: 'Generic methods', description: 'Instance & static methods with Self substitution (Self -> Box__i64).' },
          { symbol: 'fn name<T>(x: T) -> R', signature: 'Generic functions', description: 'Free generic functions callable explicitly fn<T>(x) or inferred fn(x).' },
          { symbol: 'Box<Box<T>>', signature: 'Nested instantiation', description: 'Worklist fixpoint resolves arbitrarily nested generic types across modules.' },
        ],
      },
    ],
    exampleTitle: 'Generics, Extend Methods, Multi-Param Pair & Inference',
    exampleCode: `struct Box<T> { val: T }

extend Box<T> {
    fn get(self) -> T { self.val }
}

struct Pair<A, B> { first: A, second: B }

fn identity<T>(x: T) -> T { x }

fn main() -> i32 {
    let explicit = Box<i64> { val: 42 }
    let inferred = Box { val: identity("v0.2027.01") }
    let nested = Box<Box<i64>> { val: explicit }
    let pair = Pair<i64, string> { first: nested.val.get(), second: inferred.get() }
    println(\`\${pair.second} val=\${pair.first}\`)
    0
}`,
    verifyCmd: 'arca run arca/tests/corpus/28_generics.arca',
    docsUrl: `${REPO_DOCS}/design/03-type-system.md`,
  },
  {
    slug: 'install/cli',
    title: 'Install Arca CLI & Global PATH',
    group: 'installation',
    groupLabel: 'Installation',
    badge: 'Installer',
    summary:
      'Install the prebuilt Arca compiler + stdlib via one-line curl | sh with automatic SHA-256 verification and global PATH configuration.',
    paragraphs: [
      'The official installer downloads the platform release tarball (darwin-arm64, linux-x86_64, linux-aarch64), verifies its SHA-256 digest against SHA256SUMS.txt, extracts both the arca binary and standard library to ~/.arca/{bin,library}, symlinks ~/.local/bin/arca, and appends ~/.arca/bin to your shell profile (~/.zshrc, ~/.bashrc, ~/.profile).',
      'Because arca discovers ~/.arca/library/std automatically relative to its canonicalized executable and $HOME/.arca/library, running arca check or arca run works from any directory on your machine.',
    ],
    install: {
      label: 'One-Line Global Installer (macOS arm64 & Linux x86_64 / aarch64)',
      snippet: `curl -fsSL https://raw.githubusercontent.com/ProjectArca/project-arca/main/scripts/install.sh | sh

# Custom options (version pin / dry-run / skip shell rc edits):
curl -fsSL https://raw.githubusercontent.com/ProjectArca/project-arca/main/scripts/install.sh | sh -s -- --version v0.2027.01 --dry-run
ARCA_NO_MODIFY_PATH=1 sh scripts/install.sh --local-tarball ./dist/arca-v0.2027.01-darwin-arm64.tar.gz`,
      prereqs: 'curl, tar, shasum or sha256sum, and zig (zig cc) or clang/gcc on PATH',
      note: 'After install, run `arca version` or reload your shell (`source ~/.zshrc`).',
    },
    apiGroups: [
      {
        title: 'Environment Variables & Paths',
        rows: [
          { symbol: '~/.arca/bin/arca', signature: 'Primary binary', description: 'Compiled release arca binary installed by install.sh.' },
          { symbol: '~/.local/bin/arca', signature: 'Global symlink', description: 'Linked automatically when ~/.local/bin exists for zero-reload PATH pickup.' },
          { symbol: '~/.arca/library/std', signature: 'Bundled stdlib + runtime C', description: 'Discovered automatically alongside canonical exe or $ARCA_STD_DIR / $ARCA_LIB_DIR.' },
          { symbol: '~/.arca/cache & ~/.arca/pkg', signature: 'Object & Git cache', description: 'Content-addressed compiled C objects and fetched external Git packages.' },
        ],
      },
    ],
    exampleTitle: 'Verify Global Installation from Any Directory',
    exampleCode: `// Verify CLI, stdlib lookup, and native C compilation from /tmp:
import { len } from "std/string"

fn main() -> i32 {
    println(\`len=\${len("Arca v0.2027.01")}\`)
    0
}`,
    verifyCmd: 'which arca && arca version && arca run /tmp/hello.arca',
    docsUrl: `${REPO_DOCS}/releases/v0.2027.01.md`,
  },
  {
    slug: 'install/packages',
    title: 'Installing External Packages (arca.toml & arca.lock)',
    group: 'installation',
    groupLabel: 'Installation',
    badge: 'Package Manager',
    summary:
      'Add Git or local path dependencies in arca.toml; Arca clones packages into ~/.arca/pkg, compiles OS-specific C shims, and locks commits.',
    paragraphs: [
      'Arca resolves dependencies automatically on arca check, arca run, or arca build—no separate install step is required. Declare each external package under [dependencies] using either a remote Git URL + tag/branch or a local workspace path.',
      'Transitive dependencies (such as arca-modbus pulling arca-serial) and OS-conditional [c_sources] flags (files_macos, files_linux, files_windows) are merged cleanly. Git dependencies record exact 40-char commit SHAs into arca.lock and fail loudly if tampered unless ARCA_LOCK_UPDATE=1 is passed.',
    ],
    install: {
      label: 'Complete Multi-Package arca.toml Example',
      snippet: `[package]
name = "my-backend"
version = "0.1.0"
arca = "0.2027.01"
edition = "2026"

[dependencies]
arca-web = { git = "https://github.com/ProjectArca/arca-web.git", tag = "main" }
arca-sqlite = { git = "https://github.com/ProjectArca/arca-sqlite.git", tag = "main" }
arca-crypto = { git = "https://github.com/ProjectArca/arca-crypto.git", tag = "0.2026.13" }
# Or local workspace dependency:
# arca-validate = { path = "../libs/arca-validate" }`,
      prereqs: 'git on PATH for remote dependencies; OpenSSL 3 for arca-crypto; libpq for arca-pg',
      note: 'To refresh locked commits intentionally, run: ARCA_LOCK_UPDATE=1 arca check src/main.arca',
    },
    apiGroups: [
      {
        title: 'OS Prerequisite Matrix (Optional System Libraries)',
        rows: [
          { symbol: 'Pure Arca / Bundled C', signature: 'arca-web, arca-sqlite, arca-redis, arca-validate, arca-cli-kit, arca-cbor, arca-hal, arca-serial', description: 'Zero external system dependencies; compiles out of the box.' },
          { symbol: 'arca-crypto / TLS', signature: 'macOS: brew install openssl@3 · Linux: apt install libssl-dev', description: 'Required for SHA-256/AES-GCM/PQC crypto or MQTT TLS connect_tls.' },
          { symbol: 'arca-pg', signature: 'macOS: brew install libpq · Linux: apt install libpq5', description: 'Loaded dynamically at runtime via dlopen (libpq.5.dylib / libpq.so.5).' },
          { symbol: 'arca-desk / arca-native', signature: 'macOS Cocoa/WebKit · Linux libwebkit2gtk-4.1 · Windows WebView2', description: 'Native OS windowing + WebView backends.' },
          { symbol: 'arca-hw', signature: 'Linux kernel headers (<linux/gpio.h>, i2c-dev, spidev)', description: 'Hardware ioctl support for /dev/gpiochip*, /dev/i2c-*, /dev/spidev*.' },
        ],
      },
    ],
    exampleTitle: 'Consume Multiple Installed External Packages Together',
    exampleCode: `import { App } from "arca-web"
import { Context } from "arca-web/context"
import { Database } from "arca-sqlite"
import { sha256_hex } from "arca-crypto"

fn handle_digest(ctx: Context) -> i32 {
    let sum = sha256_hex(ctx.body())
    ctx.reply_json(200, \`{"sha256":"\${sum}"}\`)
}`,
    verifyCmd: 'arca check src/main.arca && cat arca.lock',
    docsUrl: `${REPO_DOCS}/guides/external-libs.md`,
  },
  {
    slug: 'install/bare-metal',
    title: 'Bare-Metal & Embedded Targets (--no-std)',
    group: 'installation',
    groupLabel: 'Installation',
    badge: 'ARM / RISC-V',
    summary:
      'Compile pure Arca HAL firmware with --no-std and zero malloc/libc dependencies for ARM Cortex-M0+ (RP2040) and RISC-V (ESP32-C3).',
    paragraphs: [
      'When compiling with arca build --no-std --emit-c, Arca omits arca_runtime.h, arena heap allocators, and standard libc headers, emitting standalone C99 functions with static interface monomorphization.',
      'Pairs directly with zig cc -ffreestanding -O2 to cross-compile verified object files for thumb-freestanding-eabi (-mcpu=cortex_m0plus) and riscv32-freestanding-none with zero heap symbols.',
    ],
    install: {
      label: 'Cross-Compile --no-std Firmware with zig cc',
      snippet: `# 1. Emit freestanding C without runtime/malloc:
arca build --no-std --emit-c libs/arca-hal/examples/esp32_rp2040_blink_sht31.arca

# 2. Target RP2040 (ARM Cortex-M0+):
zig cc -ffreestanding -O2 -target thumb-freestanding-eabi -mcpu=cortex_m0plus -c build/output.c -o rp2040.o

# 3. Target ESP32-C3 (RISC-V 32-bit):
zig cc -ffreestanding -O2 -target riscv32-freestanding-none -c build/output.c -o esp32c3.o`,
      prereqs: 'zig >= 0.14 (bundled cross-compiler) and arca-hal dependency in arca.toml',
    },
    apiGroups: [
      {
        title: 'Verified Bare-Metal Checks',
        rows: [
          { symbol: 'output.c audit', signature: '0 arca_runtime.h · 0 malloc · 0 free', description: 'All types lower to fixed-width integers and stack structs.' },
          { symbol: 'nm -u object audit', signature: '0 libc symbols (only compiler-rt math helpers)', description: 'Static DigitalOutput, I2c, Spi, Uart, Delay monomorphization.' },
        ],
      },
    ],
    exampleTitle: 'GPIO Blink + SHT31 I2C Sensor Driver (--no-std)',
    exampleCode: `import { Delay, DigitalOutput, I2c } from "arca-hal"
import { sht31_cmd_measure_high, sht31_decode } from "arca-hal/sensors"

struct GpioOut implements DigitalOutput { pin: i32 }
extend GpioOut {
    fn set_high(self) -> i32 { self.pin + 100 }
    fn set_low(self) -> i32 { self.pin }
}`,
    verifyCmd: 'bash libs/arca-hal/tests/run_hal_e2e.sh',
    docsUrl: `${REPO_DOCS}/guides/external-libs.md#15-arca-hal---no-std-bare-metal-mcu`,
  },
]
