import { isChordLine, isSectionHeaderLine } from './transposer'

export type ColumnMode = 'auto' | 'single' | 'double'

export interface ComputedPrintLayout {
  columns: 1 | 2
  leftLines: string[]
  rightLines: string[]
  fontSizePt: number
  lineHeight: number
  totalLines: number
  autoTriggeredTwoColumns: boolean
}

// US Letter (8.5in x 11in = 612pt x 792pt) with margins 0.42in TB / 0.48in LR
// Printable box: ~542pt wide x ~728pt tall
// Song header + footer + spacing takes ~92pt -> safe content budget: 615pt
const AVAILABLE_HEIGHT_PT = 615
const SINGLE_COL_WIDTH_PT = 528
const DOUBLE_COL_WIDTH_PT = 252
const MONO_CHAR_WIDTH_RATIO = 0.605
const MIN_READABLE_SINGLE_COL_PT = 9.4
const MIN_FONT_PT = 6.5

interface LineUnit {
  lines: string[]
  weight: number
}

function normalizeChordsLines(text: string): string[] {
  const raw = (text || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n')

  // Trim leading and trailing blank lines
  while (raw.length > 0 && raw[0].trim() === '') raw.shift()
  while (raw.length > 0 && raw[raw.length - 1].trim() === '') raw.pop()

  // Collapse multiple consecutive blank lines to at most 1 blank line
  const cleaned: string[] = []
  let prevBlank = false
  for (const line of raw) {
    const trimmedEnd = line.replace(/\s+$/, '')
    const isBlank = trimmedEnd.trim() === ''
    if (isBlank) {
      if (!prevBlank) {
        cleaned.push('')
        prevBlank = true
      }
    } else {
      cleaned.push(trimmedEnd)
      prevBlank = false
    }
  }
  return cleaned
}

function lineVisualWeight(line: string, maxCharsPerLine: number): number {
  if (line.trim() === '') return 0.58
  const wrappedRows =
    maxCharsPerLine > 0 && line.length > maxCharsPerLine
      ? Math.ceil(line.length / maxCharsPerLine)
      : 1
  const headerExtra = isSectionHeaderLine(line) ? 0.22 : 0
  return wrappedRows + headerExtra
}

function measureLinesWeight(lines: string[], maxCharsPerLine: number): number {
  let total = 0
  for (const line of lines) {
    total += lineVisualWeight(line, maxCharsPerLine)
  }
  return total
}

/**
 * Splits lines into stanza blocks separated by blank lines or section headers.
 */
function groupIntoStanzas(lines: string[]): LineUnit[] {
  const blocks: LineUnit[] = []
  let current: string[] = []

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const isBlank = line.trim() === ''
    const isHeader = isSectionHeaderLine(line)

    if (isBlank) {
      if (current.length > 0) {
        blocks.push({ lines: current, weight: measureLinesWeight(current, 0) })
        current = []
      }
      continue
    }

    if (isHeader && current.length > 0) {
      blocks.push({ lines: current, weight: measureLinesWeight(current, 0) })
      current = [line]
      continue
    }

    current.push(line)
  }

  if (current.length > 0) {
    blocks.push({ lines: current, weight: measureLinesWeight(current, 0) })
  }

  return blocks
}

/**
 * Splits lines into atomic musical pairs so a chord line or section header
 * is never orphaned from the lyric/chord line immediately below it.
 */
function groupIntoAtomicPairs(lines: string[]): LineUnit[] {
  const units: LineUnit[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]
    if (line.trim() === '') {
      units.push({ lines: [''], weight: 0.58 })
      i++
      continue
    }

    // Section header stays attached to the following chord + lyric pair
    if (isSectionHeaderLine(line)) {
      const group = [line]
      if (i + 1 < lines.length && lines[i + 1].trim() !== '') {
        group.push(lines[i + 1])
        i++
        if (isChordLine(lines[i]) && i + 1 < lines.length && lines[i + 1].trim() !== '' && !isChordLine(lines[i + 1])) {
          group.push(lines[i + 1])
          i++
        }
      }
      units.push({ lines: group, weight: measureLinesWeight(group, 0) })
      i++
      continue
    }

    // Chord line stays attached to its lyric line below
    if (isChordLine(line) && i + 1 < lines.length && lines[i + 1].trim() !== '' && !isChordLine(lines[i + 1]) && !isSectionHeaderLine(lines[i + 1])) {
      const group = [line, lines[i + 1]]
      units.push({ lines: group, weight: 2 })
      i += 2
      continue
    }

    units.push({ lines: [line], weight: 1 })
    i++
  }

  return units
}

