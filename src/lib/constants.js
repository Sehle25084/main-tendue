export const CATEGORIES = [
  { id: 'proprete', label: 'Propreté', icon: 'Sparkles', hue: 38 },
  { id: 'plantation', label: 'Plantation', icon: 'Sprout', hue: 140 },
  { id: 'solidarite', label: 'Solidarité', icon: 'HeartHandshake', hue: 8 },
  { id: 'education', label: 'Éducation', icon: 'BookOpen', hue: 210 },
  { id: 'communaute', label: 'Communauté', icon: 'Users', hue: 270 },
]
export const categoryOf = (id) => CATEGORIES.find((c) => c.id === id) || CATEGORIES[4]

export const TRUST = {
  1: { label: 'Nouveau', hint: 'Organisateur récemment inscrit' },
  2: { label: 'Vérifié', hint: '3+ participations validées' },
  3: { label: 'De confiance', hint: '10+ participations validées' },
}

export const STATUS = {
  pending: { label: 'En attente', tone: 'muted' },
  confirmed: { label: 'Inscrit', tone: 'accent' },
  validated: { label: 'Validée · +50 pts', tone: 'success' },
  rejected: { label: 'Refusée', tone: 'danger' },
}

export const POINTS_PER_PARTICIPATION = 50

export const fmtDate = (d) =>
  new Date(d).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })
export const fmtDateTime = (d) =>
  new Date(d).toLocaleString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })

// Elegant generated cover used when an initiative has no photo.
export function coverFor(category) {
  const { hue } = categoryOf(category)
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 800 450'>
<defs><radialGradient id='g' cx='75%' cy='20%' r='90%'><stop offset='0' stop-color='hsl(${hue} 45% 32%)'/><stop offset='1' stop-color='hsl(${hue} 30% 9%)'/></radialGradient></defs>
<rect width='800' height='450' fill='url(#g)'/>
<g fill='none' stroke='hsl(${hue} 60% 75% / .14)' stroke-width='1.5'>
<circle cx='600' cy='90' r='120'/><circle cx='600' cy='90' r='190'/><circle cx='600' cy='90' r='260'/><circle cx='600' cy='90' r='330'/>
</g><path d='M0 380 Q200 330 400 365 T800 345 V450 H0Z' fill='hsl(${hue} 30% 6% / .55)'/></svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}
