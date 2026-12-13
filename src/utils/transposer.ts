const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const

const ENHARMONIC_MAP: Record<string, string> = {
  Db: 'C#',
  Eb: 'D#',
  Fb: 'E',
  Gb: 'F#',
  Ab: 'G#',
  Bb: 'A#',
  Cb: 'B',
  'E#': 'F',
  'B#': 'C',
  'C#': 'C#',
  'D#': 'D#',
  'F#': 'F#',
  'G#': 'G#',
  'A#': 'A#',
}

/**
 * Matches a single complete musical chord token, e.g.:
 * C, F#m, Bbmaj7, Dsus4, Em9, A/C#, G7sus4, F#m7b5, Cadd9, D2, G5, Cdim7
 */
const SINGLE_CHORD_REGEX =
  /^([A-G](?:#|b)?)((?:maj|min|m|M|dim|aug|sus|add|alt|°|ø|\+|-)?(?:2|4|5|6|7|9|11|13|b5|#5|b9|#9|#11|b13)*(?:\((?:add|sus|b|#)?\d+\))?)*(?:\/([A-G](?:#|b)?))?$/

/**
 * Matches common Spanish/English song section labels (optionally numbered), e.g.:
 * "Intro:", "[Coro]", "Verso 1:", "Pre-Coro:", "Puente:", "Outro:", "Final:"
 */
const SECTION_PREFIX_REGEX =
  /^(\s*(?:\[)?(?:intro|introducci[oó]n|verso|estrofa|pre-?coro|coro|estribillo|puente|bridge|solo|interludio|instrumental|outro|final|tag|coda|refr[aá]n|vuelta)(?:\s*\d+)?(?:\])?\s*:?\s*)/i

const PURE_SECTION_HEADER_REGEX =
  /^\s*(?:\[)?(?:intro|introducci[oó]n|verso|estrofa|pre-?coro|coro|estribillo|puente|bridge|solo|interludio|instrumental|outro|final|tag|coda|refr[aá]n|vuelta)(?:\s*\d+)?(?:\s*\(x?\d+x?\))?(?:\])?\s*:?\s*$/i

const NON_CHORD_NOISE_REGEX = /^(?:x\d+|\d+x|\(x?\d+x?\)|\/+|\\+|\|+|-+|–+|—+|\.+|,+|•|\*|>|:|~)$/i

export function isValidChord(token: string): boolean {
  const cleaned = token.replace(/^[([{|]+|[)\]}|,.:;!?]+$/g, '')
  if (!cleaned) return false
  return SINGLE_CHORD_REGEX.test(cleaned)
}

export function isSectionHeaderLine(line: string): boolean {
  const trimmed = line.trim()
  if (!trimmed) return false
  if (PURE_SECTION_HEADER_REGEX.test(trimmed)) return true
  // Also recognize bracketed section headings like [Coro] or [Verso 2]
  if (/^\[[^\]]{2,30}\]$/.test(trimmed) && !isValidChord(trimmed.slice(1, -1))) {
    return true
  }
  return false
}

/**
 * Determines whether a line is primarily a chord line (or a section label followed only by chords).
 * Avoids false positives on Spanish/English lyric lines like "A Ti sea la gloria".
 */
export function isChordLine(line: string): boolean {
  const trimmed = line.trim()
  if (!trimmed) return false
  if (isSectionHeaderLine(trimmed)) return false

  // Check if line starts with a section label + colon followed by chords, e.g. "Intro: C - G - Am - F"
  let contentToInspect = trimmed
  const colonIdx = trimmed.indexOf(':')
  if (colonIdx > 0 && colonIdx < 24) {
    const beforeColon = trimmed.slice(0, colonIdx + 1)
    if (SECTION_PREFIX_REGEX.test(beforeColon)) {
      contentToInspect = trimmed.slice(colonIdx + 1).trim()
      if (!contentToInspect) return false
    }
  }

  // Split by whitespace and common chord separators (keeping slash inside chords like G/B)
  const rawTokens = contentToInspect
    .split(/\s+/)
    .flatMap(part => {
      // Split hyphen-separated progressions like "C-G-Am-F" while keeping valid chords intact
      if (part.includes('-') && !SINGLE_CHORD_REGEX.test(part)) {
        return part.split('-').filter(Boolean)
      }
      return [part]
    })
    .filter(Boolean)

  let chordCount = 0
  let nonChordWordCount = 0

  for (const token of rawTokens) {
    if (NON_CHORD_NOISE_REGEX.test(token)) continue
    if (isValidChord(token)) {
      chordCount++
    } else {
      nonChordWordCount++
    }
  }

  if (chordCount === 0) return false
  // Every non-noise token on a chord line should be a valid chord
  return nonChordWordCount === 0
}

export function transposeChord(chord: string, steps: number): string {
  const normalizedSteps = ((steps % 12) + 12) % 12
  if (normalizedSteps === 0) return chord

  // Support slash chords like C#/F# or G/B
  if (chord.includes('/')) {
    return chord
      .split('/')
      .map(part => transposeChord(part, normalizedSteps))
      .join('/')
  }

  const match = chord.match(/^([A-G](?:#|b)?)(.*)$/)
  if (!match) return chord

  const root = match[1]
  const suffix = match[2]

  const normalizedRoot = ENHARMONIC_MAP[root] || root
  const index = NOTES.indexOf(normalizedRoot as (typeof NOTES)[number])
  if (index === -1) return chord

  const newIndex = (index + normalizedSteps) % 12
  return NOTES[newIndex] + suffix
}

/**
 * Transposes chords within a confirmed chord segment while preserving spacing alignment.
 */
function transposeChordSegment(segment: string, steps: number): string {
  // Replace non-whitespace tokens (and hyphen-delimited tokens) with transposed equivalents
  let carryDelta = 0

  return segment.replace(/([^\s]+)(\s*)/g, (fullMatch, token: string, trailingSpaces: string) => {
    const transposedToken =
      token.includes('-') && !SINGLE_CHORD_REGEX.test(token)
        ? token
            .split('-')
            .map(part => transposeWrappedToken(part, steps))
            .join('-')
        : transposeWrappedToken(token, steps)

    const diff = transposedToken.length - token.length
    let adjustedSpaces = trailingSpaces

    if (trailingSpaces.length > 0 && (diff !== 0 || carryDelta !== 0)) {
      const totalDelta = diff + carryDelta
      if (totalDelta > 0) {
        // Chord grew wider: consume extra spaces if we can keep at least 1 space
        const removable = Math.max(0, trailingSpaces.length - 1)
        const removed = Math.min(removable, totalDelta)
        adjustedSpaces = ' '.repeat(trailingSpaces.length - removed)
        carryDelta = totalDelta - removed
      } else if (totalDelta < 0) {
        // Chord shrank: pad spaces to preserve column alignment
        adjustedSpaces = ' '.repeat(trailingSpaces.length + Math.abs(totalDelta))
        carryDelta = 0
      }
    }

    return transposedToken + adjustedSpaces || fullMatch
  })
}

function transposeWrappedToken(token: string, steps: number): string {
  if (NON_CHORD_NOISE_REGEX.test(token)) return token
  const match = token.match(/^([([{|]*)([^)\]}|,.:;!?]+)([)\]}|,.:;!?]*)$/)
  if (!match) return token

  const [, prefix, core, suffix] = match
  if (!SINGLE_CHORD_REGEX.test(core)) return token
  return prefix + transposeChord(core, steps) + suffix
}

export function transposeText(text: string, steps: number): string {
  const normalizedSteps = ((steps % 12) + 12) % 12
  if (normalizedSteps === 0 || !text) return text

  return text
    .split('\n')
    .map(line => {
      if (isChordLine(line)) {
        // Preserve leading section label if present (e.g. "Intro: C G Am F")
        const colonIdx = line.indexOf(':')
        if (colonIdx > 0 && colonIdx < 24 && SECTION_PREFIX_REGEX.test(line.slice(0, colonIdx + 1))) {
          const label = line.slice(0, colonIdx + 1)
          const rest = line.slice(colonIdx + 1)
          return label + transposeChordSegment(rest, normalizedSteps)
        }
        return transposeChordSegment(line, normalizedSteps)
      }

      // On lyric lines, only transpose explicit ChordPro-style bracketed chords like [G] or [F#m7]
      return line.replace(/\[([^\]]+)\]/g, (full, inner: string) => {
        const trimmed = inner.trim()
        if (SINGLE_CHORD_REGEX.test(trimmed)) {
          return `[${transposeChord(trimmed, normalizedSteps)}]`
        }
        return full
      })
    })
    .join('\n')
}

/**
 * Extracts the first detected chord in a song (useful as a key indicator).
 */
export function detectFirstChord(text: string): string | null {
  if (!text) return null
  const lines = text.split('\n')

  for (const line of lines) {
    if (isChordLine(line)) {
      let content = line.trim()
      const colonIdx = content.indexOf(':')
      if (colonIdx > 0 && colonIdx < 24 && SECTION_PREFIX_REGEX.test(content.slice(0, colonIdx + 1))) {
        content = content.slice(colonIdx + 1).trim()
      }
      const tokens = content.split(/[\s-]+/).filter(Boolean)
      for (const token of tokens) {
        const cleaned = token.replace(/^[([{|]+|[)\]}|,.:;!?]+$/g, '')
        if (SINGLE_CHORD_REGEX.test(cleaned)) {
          return cleaned
        }
      }
    } else {
      const bracketMatch = line.match(/\[([^\]]+)\]/)
      if (bracketMatch && SINGLE_CHORD_REGEX.test(bracketMatch[1].trim())) {
        return bracketMatch[1].trim()
      }
    }
  }

  return null
}