function flattenStanzasWithBlanks(stanzas: LineUnit[]): string[] {
  const out: string[] = []
  stanzas.forEach((stanza, idx) => {
    if (idx > 0) out.push('')
    out.push(...stanza.lines)
  })
  return out
}

function trimEdgeBlanks(lines: string[]): string[] {
  const copy = [...lines]
  while (copy.length > 0 && copy[0].trim() === '') copy.shift()
  while (copy.length > 0 && copy[copy.length - 1].trim() === '') copy.pop()
  return copy
}

/**
 * Finds the best split point into 2 balanced columns.
 * Prefers clean stanza boundaries; falls back to chord+lyric atomic boundaries if stanzas are unbalanced.
 */
function splitIntoTwoBalancedColumns(lines: string[]): { leftLines: string[]; rightLines: string[] } {
  const stanzas = groupIntoStanzas(lines)

  if (stanzas.length >= 2) {
    const totalWeight = stanzas.reduce((sum, s) => sum + s.weight + 0.58, -0.58)
    let bestIdx = 1
    let bestMax = Infinity
    let leftRunning = 0

    for (let i = 0; i < stanzas.length - 1; i++) {
      leftRunning += stanzas[i].weight + (i > 0 ? 0.58 : 0)
      const rightRemaining = totalWeight - leftRunning - 0.58
      // Slightly prefer left column >= right column for visual stability
      const imbalancePenalty = rightRemaining > leftRunning + 2 ? 1.5 : 0
      const score = Math.max(leftRunning, rightRemaining) + imbalancePenalty
      if (score < bestMax) {
        bestMax = score
        bestIdx = i + 1
      }
    }

    const leftStanzas = stanzas.slice(0, bestIdx)
    const rightStanzas = stanzas.slice(bestIdx)
    const leftWeight = leftStanzas.reduce((s, b) => s + b.weight + 0.58, -0.58)
    const rightWeight = rightStanzas.reduce((s, b) => s + b.weight + 0.58, -0.58)
    const ratio = Math.max(leftWeight, rightWeight) / Math.max(1, totalWeight)

    // Accept stanza split if reasonably balanced (heavier side <= 62% of total)
    if (ratio <= 0.62) {
      return {
        leftLines: trimEdgeBlanks(flattenStanzasWithBlanks(leftStanzas)),
        rightLines: trimEdgeBlanks(flattenStanzasWithBlanks(rightStanzas)),
      }
    }
  }

  // Fallback: split at atomic chord+lyric pair boundaries for near-50/50 balance
  const pairs = groupIntoAtomicPairs(lines)
  if (pairs.length <= 1) {
    return { leftLines: lines, rightLines: [] }
  }

  const totalWeight = pairs.reduce((sum, p) => sum + p.weight, 0)
  let bestIdx = 1
  let bestMax = Infinity
  let leftRunning = 0

  for (let i = 0; i < pairs.length - 1; i++) {
    leftRunning += pairs[i].weight
    const rightRemaining = totalWeight - leftRunning
    const score = Math.max(leftRunning, rightRemaining)
    if (score < bestMax) {
      bestMax = score
      bestIdx = i + 1
    }
  }

  return {
    leftLines: trimEdgeBlanks(pairs.slice(0, bestIdx).flatMap(p => p.lines)),
    rightLines: trimEdgeBlanks(pairs.slice(bestIdx).flatMap(p => p.lines)),
  }
}

