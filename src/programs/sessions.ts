/** What the front page tells to type. The checks type it. */
export const itself = `snacc build compiler --out one
./one build compiler --out two
cmp one two`
export const install = `git clone https://github.com/snacc-lang/snacc
cd snacc
./build
cp bin/snacc ~/.local/bin/`
export const typed = `snacc package new hello
snacc run hello`
