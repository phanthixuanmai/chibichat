const ESC: Record<string, string> = {
  n: '\n',
  t: '\t',
  r: '\r',
  b: '\b',
  f: '\f',
  '"': '"',
  '\\': '\\',
  '/': '/'
}

export class SpeechStreamExtractor {
  private buf = ''
  private pos = 0
  private state: 'seek' | 'string' | 'done' = 'seek'
  private escaped = false

  feed(chunk: string): string {
    this.buf += chunk
    if (this.state === 'seek') {
      const m = /"speech"\s*:\s*"/.exec(this.buf)
      if (!m) return ''
      this.pos = m.index + m[0].length
      this.state = 'string'
    }

    let out = ''
    while (this.state === 'string' && this.pos < this.buf.length) {
      const ch = this.buf[this.pos]
      if (this.escaped) {
        if (ch === 'u') {
          if (this.pos + 5 > this.buf.length) break
          const code = parseInt(this.buf.slice(this.pos + 1, this.pos + 5), 16)
          if (!Number.isNaN(code)) out += String.fromCharCode(code)
          this.pos += 5
        } else {
          out += ESC[ch] ?? ch
          this.pos += 1
        }
        this.escaped = false
        continue
      }
      if (ch === '\\') {
        this.escaped = true
        this.pos++
      } else if (ch === '"') {
        this.state = 'done'
        this.pos++
      } else {
        out += ch
        this.pos++
      }
    }
    return out
  }
}
