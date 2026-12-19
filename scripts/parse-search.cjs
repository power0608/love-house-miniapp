const fs = require('fs')
const raw = fs.readFileSync('C:/Users/yhy20/AppData/Local/Temp/trae/toolcall-output/bbc77ef5-c1f8-4bcd-8dc7-0ee97a4998b7.txt', 'utf8')
const start = raw.indexOf('{')
const outer = JSON.parse(raw.slice(start, raw.lastIndexOf('}') + 1))
const arr = Array.isArray(outer) ? outer : [outer]
const inner = JSON.parse(arr[0].text ?? arr[0])
const results = inner.data.results
const out = []
for (const r of results) {
  const c = r.content || ''
  for (const kw of ['is_anonymous', '匿名用户', 'signUp']) {
    let idx = c.indexOf(kw)
    let n = 0
    while (idx !== -1 && n < 2 && out.length < 12) {
      out.push('[' + r.url + '] ...' + c.slice(Math.max(0, idx - 200), idx + 300).replace(/\s+/g, ' ') + '...')
      idx = c.indexOf(kw, idx + 1)
      n++
    }
  }
}
console.log(out.join('\n\n====\n\n') || ('no matches in ' + results.length))
