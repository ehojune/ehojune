import { readFileSync, readdirSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { edition } from './edition.mjs'

process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const ref='docs/reference'
const dates = readdirSync(ref).filter(f=>/^\d{4}-\d\d-\d\d\.json$/.test(f)).sort().reverse().map(f=>f.slice(0,10))
if (!dates.length) throw Error('No issues')
const pages=[], files={}, all = process.argv.includes('--all')
for (const date of dates) {
  const d=JSON.parse(readFileSync(ref+'/'+date+'.json','utf8'))
  if (d.date!==date) throw Error('Unexpected date '+date)
  if (all || date===dates[0] || !existsSync(date+'/README.md') || process.argv.includes(date)) {
    Object.assign(files,edition(d))
  }
  const lead=d.items[0].title.join(' '), focus=d.items.find(t=>t.section==='focus').title.join(' ')
  if (/[|<>\n\r\[\]]/.test(lead+focus)) throw Error('Invalid headline')
  pages.push({date, row:'| ['+date+']('+date+'/) | '+lead+' | '+focus+' |'})
}
const table=rows=>['| 날짜 | AI | 관심 논문 |','|---|---|---|',...rows.map(p=>p.row)].join('\n')
const years=[...new Set(dates.map(d=>d.slice(0,4)))]
const latest=dates[0]
files['README.md']=['# Observatory','[![패치노트](https://img.shields.io/badge/%ED%8C%A8%EC%B9%98%EB%85%B8%ED%8A%B8-changelog-5B5BD6)](../patch_notes/README.md)',
  '[!['+latest+' 최신호]('+latest+'/cover.svg)]('+latest+'/)',
  '매일 주요 AI 소식 5건과 생물학·의학 연구 2~4건을 소개합니다.  \n유전체학과 멀티오믹스에서 관심 논문을 한 편 이상 따로 고릅니다.',
  '## 최근 발행호',table(pages.slice(0,14)),
  '지난 호　'+years.map(y=>'['+y+'년]('+y+'/)').join(' · '),
  '[출처와 선별 기준](docs/reference/) · [프로필](../)'].join('\n\n')+'\n'
for (const year of years) {
  const rows=pages.filter(p=>p.date.startsWith(year+'-'))
  const months=[...new Set(rows.map(p=>p.date.slice(0,7)))]
  files[year+'/README.md']=['# Observatory · '+year,'[최근 발행호](../)',...months.map(m=>'## ['+m+']('+m.slice(-2)+'/) · '+rows.filter(p=>p.date.startsWith(m)).length+'호')].join('\n\n')+'\n'
  for (const m of months) files[year+'/'+m.slice(-2)+'/README.md']=['# Observatory · '+m,'[최근 발행호](../../) · [연간 목록](../)',table(rows.filter(p=>p.date.startsWith(m))).replaceAll('](','](../../')].join('\n\n')+'\n'
}
for (const [name,content] of Object.entries(files)) {
  if (name.includes('/')) mkdirSync(name.slice(0,name.lastIndexOf('/')),{recursive:true})
  if (!existsSync(name) || readFileSync(name,'utf8')!==content) writeFileSync(name,content,'utf8')
}
console.log(latest, Object.keys(files).length, 'files checked')
