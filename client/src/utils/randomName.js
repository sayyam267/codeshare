const adjectives = [
  'Swift', 'Bold', 'Calm', 'Keen', 'Brave',
  'Quick', 'Bright', 'Cool', 'Sharp', 'Witty',
  'Noble', 'Agile', 'Vivid', 'Snowy', 'Lunar',
  'Solar', 'Quiet', 'Rapid', 'Clever', 'Lucky',
  'Neon', 'Cosmic', 'Misty', 'Rustic', 'Pixel',
]

const nouns = [
  'Panda', 'Fox', 'Owl', 'Wolf', 'Hawk',
  'Lynx', 'Otter', 'Bear', 'Raven', 'Tiger',
  'Falcon', 'Gecko', 'Heron', 'Cobra', 'Crane',
  'Bison', 'Eagle', 'Koala', 'Viper', 'Shark',
  'Coder', 'Byte', 'Node', 'Pixel', 'Stack',
]

export function generateRandomName() {
  const adj = adjectives[Math.floor(Math.random() * adjectives.length)]
  const noun = nouns[Math.floor(Math.random() * nouns.length)]
  return `${adj}${noun}`
}
