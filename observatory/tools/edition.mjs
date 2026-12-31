// Dependency-free, deterministic SVG and Markdown. Inputs are plain text, never code.
export function edition(d, key = d.date) {
  const {date, items} = d
  const validDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s) && new Date(s).toISOString().startsWith(s)
  const check = (yes, why) => { if (!yes) throw Error(`${date} ${why}`) }
  const second = key !== date
  check(!second || key === date.replaceAll('-','_')+'_2', 'invalid issue path')
  const str = (s, n = 128) => typeof s === 'string' && s.length > 0 && s.length <= n &&
    !/[\u0000-\u001f<>\[\]|`\\\u202a-\u202e\u2066-\u2069]|https?:\/\/|@/.test(s)
  const url = s => typeof s === 'string' && /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}\/[^\s<>"'\\\[\]@]+$/i.test(s) &&
    !/[?&](token|key|access_token|signature|auth|utm_\w+)=|\.slack\.com\/|notion\.so\/|localhost/i.test(s)
  const pad = n => String(n).padStart(2,'0')
  const count = key => items.filter(t => t.section === key).length
  const ai = count('ai'), papers = count('paper'), focus = count('focus')
  const conf = items.filter(t => t.kind === '학회 초록').length
  check(validDate(date) && ai === 5 && papers >= 2 && papers <= 4 && focus >= 1 &&
    ai + papers + focus === items.length, 'expected 5 AI, 2–4 papers and at least one extra focus paper')
  check(conf * 2 < papers + focus, 'conference items must be below half of all research')
  check(items.some(t=>t.section==='focus' && t.kind!=='학회 초록'),'require a separate focus paper')
  const seen = new Set()
  items.forEach((t, i) => {
    const where = `#${i+1} ${t.source}`
    check(t.section === (i < 5 ? 'ai' : i < 5 + papers ? 'paper' : 'focus'), `section order ${where}`)
    check(str(t.source,60) && str(t.kind,14) && str(t.metric,18) && str(t.label,30), `invalid labels ${where}`)
    check([t.title,t.note].every(lines => Array.isArray(lines) && lines.length === 2 && lines.every(x => str(x,42))), `card lines ${where}`)
    check(validDate(t.published) && t.published <= date && (t.section !== 'ai' || t.published === date || (t.check && t.extra && t.discussed === date)), `date ${where}`)
    check(!t.check || str(t.check,220),`source note ${where}`)
    check(url(t.url) && (!t.extra || url(t.extra)) && !seen.has(t.url.toLowerCase()), `URL ${where}`)
    seen.add(t.url.toLowerCase())
    if (t.section !== 'ai') check(/doi\.org\/10\.\d{4,9}\/|pubmed\.ncbi\.nlm\.nih\.gov\/\d+|arxiv\.org\/abs\/|\.org\/content\/10\./i.test(t.url) || t.check, `paper ID ${where}`)
    if (t.kind === '학회 초록') check(t.section !== 'ai' && validDate(t.presented) && t.check, `conference date ${where}`)
    else check(!t.presented && !/학회|포스터|구두 발표/.test(t.kind), `use 학회 초록 ${where}`)
    check(Array.isArray(t.body) && new Set(t.body).size >= 5 && t.body.every(s => str(s,260) && /[가-힣]/.test(s) && /[.?!]$/.test(s)), `five complete sentences ${where}`)
  })
  const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
  const width = s => [...s].reduce((n,c) => n + (c === ' ' ? .32 : /[0-9]/.test(c) ? .61 : /[A-Z]/.test(c) ? .74 : /[\x00-\x7f]/.test(c) ? .57 : 1), 0)
  const size = (s, cap, max) => Math.min(cap,Math.floor(max/width(s)))
  const type = (x,y,v,px,color,w=600,anchor='start',space=0) => `<text x="${x}" y="${y}" font-size="${px}" font-weight="${w}" text-anchor="${anchor}" fill="${color}" letter-spacing="${space}">${esc(v)}</text>`
  const box = (x,y,w,h,c,r=0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
  const dot = (x,y,r,c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
  const path = (d,c,w=2,o=1) => `<path d="${d}" stroke="${c}" stroke-width="${w}" opacity="${o}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
  const loop = (n,f) => Array.from({length:n},(_,i)=>f(i)).join('')
  const rot = (x,y,a,s) => `<g transform="rotate(${a} ${x} ${y})">${s}</g>`
  const oval = (x,y,rx,ry,col,w=2,o=1) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="none" stroke="${col}" stroke-width="${w}" opacity="${o}"/>`
  const svg = (h,b,alt) => `<svg xmlns="http://www.w3.org/2000/svg" width="1120" height="${h}" viewBox="0 0 1120 ${h}" role="img" font-family="Arial, 'Noto Sans KR', 'Noto Sans CJK KR', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif">\n<title>${esc(alt)}</title>\n${b}\n</svg>\n`
  const star = (x,y,c) => `<path d="M${x} ${y-15}q0 15 15 15q-15 0-15 15q0-15-15-15q15 0 15-15" fill="${c}"/>`
  const broader = second || items.some(t=>t.discussed || ['화제 글','해설','수학','암호 표준','공개 글','칼럼','기술 글','에세이'].includes(t.kind))
  const group = {ai:broader?'AI와 기술':'AI 뉴스',paper:'생물학·의학',focus:'관심 논문'}
  const palette = {ai:['#101F3E','#F8FAFF','#BBD1FF','#82E3FF','#294369','#FFBD70'],paper:['#F6F2E8','#173130','#3C615C','#006C61','#CCDBD2','#D3683B'],focus:['#12382F','#FFFDED','#C3E7D8','#B7F68A','#31584B','#FFD582']}
  const art = (t, c, b, a, f, bg) => {
    const line = (s,w=3,col=c) => path(s,col,w)
    const orbit = () => loop(6,i=>rot(150,118,i*30,oval(150,118,135,43,c,2,.82))) + dot(150,118,18,a)
    switch(t.art) {
      case 'ring':
        if (!/^\d+\s*\/\s*\d+$/.test(t.metric)) return orbit()
        const [part,total]=t.metric.split('/').map(Number)
        if (total < 2 || total > 24 || part > total) return orbit()
        return loop(total,i => rot(150,117,i*360/total,line('M150 22v34',Math.min(20,220/total),i<part?c:b))) + oval(150,117,45,45,f,2,.6)+star(150,117,a)
      case 'network':
        return loop(3,i=>loop(4,j=>line(`M45 ${42+i*75}L150 ${24+j*62}L255 ${45+(i%2)*142}`,2,b))) +
          loop(3,i=>dot(45,42+i*75,10,c)) + loop(4,i=>dot(150,24+i*62,11,c)) +
          line('M45 117L150 86L255 187',4,a)+dot(255,45,14,c)+dot(255,187,14,a)+dot(150,86,11,a)
      case 'routes':
        return line('M18 176H72Q92 176 112 156L213 55Q230 38 250 38H282',10) +
          line('M18 43H65Q87 43 109 65L214 170Q230 186 250 186H282',10,a)+
          [18,67,241,282].map((x,i)=>dot(x,[176,176,38,38][i],10,c)+dot(x,[43,43,186,186][i],10,a)).join('')+
          dot(158,113,23,f)+dot(158,113,14,b)+dot(158,113,7,f)
      case 'radar':
        return [38,71,105].map(r=>oval(150,117,r,r,c,2,.65)).join('')+
          loop(24,i=>rot(150,117,15*i,line('M150 7v7',2,f)))+
          loop(13,i=>rot(150,117,20+i*3,path('M150 117V15',c,5,(i+1)/17)))+
          line('M150 117l84-59',4,a)+dot(150,117,8,f)+dot(81,130,9,c)+dot(196,85,11,a)+dot(172,185,6,f)
      case 'audio':
        return loop(33,i => {
          const h=Math.round(7+Math.abs(Math.sin(i*.38)*Math.sin(i*.096))*(64+36*Math.cos(i*1.1)))
          return line(`M${6+i*9} ${117-h}v${2*h}`,5,i>18?a:c)
        })
      case 'bars': {
        const rows=t.bars
        check(rows?.length===2 && rows.every(([k,n])=>str(k,2) && Number.isFinite(n) && n>0 && n<=100),'percentage bars')
        const scale=218/Math.max(...rows.map(r=>r[1]))
        return line('M60 44V188H280',2,b)+rows.map(([k,n],i)=>{
          const w=n*scale, y=56+63*i
          return box(60,y,w,42,i?a:c,2)+type(48,y+30,k,24,f,700,'end')+
            type(w<96?70+w:50+w,y+30,n+'%',24,w<96?f:bg,700,w<96?'start':'end')
        }).join('')
      }
      case 'eeg':
        return loop(6,i=>line(`M10 ${25+i*36}h280`,1,b))+loop(8,i=>line(`M${24+36*i} 15v199`,1,b))+
          line('M9 118l19-5 15 10 17-19 11 18 17-12 10 7 14-40 16 96 15-150 14 181 15-131 9 62 12-32 11 22 12-11 22 8 17-11 15 9 18-5',5)+dot(143,23,9,a)
      case 'splice':
        check(str(t.exon,3), 'exon number')
        return line('M20 126H280',4,f)+line('M56 103L150 29 244 103',4,a)+line('M56 145L150 205 244 145',3,c)+
          [25,213].map(x=>box(x,101,62,50,c,4)).join('')+box(117,101,66,50,a,4)+type(150,136,t.exon,29,'#fff',700,'middle')
      case 'dna':
        return loop(20,i=>{
          const x = 12+i*14.5, y=Math.round(75*Math.cos(i*Math.PI/9.5))
          return line(`M${x} ${115-y}V${115+y}`,3,b)+dot(x,115-y,6,c)+dot(x,115+y,6,a)
        })
      default: return orbit()
    }
  }
  const dateText=date.replaceAll('-','.')
  const out={}
  const stats=`${group.ai} ${ai}건  ·  생물학과 의학 ${papers}건  ·  관심 논문 ${focus}편`
  const cover = box(0,0,1120,305,'#0D1B34') +
    loop(78,i=>dot(660+(i*71)%454,(i*i*29+51*i)%305,i%6===0?2:1,i%6===0?'#90B9CC':'#476884'))+
    rot(893,155,-28,loop(6,i=>oval(893,155,115+i*36,40+12*i,'#78DDF6',1.6,.33+i*.1))+dot(1069,113,13,'#FFBC61'))+
    dot(892,155,52,'#99F2D4')+dot(911,143,43,'#0D1B34')+star(939,135,'#FFD281')+star(729,61,'#F6FCFF')+
    type(48,64,(second?'EXTRA   /   ':'DAILY   /   ')+dateText,25,'#8CE6F2',700,'start',3)+
    type(44,172,'Observatory',86,'#FFFCEF',700,'start',-3)+type(48,251,stats,26,'#D8E5F4',600)
  out[`${key}/cover.svg`] = svg(305,cover,`${date} Observatory · ${stats}`)
  const shortTitle = t=>t.title.join(' ')
  const links = ['| 분야 | 기사와 논문 |','|---|---|',...items.map((t,i)=>`| ${group[t.section]} | [${pad(i+1)}　${shortTitle(t)}](#item-${pad(i+1)})${t.presented?' · 학회 초록':''} |`)].join('\n')
  const paperCount=papers+focus
  const md = [`# Observatory · ${date}${second?' · 특별호':''}`,`[![${stats}](cover.svg)](../)`,
    `[발행 목록](../)　[자료실](../docs/reference/)　[출처 기록](../docs/reference/${key}.json)`,
    broader ? `생물학·의학과 관심 논문 ${paperCount}건 중 학회 초록은 ${conf}건입니다. 원문 공개일과 화제가 된 날이 다르면 두 날짜를 구분합니다.` : `연구 ${paperCount}건 중 학회 초록 ${conf}건입니다. 날짜는 한국 시간 기준이며 논문에는 온라인 공개일을 함께 적었습니다.`, 
    links]
  for (const [i,t] of items.entries()) {
    const n=pad(i+1), title=shortTitle(t), id=`item-${n}`
    const [bg,fg,sub,c,b,a]=palette[t.section]
    const headlinePx=Math.min(...t.title.map(s=>size(s,63,637)))
    const notePx=Math.min(...t.note.map(s=>size(s,33,649)))
    check(headlinePx>=40 && notePx>=23 && size(t.label,23,324)>=16, `shorten card ${n}`)
    const data = box(0,0,1120,584,bg)+path('M45 92H1075M45 495H1075',b,2)+
      star(60,52,c)+type(90,62,group[t.section],27,c,750)+
      type(334,62,t.kind,25,sub,600)+type(1074,62,`OBSERVATORY     ${n} / ${pad(items.length)}`,21,fg,700,'end',1.5)+
      type(43,208,t.title[0],headlinePx,fg,800,'start',-1.4)+type(43,208+headlinePx*1.35,t.title[1],headlinePx,fg,800,'start',-1.4)+
      path('M48 338h57',a,5)+
      type(45,401,t.note[0],notePx,sub,500)+type(45,448,t.note[1],notePx,sub,500)+
      path('M714 132V455',b,2)+`<g transform="translate(746,118)">${art(t,c,b,a,fg,bg)}</g>`+
      type(895,401,t.metric,size(t.metric,49,326),c,750,'middle')+type(895,446,t.label,size(t.label,23,324),sub,550,'middle')+
      type(46,551,t.source,size(t.source,25,704),fg,600)+type(1075,551,t.published.replaceAll('-','.'),25,sub,600,'end',1)
    out[`${key}/${n}.svg`]=svg(584,data,`${title} · ${t.note.join(' ')} ${t.metric} · ${t.label}`)
    if (i===0 || items[i-1].section!==t.section) md.push(`## ${group[t.section]}`)
    md.push(`<a name="${id}"></a>\n\n### ${n}　${title}`,
      `![${t.note.join(' ')} ${t.metric} · ${t.label}](${n}.svg)`,
      `**${t.kind}**　${t.presented?`발표 ${t.presented} · 초록 공개 `:''}${t.published}${t.discussed && t.discussed!==t.published?' · [논의 '+date+']('+t.extra+')':''}　[${t.source}](${t.url})${t.extra && !(t.discussed && t.discussed!==t.published)?' · [추가 자료]('+t.extra+')':''}`,
      t.body.map(s=>`- ${s}`).join('\n'))
  }
  md.push(`[↑ 발행 목록](../) · [출처와 검증 기록](../docs/reference/${key}.json)`)
  out[`${key}/README.md`]=md.join('\n\n')+'\n'
  return out
}
