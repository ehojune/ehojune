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