/**
 * Solves for the largest font size <= maxFontPt that guarantees lines fit within AVAILABLE_HEIGHT_PT
 * taking line wrapping into account.
 */
function fitFontSizeForColumns(
  columnsLines: string[][],
  columnWidthPt: number,
  maxFontPt: number
): { fontSizePt: number; lineHeight: number } {
  const longestLine = Math.max(
    1,
    ...columnsLines.flatMap(col => col.map(l => l.length))
  )

  // Try to fit horizontally without wrapping if possible (down to 7.4pt), otherwise allow clean wrap
  const idealNoWrapPt = columnWidthPt / (longestLine * MONO_CHAR_WIDTH_RATIO)
  let candidatePt = Math.min(maxFontPt, Math.max(7.4, idealNoWrapPt))

  // Iterate downwards in 0.25pt increments until vertical height fits comfortably on 1 US Letter page
  for (let pt = candidatePt; pt >= MIN_FONT_PT; pt = Math.round((pt - 0.25) * 100) / 100) {
    const charsPerLine = Math.max(20, Math.floor(columnWidthPt / (pt * MONO_CHAR_WIDTH_RATIO)))
    const maxWeight = Math.max(
      ...columnsLines.map(col => measureLinesWeight(col, charsPerLine))
    )
    const lineHeight = maxWeight > 54 ? 1.18 : maxWeight > 44 ? 1.24 : 1.32
    const estimatedHeight = maxWeight * pt * lineHeight

    if (estimatedHeight <= AVAILABLE_HEIGHT_PT) {
      return { fontSizePt: Number(pt.toFixed(2)), lineHeight }
    }
  }

  candidatePt = MIN_FONT_PT
  return { fontSizePt: candidatePt, lineHeight: 1.16 }
}

/**
 * Computes the optimal US Letter print layout for a song.
 * Automatically promotes long songs into 2 balanced columns so every song fits on 1 US Letter sheet.
 */
export function computeSongPrintLayout(
  chordsText: string,
  mode: ColumnMode = 'auto',
  preferredFontPt = 10.5
): ComputedPrintLayout {
  const lines = normalizeChordsLines(chordsText)
  const totalLines = lines.length

  if (totalLines === 0) {
    return {
      columns: 1,
      leftLines: ['(Sin acordes registrados)'],
      rightLines: [],
      fontSizePt: preferredFontPt,
      lineHeight: 1.32,
      totalLines: 0,
      autoTriggeredTwoColumns: false,
    }
  }

  const singleFit = fitFontSizeForColumns([lines], SINGLE_COL_WIDTH_PT, preferredFontPt)

  // Check if single column fits comfortably at readable size without squeezing
  const singleColChars = Math.floor(SINGLE_COL_WIDTH_PT / (preferredFontPt * MONO_CHAR_WIDTH_RATIO))
  const singleColWeightAtPreferred = measureLinesWeight(lines, singleColChars)
  const needsTwoColumns =
    singleColWeightAtPreferred * preferredFontPt * 1.32 > AVAILABLE_HEIGHT_PT ||
    singleFit.fontSizePt < MIN_READABLE_SINGLE_COL_PT

  const useTwoColumns =
    mode === 'double' || (mode === 'auto' && needsTwoColumns && totalLines >= 16)

  if (!useTwoColumns) {
    return {
      columns: 1,
      leftLines: lines,
      rightLines: [],
      fontSizePt: singleFit.fontSizePt,
      lineHeight: singleFit.lineHeight,
      totalLines,
      autoTriggeredTwoColumns: false,
    }
  }

  const { leftLines, rightLines } = splitIntoTwoBalancedColumns(lines)
  const doubleFit = fitFontSizeForColumns(
    [leftLines, rightLines],
    DOUBLE_COL_WIDTH_PT,
    Math.min(preferredFontPt, 10.25)
  )

  return {
    columns: 2,
    leftLines,
    rightLines,
    fontSizePt: doubleFit.fontSizePt,
    lineHeight: doubleFit.lineHeight,
    totalLines,
    autoTriggeredTwoColumns: mode === 'auto',
  }
}
