export function navigateBackToHub(): void {
  const runNav = () => {
    try {
      const host = window.location.hostname
      if (host === 'games.burks.pro') {
        const ref = document.referrer
        if (ref) {
          try {
            const refUrl = new URL(ref)
            if (
              refUrl.hostname === 'games.burks.pro' &&
              (refUrl.pathname === '/' || refUrl.pathname === '')
            ) {
              window.history.back()
              return
            }
          } catch {
            // Fall through to root navigation
          }
        }
        window.location.href = '/'
        return
      }
      window.location.href = 'https://games.burks.pro/'
    } catch {
      window.location.href = 'https://games.burks.pro/'
    }
  }

  if ('startViewTransition' in document && typeof document.startViewTransition === 'function') {
    document.startViewTransition(runNav)
  } else {
    runNav()
  }
}
