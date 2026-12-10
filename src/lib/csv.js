import { adjMinutes, compare } from './calc'
import { toHHMM } from './time'

const r = (n) => (n == null ? '' : Math.round(n))

export function daysToCsv(list) {
  const head = ['Date', 'My In', 'My Out', 'Adjust (min)', 'My Total (min)', 'Company In', 'Company Out', 'Company Total (min)', 'Diff (min)', 'In gap (min)', 'Out gap (min)', 'Note']
  const rows = list.map((d) => {
    const c = compare(d)
    return [d.date, toHHMM(d.in), toHHMM(d.out), adjMinutes(d), r(c.mine), d.companyIn, d.companyOut, r(c.comp), r(c.totalDiff), r(c.inGap), r(c.outGap), d.note]
  })
  return [head, ...rows].map((row) => row.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
}

export function download(filename, text, type = 'text/csv') {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = Object.assign(document.createElement('a'), { href: url, download: filename })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
