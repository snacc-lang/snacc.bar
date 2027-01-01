import { words } from '../site/words'

const release = `${words.source}/releases/download/v${words.version}`

/** What the front page tells to type. The checks type it, and ask whether the files of the release are there. */
export const itself = `snacc build compiler --out one
./one build compiler --out two
cmp one two`
export const scripts = [`${release}/install.sh`, `${release}/install.ps1`] as const
export const install = `curl -fLO ${words.address}/install.sh
less install.sh
sh install.sh`
export const windows = `irm ${words.address}/install.ps1 -OutFile install.ps1
more install.ps1
powershell -ExecutionPolicy Bypass -File install.ps1`
export const shipped = `snacc build hello
snacc build hello --target x86_64-windows
snacc build hello --target aarch64-macos
snacc build hello --target wasm32-wasi`
export const typed = `snacc package new hello
snacc run hello`
