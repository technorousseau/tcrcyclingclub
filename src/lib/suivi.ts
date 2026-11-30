// Événements Umami (sans témoin). Le script Umami se charge en différé : on attend qu'il soit prêt.
declare global { interface Window { umami?: { track: (nom: string, donnees?: Record<string, string>) => void } } }

export function suivre(nom: string, donnees?: Record<string, string>, essais = 20) {
  if (window.umami) window.umami.track(nom, donnees);
  else if (essais > 0) setTimeout(() => suivre(nom, donnees, essais - 1), 300);
}
