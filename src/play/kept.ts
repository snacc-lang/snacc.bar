const NAME = 'snacc-program'

/** The program of the last visit, if there is one and the browser gives it. */
export function kept(): string | undefined {
  try {
    return localStorage.getItem(NAME) ?? undefined
  } catch {
    // A browser that keeps nothing has nothing to give, and `keep` says so as soon as it matters.
    return undefined
  }
}

/** Keeps a program until the next visit: whether the browser did. It refuses when it is told to keep nothing, or is full. */
export function keep(text: string): boolean {
  try {
    localStorage.setItem(NAME, text)
    return true
  } catch {
    return false
  }
}
