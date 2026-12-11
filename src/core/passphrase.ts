const prefixes = [
  'amber','anchor','apple','apricot','atlas','autumn','bamboo','beacon','birch','bloom','blue','brave',
  'breeze','brick','brook','cedar','cherry','cinder','cobalt','copper','coral','dawn','delta','ember',
  'fern','field','flame','forest','fossil','garden','granite','green','harbor','hazel','honey','island',
  'ivory','jade','lagoon','lantern','lemon','linden','linen','lotus','maple','marble','meadow','mint',
  'moon','moss','north','olive','orange','orchard','pearl','pine','plum','quartz','river','rose',
  'sage','silver','snow','solar',
]
const suffixes = [
  'acorn','anchor','badge','basket','beach','berry','boat','bridge','canyon','castle','cloud','comet',
  'cove','crane','dune','eagle','ferry','garden','gate','harbor','island','kite','lake','leaf',
  'map','meadow','mirror','mountain','oak','ocean','pebble','piano',
]

export const WORD_LIST = prefixes.flatMap((prefix) =>
  suffixes.map((suffix) => `${prefix}${suffix}`),
)

export function validatePassphrase(passphrase: string): string | null {
  const words = passphrase.trim().split(/\s+/).filter(Boolean)
  if (words.length >= 4 || passphrase.trim().length >= 16) return null
  return 'Use at least 4 words or 16 characters.'
}

export function suggestPassphrase(random = crypto.getRandomValues): string {
  const groups = new Uint32Array(5)
  random(groups)
  return Array.from(groups, (value) => WORD_LIST[value % WORD_LIST.length]).join(' ')
}
