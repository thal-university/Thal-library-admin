/**
 * Book serial numbers (Sr No) — the number written inside each book.
 *
 *   UOS (University of Sargodha, sub campus Bhakkar) books: the number + ".u"  e.g. 173.u
 *   TUB (Thal University Bhakkar) books:                    the plain number   e.g. 1095
 *   A second copy that shares a number:                     number-copy        e.g. 178-2, 632-15.u
 *
 * Pure functions only — safe on the server and in the browser.
 */

export const CAMPUSES = [
  ['UOS', 'UOS — University of Sargodha (ends in .u)'],
  ['TUB', 'TUB — Thal University Bhakkar'],
]

const NUMBER_RE = /^\d+(-\d+)?$/

/** Split a stored Sr No into its campus and the number part, e.g. "173.u" -> { campus: 'UOS', number: '173' }. */
export function parseSrNo(srNo) {
  const s = String(srNo ?? '').trim()
  if (!s) return { campus: '', number: '' }
  if (/\.u$/i.test(s)) return { campus: 'UOS', number: s.replace(/\.u$/i, '') }
  return { campus: 'TUB', number: s }
}

/** Build the stored Sr No from a campus and the number the librarian typed. */
export function formatSrNo(campus, number) {
  const n = String(number ?? '').trim().replace(/\.u$/i, '')
  if (!n) return ''
  return campus === 'UOS' ? `${n}.u` : n
}

/** True when the typed number looks like 173 or 178-2. */
export function isValidSrNumber(number) {
  return NUMBER_RE.test(String(number ?? '').trim().replace(/\.u$/i, ''))
}

/** Sort key: UOS books first, then TUB, each by number, then by copy. */
export function srNoSortKey(srNo) {
  const { campus, number } = parseSrNo(srNo)
  const m = /^(\d+)(?:-(\d+))?$/.exec(number)
  if (!m) return [2, Number.MAX_SAFE_INTEGER, 0]
  return [campus === 'UOS' ? 0 : 1, Number(m[1]), Number(m[2] || 0)]
}

export function compareSrNo(a, b) {
  const ka = srNoSortKey(a)
  const kb = srNoSortKey(b)
  return ka[0] - kb[0] || ka[1] - kb[1] || ka[2] - kb[2]
}

/** The next unused number for a campus: one more than the highest number already used there. */
export function nextSrNumber(books, campus) {
  let max = 0
  for (const book of books) {
    const { campus: c, number } = parseSrNo(book.sr_no)
    if (c !== campus) continue
    const m = /^(\d+)/.exec(number)
    if (m) max = Math.max(max, Number(m[1]))
  }
  return String(max + 1)
}

/** Normalised form used to spot duplicates ("  173.U " and "173.u" are the same). */
export function srNoKey(srNo) {
  const { campus, number } = parseSrNo(srNo)
  return number ? `${campus}:${number.toLowerCase()}` : ''
}
