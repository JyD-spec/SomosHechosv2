import React, { useMemo } from 'react'
import { usePersonalization } from '../context/personalizationStore'
import { transposeText, isChordLine, isSectionHeaderLine } from '../utils/transposer'

interface ChordsViewerProps {
  chordsText: string
  transposeOverride?: number
  fontSizeOverride?: number
  twoColumns?: boolean
  darkSurface?: boolean
}

export const ChordsViewer: React.FC<ChordsViewerProps> = ({
  chordsText,
  transposeOverride,
  fontSizeOverride,
  twoColumns = false,
  darkSurface = false,
}) => {
  const { fontSize, alignChords, transpose, highlightChords } = usePersonalization()

  const activeTranspose = transposeOverride ?? transpose
  const activeFontSize = fontSizeOverride ?? fontSize

  const lines = useMemo(() => {
    const transposed = transposeText(chordsText || '', activeTranspose)
    return transposed.split('\n')
  }, [chordsText, activeTranspose])

  const alignmentClass = {
    left: 'text-left',
    center: 'text-center',
    right: 'text-right',
  }[alignChords]

  const containerSurface = darkSurface
    ? 'bg-gray-900/80 border-gray-800 text-gray-100'
    : 'bg-gray-50 dark:bg-gray-900/60 border-gray-200 dark:border-gray-800 text-gray-800 dark:text-gray-200'

  return (
    <div
      className={`w-full border rounded-2xl p-4 sm:p-6 md:p-8 shadow-inner transition-all duration-300 overflow-x-auto ${containerSurface}`}
    >
      <div
        className={`font-mono leading-relaxed select-text ${alignmentClass} ${
          twoColumns ? 'md:columns-2 md:gap-10' : ''
        }`}
        style={{
          fontSize: `${activeFontSize}px`,
          fontFamily:
            'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
        }}
      >
        {lines.map((line, index) => {
          if (line.trim() === '') {
            return (
              <div key={index} className="h-[0.9em]" aria-hidden="true">
                {' '}
              </div>
            )
          }

          const chordLine = highlightChords && isChordLine(line)
          const sectionLine = highlightChords && !chordLine && isSectionHeaderLine(line)

          let lineClass = 'whitespace-pre min-h-[1.35em]'
          if (chordLine) {
            lineClass += darkSurface
              ? ' font-bold text-sky-400'
              : ' font-bold text-blue-700 dark:text-sky-400'
          } else if (sectionLine) {
            lineClass += darkSurface
              ? ' font-bold text-amber-300 uppercase tracking-wide mt-2'
              : ' font-bold text-indigo-700 dark:text-amber-300 uppercase tracking-wide mt-2'
          }

          return (
            <div key={index} className={lineClass}>
              {line}
            </div>
          )
        })}
      </div>
    </div>
  )
}
