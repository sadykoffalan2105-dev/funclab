import type { ComponentChildren } from 'preact'

/** Small formula setter for school algebra: \frac \sqrt \abs ^ _ and \t{key}{...} for coloured parameters. */
const SYM: Record<string, string> = { pm: '±', cdot: '·', times: '×', le: '≤', ge: '≥', ne: '≠', in: '∈', infty: '∞', to: '→', approx: '≈', Delta: 'Δ', pi: 'π', cup: '∪', R: 'ℝ', lt: '<', gt: '>', deg: '°', quad: '\u2003', emptyset: '∅', Rightarrow: '⇒', sum: 'Σ', chi: 'χ', alpha: 'α', sigma: 'σ', bar: '' }
const REL = /[=<>≤≥≠≈∈→⇒]/, BIN = /[+\u2212±·×∪]/

type Tok = string
const lex = (s: string): Tok[] => s.replace(/\{,\}/g, ',').match(/\\[a-zA-Z]+|\\,|[{}^_]|\d+(?:[.,]\d+)?|\s+|./g) ?? []

class P {
  i = 0
  constructor(public k: Tok[], public wrap = false) {}
  group(): ComponentChildren { if (this.k[this.i] === '{') { this.i++; const r = this.seq('}'); this.i++; return r } return this.atom() }
  rawGroup(): string { this.i++; let s = '', d = 1; while (this.i < this.k.length) { const c = this.k[this.i++]; if (c === '{') d++; if (c === '}' && --d === 0) break; s += c } return s }
  seq(end?: string): ComponentChildren {
    const out: ComponentChildren[] = [], br = this.wrap && end === undefined; let last = '', run = 0
    while (this.i < this.k.length && this.k[this.i] !== end) {
      const c = this.k[this.i]
      if (c === '^' || c === '_') { this.i++; const g = this.group(); out.push(c === '^' ? <sup>{g}</sup> : <sub>{g}</sub>); last = c } else {
        // a minus after "=", "(", ";" or at the very start is a sign, not an operation
        const sp = /^\s+$/.test(c), sign = (last === '' && out.length === 0) || /^[=<>≤≥≠≈(;,\[:]$/.test(last) || /^\\(le|ge|ne|lt|gt|to|approx|Rightarrow|cup)$/.test(last)
        if (br && run > 3 && (REL.test(c) || /^\\(le|ge|ne|lt|gt|approx|Rightarrow)$/.test(c))) { out.push(<wbr />); run = 0 }
        out.push(this.atom(sign)); if (!sp) { last = c; run++ }
      }
    }
    return out
  }
  atom(first = false): ComponentChildren {
    const c = this.k[this.i++]
    if (c === undefined || /^\s+$/.test(c)) return null
    if (c === '{') { const r = this.seq('}'); this.i++; return r }
    if (c[0] === '\\') {
      const n = c.slice(1)
      if (n === ',') return '\u202f'
      if (n === 'frac') { const a = this.group(), b = this.group(); return <span class="fx-frac"><span>{a}</span><span>{b}</span></span> }
      if (n === 'sqrt') return <span class="fx-sqrt"><svg viewBox="0 0 10 20" preserveAspectRatio="none" aria-hidden="true"><path d="M.4 12.2 2.8 10.6 5.6 18.6 9.6 .9H11" fill="none" stroke="currentColor" stroke-width="1.35" vector-effect="non-scaling-stroke" /></svg><span>{this.group()}</span></span>
      if (n === 'abs') return <span class="fx-abs">{this.group()}</span>
      if (n === 't') { const key = this.rawGroup(); return <span class={'fx-t p-' + key} data-p={key}>{this.group()}</span> }
      if (n === 'text') return <span class="fx-text">{this.rawGroup()}</span>
      if (n === 'bar') return <span class="fx-bar">{this.group()}</span>
      const s = SYM[n] ?? n
      return REL.test(s) ? <span class="fx-rel">{s}</span> : BIN.test(s) ? <span class="fx-bin">{s}</span> : <span>{s}</span>
    }
    if (c === '-') return <span class={first ? '' : 'fx-bin'}>−</span>
    if (REL.test(c)) return <span class="fx-rel">{c === '<' ? '<' : c}</span>
    if (BIN.test(c)) return <span class={first ? '' : 'fx-bin'}>{c}</span>
    if (c === ';' || c === ',') return <span class="fx-sep">{c}</span>
    if (/[a-zA-Z]/.test(c)) return <i class={c === 'f' ? 'fx-f' : ''}>{c}</i>
    return <span>{c}</span>
  }
}
export const plain = (f: string) => f.replace(/\\t\{\w+\}\{([^}]*)\}/g, '$1').replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '($1)/($2)').replace(/\\sqrt\{([^}]*)\}/g, '√($1)').replace(/\\abs\{([^}]*)\}/g, '|$1|').replace(/\^\{?2\}?/g, '²').replace(/\^\{?3\}?/g, '³').replace(/\\text\{([^}]*)\}/g, '$1').replace(/\\([a-zA-Z]+)/g, (_, n) => SYM[n] ?? n).replace(/[{}]/g, '').replace(/-/g, '−')

export function Fx({ f, big }: { f: string; big?: boolean }) {
  return <span class={'fx' + (big ? ' fx-big' : '')} role="math" aria-label={plain(f)}><span aria-hidden="true">{new P(lex(f), !big && plain(f).length > 24).seq()}</span></span>
}
