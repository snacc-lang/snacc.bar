/** What a module in a browser does not have. A program reaches the outside only through `sys`, so one that needs these says so. */
const MISSING = /\bsys\.(?:net|process|signals)\b/

/** Whether a text is a program and not a part of one, and can show in a browser what it shows. All code of the docs is laid out by `snacc format`, so its `main` begins a line. */
export const isWhole = (text: string) => /^main := /m.test(text) && !MISSING.test(text)
