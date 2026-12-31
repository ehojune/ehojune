import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {edition} from './edition.mjs'

function load() {
  return JSON.parse(readFileSync(new URL('../docs/reference/2026-12-31.json',import.meta.url)))
}

test('one cover, one card per article and a dated README',()=>{
  const d=load()
  const files=edition(d)
  assert.equal(Object.keys(files).length,d.items.length+2)
  assert.deepEqual(edition(d), files)
  for(const [i,item] of d.items.entries()) {
    const file=String(i+1).padStart(2,'0')+'.svg'
    assert.ok(files[d.date+'/'+file].startsWith('<svg'))
    const md=files[d.date+'/README.md']
    assert.ok(md.includes(']('+file+')') && md.includes(item.url))
  }
})

for(const [label,mutate] of [
  ['too few sentences',d=>d.items[0].body.length=4],
  ['less than five news items',d=>d.items.shift()],
  ['repeated study',d=>d.items[8].url=d.items[5].url],
  ['missing focus article',d=>d.items.pop()],
  ['off-date AI story',d=>d.items[0].published='2026-12-30'],
  ['unsafe text',d=>d.items[0].title[0]='<script>'],
  ['half conference presentations',d=>Object.assign(d.items[5],{kind:'학회 초록',presented:d.date})],
  ['missing presentation date',d=>delete d.items[7].presented],
  ['invalid source',d=>d.items[1].url='file:///data'],
]) test('reject '+label,()=>{
  const d=load()
  mutate(d)
  assert.throws(()=>edition(d))
})

test('special editions are independent and link to their own sources',()=>{
  const d=load(), key='2026_12_31_2'
  const generated=edition(d,key)
  assert.ok(Object.keys(generated).every(s=>s.startsWith(key+'/')))
  assert.ok(generated[key+'/README.md'].includes('reference/'+key+'.json'))
  assert.throws(()=>edition(d,'../other'))
})

test('a resurfaced post needs evidence of current discussion',()=>{
  const d=load()
  const t=d.items[0]
  Object.assign(t,{kind:'화제 글',published:'2026-12-01',discussed:d.date,check:'당일 토론을 확인했다.'})
  assert.throws(()=>edition(d))
  t.extra='https://example.org/discussion'
  const md=edition(d)[d.date+'/README.md']
  assert.ok(md.includes('논의 '+d.date))
})

test('science coverage can include a data release and a conference report',()=>{
  const d=load()
  Object.assign(d.items[6],{kind:'데이터 공개',url:'https://example.org/data',check:'공개일을 확인했다.'})
  assert.ok(edition(d)[d.date+'/README.md'].includes('데이터 공개'))
})
