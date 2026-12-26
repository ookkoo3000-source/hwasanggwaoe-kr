/* nation.js — 전국 중학교 페이지 (화상과외.kr 본 사이트), 2026-12-26
   데이터: data/nat/*.json (시도교육청별 나이스 수집본)
   페이지: /schools.html(전국) → /region/<시도>.html → /region/<시도>-<시군구>.html → /school/<학교>.html
   사용(run.cjs): await NATION.prepare('hwasang')  → KIT.sites.hwasang.extraPages 에 페이지 등록 */
(() => {
const { SRC, f } = KIT;
const NEIS = 'https://open.neis.go.kr/';
const md = (d) => +d.slice(4, 6) + '월 ' + +d.slice(6) + '일';
const gender = (c) => c === '남' ? '남학교' : c === '여' ? '여학교' : '남녀공학';
const sn = (n) => n.replace(/학교$/, '');
const cls = (s) => Object.values(s.byG || {}).reduce((x, y) => x + y, 0);

const SIDO_FIX = { '인천': '인천광역시', '경기': '경기도', '강원도': '강원특별자치도', '충북': '충청북도', '충남': '충청남도', '경남': '경상남도', '전라북도': '전북특별자치도', '제주도': '제주특별자치도' };
const SHORT = { '서울특별시': '서울', '부산광역시': '부산', '대구광역시': '대구', '인천광역시': '인천', '광주광역시': '광주', '대전광역시': '대전', '울산광역시': '울산', '세종특별자치시': '세종', '경기도': '경기', '강원특별자치도': '강원', '충청북도': '충북', '충청남도': '충남', '전북특별자치도': '전북', '전라남도': '전남', '경상북도': '경북', '경상남도': '경남', '제주특별자치도': '제주' };
const METRO = new Set(['서울', '부산', '대구', '인천', '광주', '대전', '울산', '세종']);
const ORDER = ['서울', '부산', '대구', '인천', '광주', '대전', '울산', '세종', '경기', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주'];
const PSLUG = { 서울: 'seoul', 부산: 'busan', 대구: 'daegu', 인천: 'incheon', 광주: 'gwangju', 대전: 'daejeon', 울산: 'ulsan', 세종: 'sejong', 경기: 'gyeonggi', 강원: 'gangwon', 충북: 'chungbuk', 충남: 'chungnam', 전북: 'jeonbuk', 전남: 'jeonnam', 경북: 'gyeongbuk', 경남: 'gyeongnam', 제주: 'jeju' };
const PFULL = { 서울: '서울특별시', 부산: '부산광역시', 대구: '대구광역시', 인천: '인천광역시', 광주: '광주', 대전: '대전광역시', 울산: '울산광역시', 세종: '세종특별자치시', 경기: '경기도', 강원: '강원특별자치도', 충북: '충청북도', 충남: '충청남도', 전북: '전북특별자치도', 전남: '전남', 경북: '경상북도', 경남: '경상남도', 제주: '제주특별자치도' };

/* 한글 → 로마자 (주소용 간이 표기) */
const I = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h'];
const V = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'];
const Fz = ['', 'k', 'k', 'k', 'n', 'n', 'n', 't', 'l', 'k', 'm', 'l', 'l', 'l', 'p', 'l', 'm', 'p', 'p', 't', 't', 'ng', 't', 't', 'k', 't', 'p', 't'];
const rom = (w) => [...w].map(ch => { const c = ch.charCodeAt(0) - 0xAC00; if (c < 0 || c > 11171) return ch; return I[Math.floor(c / 588)] + V[Math.floor((c % 588) / 28)] + Fz[c % 28]; }).join('').replace(/[^a-z0-9]/g, '');
const regSlug = (prov, t1) => { const m = t1.match(/^(.+?)(시|군|구)$/); const tail = m ? { 시: 'si', 군: 'gun', 구: 'gu' }[m[2]] : ''; return PSLUG[prov] + '-' + rom(m ? m[1] : t1) + (tail ? '-' + tail : ''); };

/* 데이터 읽고 지역 붙이기 */
const load = async () => {
  const files = (await fs.readdir(G + 'data/nat')).filter(x => x.endsWith('.json')).sort();
  const list = []; for (const x of files) list.push(...JSON.parse(await fs.readFile(G + 'data/nat/' + x, 'utf8')));
  for (const s of list) {
    let t = (s.gu || '').split(' '); if (SIDO_FIX[t[0]]) t[0] = SIDO_FIX[t[0]];
    let prov = SHORT[t[0]];
    if (!prov && /전남광주/.test(t[0])) prov = /구$/.test(t[1] || '') ? '광주' : '전남';
    if (!prov) { s.skip = true; continue; }
    if (prov === '세종') t = [t[0], '세종시'];
    s.prov = prov; s.t1 = t[1]; s.gu = PFULL[prov] + ' ' + t[1];
    s.glf = prov === '세종' ? '세종' : prov + ' ' + t[1];
    s.reg = prov === '세종' ? 'sejong' : regSlug(prov, t[1]);
    if (!s.sido || /전남광주/.test(s.sido)) s.sido = PFULL[prov];
  }
  const L = list.filter(s => !s.skip && s.t1);
  const nm = {}; for (const s of L) nm[s.name] = (nm[s.name] || 0) + 1; for (const s of L) s.dupName = nm[s.name] > 1;
  // 도 지역 이름이 다른 도와 겹치면 앞에 도 이름을 붙인다 (예: 강원 고성군 / 경남 고성군)
  const byName = {}; for (const s of L) if (!METRO.has(s.prov)) (byName[s.t1] ||= new Set()).add(s.prov);
  for (const s of L) s.gl = METRO.has(s.prov) || (byName[s.t1] && byName[s.t1].size > 1) ? s.glf : s.t1;
  // 같은 지역 비교
  const byReg = {}; for (const s of L) (byReg[s.reg] ||= []).push(s);
  for (const s of L) {
    const peers = byReg[s.reg].map(p => ({ code: p.code, name: p.name, fond: p.fond, coedu: p.coedu, fin: p.fin }));
    const w = peers.filter(p => p.fin), own = s.fin;
    s.peers = peers; s.near = peers.filter(p => p.code !== s.code).map(p => p.name);
    s.peerStat = { total: peers.length, withFin: w.length, rank: own ? 1 : null, earlier: own ? w.filter(p => p.fin < own).length : 0, later: own ? w.filter(p => p.fin > own).length : 0, sameDay: own ? w.filter(p => p.fin === own).length : 0, first: w.map(p => p.fin).sort()[0] || null, last: w.map(p => p.fin).sort().pop() || null };
    s.eng = s.eng || ''; s.byG = s.byG || {}; s.hours = s.hours || {}; s.subs = s.subs || {}; s.exams = s.exams || []; s.opened = s.opened || '2000';
  }
  return { L, byReg };
};

const tbl = (head, rows) => `<div class="x-tw"><table class="x-tbl"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const faqHtml = (faq) => `<section class="x-blk x-white"><div class="wrap"><div class="x-sh"><span>FAQ</span><h2>자주 묻는 질문</h2></div><div class="x-faq">${faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></div></section>`;
const faqLd = (faq) => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
const crumbLd = (origin, items) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([n, p], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: origin + '/' + p })) });
const endHtml = (h, topic) => `<p class="x-src" style="text-align:center;margin:0 0 28px">자료: ${SRC(NEIS, '나이스 교육정보 개방 포털')}, 2026-12-26 조회</p><section class="x-end"><div class="wrap"><h2>${h}</h2><div class="x-cta" style="justify-content:center"><a class="x-btn g" href="/contact.html?topic=${encodeURIComponent(topic)}#form">무료 체험 신청 →</a><button type="button" class="x-btn o" data-chat>실시간 채팅</button></div></div></section>`;
const finSpan = (L) => { const w = L.filter(s => s.fin).map(s => s.fin).sort(); return { n: w.length, first: w[0], last: w[w.length - 1] }; };
const days = (a, b) => Math.round((new Date(b.replace(/(\d{4})(\d\d)(\d\d)/, '$1-$2-$3')) - new Date(a.replace(/(\d{4})(\d\d)(\d\d)/, '$1-$2-$3'))) / 864e5);

/* 시군구 페이지: 학교 목록 */
const regPage = (o, reg, list, provPath) => {
  const s0 = list[0], label = s0.glf, g = s0.gl, file = 'region/' + reg + '.html';
  const w = list.filter(s => s.fin).sort((a, b) => a.fin.localeCompare(b.fin));
  const pri = list.filter(s => s.fond === '사립').length, girls = list.filter(s => s.coedu === '여').length, boys = list.filter(s => s.coedu === '남').length;
  const big = list.slice().sort((a, b) => cls(b) - cls(a))[0];
  const tt = list.filter(s => s.week && s.week['수학']);
  const m4 = tt.filter(s => s.week['수학'] >= 4).length;
  const lead = [w.length ? `${label} 중학교 ${list.length}곳 중 ${w.length}곳이 2학기 기말(1·2학년) 날짜를 나이스에 올렸어요. 가장 빠른 곳은 ${sn(w[0].name)}(${md(w[0].fin)}), 가장 늦은 곳은 ${sn(w[w.length - 1].name)}(${md(w[w.length - 1].fin)})예요.` : `${label} 중학교 ${list.length}곳은 나이스에 2학기 기말 날짜를 올리지 않았어요.`, cls(big) ? `학급이 가장 많은 학교는 ${sn(big.name)}(${cls(big)}학급)예요.` : '', tt.length ? `시간표를 올린 ${tt.length}곳 중 2학년 수학이 주 4시간 이상인 학교는 ${m4}곳이에요.` : ''].filter(Boolean).join(' ');
  const rows = list.slice().sort((a, b) => (a.fin || '9').localeCompare(b.fin || '9') || a.name.localeCompare(b.name)).map(s => [`<a href="/school/${SCHOOL.slug(s)}.html"><b>${sn(s.name)}</b></a>`, s.fond + ' · ' + gender(s.coedu), cls(s) ? cls(s) + '학급' : '-', s.fin ? md(s.fin) : '미공개', s.week && s.week['수학'] ? `${s.week['국어'] || '-'}·${s.week['수학']}·${s.week['영어'] || '-'}` : '-']);
  const faq = [];
  if (w.length) faq.push([`${label}에서 2학기 기말이 가장 빠른 중학교는?`, `2026학년도 기준 ${sn(w[0].name)}가 ${md(w[0].fin)}에 시작했어요. 같은 날 시작한 학교는 ${w.filter(s => s.fin === w[0].fin).length}곳이에요.`]);
  faq.push([`${label} 중학교는 몇 곳이에요?`, `나이스 기준 ${list.length}곳이에요. 공립 ${list.filter(s => s.fond === '공립').length}곳, 사립 ${pri}곳${girls ? ', 여학교 ' + girls + '곳' : ''}${boys ? ', 남학교 ' + boys + '곳' : ''}이에요.`]);
  faq.push([`학교별 페이지에는 무엇이 있어요?`, `학교마다 시험 일정, 학년별 주당 수업 시간, 선택 과목, 같은 지역 학교와 기말 날짜 비교를 정리했어요.`]);
  faq.push([`${label} 학생도 화상과외를 받을 수 있어요?`, `네. 집에서 노트북이나 태블릿으로 1:1 수업을 받아요. 중등 시간당 ${f(RATE_K12.online[1])}이에요.`]);
  const prov = s0.prov;
  const crumb = `<a href="/schools.html">전국 중학교</a> › ${provPath ? `<a href="/${provPath}">${prov}</a> › ` : ''}${provPath ? s0.t1 : label}`;
  const title = [`${label} 중학교 과외 | ${list.length}곳 시험 일정·시간표 비교 | ${o.siteName}`, `${label} 중학교 ${list.length}곳 | 2학기 기말 날짜·국수영 시간 | ${o.siteName}`][list.length % 2];
  const body = `<div class="x-sp"><section class="x-hero"><div class="wrap"><div class="x-crumb">${crumb}</div><span class="x-eye">${label} · 중학교 ${list.length}곳 · 나이스 자료</span><h1>${label} 중학교,<br><em>학교별 시험 일정</em></h1><p class="x-sub">${lead}</p></div></section>
<section class="x-blk"><div class="wrap"><div class="x-sh"><span>SCHOOLS</span><h2>${label} 중학교 ${list.length}곳</h2><p>2학기 기말이 빠른 순서예요. 국·수·영은 2학년 주당 시간이에요.</p></div>${tbl(['학교', '구분', '학급', '2학기 기말', '국·수·영'], rows)}</div></section>
${faqHtml(faq)}${endHtml(`${label} 중학생, 학교 일정에 맞춰 준비해요`, label + ' 중등')}</div>`;
  const ld = [['전국 중학교', 'schools.html']]; if (provPath) ld.push([prov, provPath]); ld.push([label, file]);
  return { file, path: '/' + file, cls: 'x-home', title, desc: `${label} 중학교 ${list.length}곳의 2026학년도 2학기 기말 날짜, 학급 수, 2학년 국어·수학·영어 주당 시간을 나이스 자료로 비교했어요.`, body, jsonld: [faqLd(faq), crumbLd(o.origin, ld)] };
};

/* 시도 페이지: 시군구 목록 */
const provPage = (o, prov, regs) => {
  const all = regs.flatMap(r => r[1]), file = 'region/' + PSLUG[prov] + '.html', F = finSpan(all);
  const rows = regs.slice().sort((a, b) => b[1].length - a[1].length).map(([reg, L]) => { const x = finSpan(L); return [`<a href="/region/${reg}.html"><b>${L[0].t1}</b></a>`, L.length + '곳', x.n + '곳', x.n ? md(x.first) : '-', x.n ? md(x.last) : '-']; });
  const top = regs.slice().sort((a, b) => b[1].length - a[1].length)[0];
  const faq = [
    [`${prov} 중학교는 몇 곳이에요?`, `나이스 기준 ${all.length}곳이에요. 중학교가 가장 많은 곳은 ${top[1][0].t1}(${top[1].length}곳)예요.`],
    F.n ? [`${prov}에서 2학기 기말이 가장 빠른 학교는?`, (() => { const w = all.filter(s => s.fin).sort((a, b) => a.fin.localeCompare(b.fin)); return `${sn(w[0].name)}(${w[0].t1})가 ${md(w[0].fin)}에 시작했어요. 가장 늦은 학교는 ${sn(w[w.length - 1].name)}(${md(w[w.length - 1].fin)})예요.`; })()] : [`${prov} 학교 시험 날짜는 어디서 봐요?`, '이 지역은 나이스에 2학기 기말 날짜를 올린 학교가 적어요. 학교 홈페이지 공지를 함께 확인해요.'],
    ['시험 날짜는 어디서 가져왔어요?', '학교가 나이스 교육정보 개방 포털에 올린 2026학년도 학사일정이에요. 학교가 올리지 않은 경우는 미공개로 적었어요.'],
    ['수업료는 얼마예요?', `중등 화상과외는 시간당 ${f(RATE_K12.online[1])}이에요. 체험 수업은 무료예요.`],
  ];
  const body = `<div class="x-sp"><section class="x-hero"><div class="wrap"><div class="x-crumb"><a href="/schools.html">전국 중학교</a> › ${prov}</div><span class="x-eye">${prov} · 중학교 ${all.length}곳 · ${regs.length}개 시군구</span><h1>${prov} 중학교 ${all.length}곳,<br><em>지역별 시험 일정</em></h1><p class="x-sub">${F.n ? `${prov} 중학교 ${all.length}곳 중 ${F.n}곳이 2학기 기말(1·2학년) 날짜를 나이스에 올렸어요. 가장 빠른 학교는 ${md(F.first)}, 가장 늦은 학교는 ${md(F.last)}로 ${days(F.first, F.last)}일 차이가 나요.` : `${prov} 중학교 ${all.length}곳을 지역별로 모았어요.`} 지역을 골라 학교를 찾아보세요.</p></div></section>
<section class="x-blk"><div class="wrap"><div class="x-sh"><span>BY AREA</span><h2>${prov} 시군구별 중학교</h2><p>기말 공개는 나이스에 1·2학년 2학기 기말 날짜를 올린 학교 수예요.</p></div>${tbl(['지역', '중학교', '기말 공개', '가장 빠른 기말', '가장 늦은 기말'], rows)}</div></section>
${faqHtml(faq)}${endHtml(`${prov} 중학생, 학교 일정에 맞춰 준비해요`, prov + ' 중등')}</div>`;
  return { file, path: '/' + file, cls: 'x-home', title: `${prov} 중학교 과외 | ${all.length}곳 지역별 시험 일정·시간표 | ${o.siteName}`, desc: `${prov} ${regs.length}개 지역 중학교 ${all.length}곳의 2026학년도 2학기 기말 날짜와 학교별 시간표를 나이스 자료로 정리했어요. 학교별 국어·수학·영어 1:1 화상과외.`, body, jsonld: [faqLd(faq), crumbLd(o.origin, [['전국 중학교', 'schools.html'], [prov, file]])] };
};

/* 전국 페이지 */
const natPage = (o, byProv, L) => {
  const F = finSpan(L);
  const rows = ORDER.filter(p => byProv[p]).map(p => { const all = byProv[p].flatMap(r => r[1]), x = finSpan(all); const href = byProv[p].length === 1 ? `/region/${byProv[p][0][0]}.html` : `/region/${PSLUG[p]}.html`; return [`<a href="${href}"><b>${p}</b></a>`, all.length + '곳', x.n + '곳', x.n ? md(x.first) : '-', x.n ? md(x.last) : '-']; });
  const w = L.filter(s => s.fin).sort((a, b) => a.fin.localeCompare(b.fin));
  const faq = [
    ['전국 중학교 페이지는 몇 곳이에요?', `나이스 학교기본정보 기준 중학교 ${L.length}곳을 모두 정리했어요.`],
    ['시험 날짜는 어디서 가져왔어요?', '학교가 나이스 교육정보 개방 포털에 올린 2026학년도 학사일정이에요. 학교가 올리지 않은 경우는 미공개로 적었어요.'],
    ['2학기 기말이 가장 빠른 학교와 늦은 학교는?', `${sn(w[0].name)}(${w[0].glf})가 ${md(w[0].fin)}, ${sn(w[w.length - 1].name)}(${w[w.length - 1].glf})가 ${md(w[w.length - 1].fin)}에 시작했어요.`],
    ['수업료는 얼마예요?', `중등 화상과외는 시간당 ${f(RATE_K12.online[1])}이에요. 체험 수업은 무료예요.`],
  ];
  const body = `<div class="x-sp"><section class="x-hero"><div class="wrap"><div class="x-crumb"><a href="/">홈</a> › <a href="/middle.html">중등</a> › 전국 중학교</div><span class="x-eye">전국 · 중학교 ${L.length}곳 · 나이스 자료</span><h1>전국 중학교 ${L.length}곳,<br><em>학교별 시험 일정과 시간표</em></h1><p class="x-sub">전국 중학교 ${L.length}곳 중 ${F.n}곳이 2학기 기말(1·2학년) 날짜를 나이스에 올렸어요. 시도를 고르면 시군구, 학교 순서로 찾을 수 있어요.</p>
<div class="x-cta"><a class="x-btn p" href="/contact.html?topic=${encodeURIComponent('중등')}#form"><span>무료 체험 신청 →</span></a><a class="x-btn s" href="/price.html">수업료 보기</a></div></div></section>
<section class="x-blk"><div class="wrap"><div class="x-sh"><span>BY REGION</span><h2>시도별 중학교와 2학기 기말</h2><p>기말 공개는 나이스에 1·2학년 2학기 기말 날짜를 올린 학교 수예요.</p></div>${tbl(['시도', '중학교', '기말 공개', '가장 빠른 기말', '가장 늦은 기말'], rows)}</div></section>
${faqHtml(faq)}${endHtml('우리 아이 학교 일정에 맞춰 준비해요', '중등')}</div>`;
  return { file: 'schools.html', path: '/schools.html', cls: 'x-home', title: `전국 중학교 과외 | ${L.length}곳 학교별 시험 일정·시간표 | ${o.siteName}`, desc: `전국 중학교 ${L.length}곳의 2026학년도 시험 일정, 2학기 기말 날짜, 학년별 주당 수업 시간을 나이스 자료로 정리했어요. 학교별 국어·수학·영어 1:1 화상과외.`, body, jsonld: [faqLd(faq), crumbLd(o.origin, [['전국 중학교', 'schools.html']])] };
};

globalThis.NATION = {
  load, ORDER, PSLUG,
  prepare: async (key = 'hwasang') => {
    const { L, byReg } = await load();
    const B = SITES[key]; const o = { origin: B.origin, siteName: B.name };
    const byProv = {}; for (const [reg, list] of Object.entries(byReg)) (byProv[list[0].prov] ||= []).push([reg, list]);
    const slugOf = Object.fromEntries(L.map(s => [s.code, SCHOOL.slug(s)]));
    const pages = [() => natPage(o, byProv, L)];
    globalThis.NATION_PROVS = ORDER.filter(p => byProv[p]).map(p => [p + ' ' + byProv[p].reduce((a, r) => a + r[1].length, 0) + '곳', byProv[p].length === 1 ? '/region/' + byProv[p][0][0] + '.html' : '/region/' + PSLUG[p] + '.html']);
    for (const [prov, regs] of Object.entries(byProv)) {
      const provPath = regs.length > 1 ? 'region/' + PSLUG[prov] + '.html' : null;
      if (provPath) pages.push(() => provPage(o, prov, regs));
      for (const [reg, list] of regs) {
        pages.push(() => regPage(o, reg, list, provPath));
        for (const S of list) pages.push(() => SCHOOL.PAGE(S, B.domain, {
          crumb: `<a href="/schools.html">전국 중학교</a> › ${provPath ? `<a href="/${provPath}">${prov}</a> › ` : ''}<a href="/region/${reg}.html">${provPath ? S.t1 : S.glf}</a>`,
          ld2: [S.glf, 'region/' + reg + '.html'], guHref: '/region/' + reg + '.html', href: (code) => '/school/' + slugOf[code] + '.html' }));
      }
    }
    const C = KIT.sites[key]; C.extraPages = (C.extraPages || []).concat(pages.map(fn => () => fn()));
    C.css = (C.css || '') + (SCHOOL.CSS || '');
    globalThis.NATION_NOINDEX = L.filter(s => !(s.week && s.week['수학']) && !(s.exams && s.exams.length)).map(s => 'school/' + slugOf[s.code] + '.html');
    globalThis.NATION_STAT = { schools: L.length, regions: Object.keys(byReg).length, provs: Object.keys(byProv).length, pages: pages.length };
    return NATION_STAT;
  },
  /* 빌드 뒤: 데이터가 빈 학교는 검색 제외 + 사이트맵에서 빼기 */
  post: async (key = 'hwasang') => {
    const out = SITES[key].out; let n = 0;
    for (const f of NATION_NOINDEX || []) { try { let h = await fs.readFile(out + f, 'utf8'); if (!h.includes('noindex')) { h = h.replace('<head>', '<head><meta name="robots" content="noindex,follow">'); await fs.writeFile(out + f, h); n++; } } catch (e) {} }
    try { const drop = new Set((NATION_NOINDEX || []).map(f => '/' + f)); let sm = await fs.readFile(out + 'sitemap.xml', 'utf8'); sm = sm.replace(/\s*<url><loc>[^<]*?(\/school\/[^<]+)<\/loc>.*?<\/url>/g, (m, p) => drop.has(p) ? '' : m); await fs.writeFile(out + 'sitemap.xml', sm); } catch (e) {}
    // 중등 페이지에 학교 찾기 블록
    try { let h = await fs.readFile(out + 'middle.html', 'utf8'); if (!h.includes('id="find-school"')) { const st = NATION_STAT; const blk = '<section class="x-blk" id="find-school"><div class="wrap"><div class="x-sh"><span>SCHOOLS</span><h2>우리 학교 시험 일정 찾기</h2><p>전국 중학교 ' + st.schools + '곳의 2026학년도 시험 일정과 학년별 주당 수업 시간을 나이스 자료로 정리했어요.</p></div><div class="x-chips2">' + (NATION_PROVS || []).map(([n, href]) => '<a href="' + href + '">' + n + '</a>').join('') + '</div><p style="margin-top:18px"><a class="x-btn s" href="/schools.html">전국 중학교 전체 보기 →</a></p></div></section>'; const at = h.indexOf('<section class="x-end"'); h = at > 0 ? h.slice(0, at) + blk + h.slice(at) : h.replace('</main>', blk + '</main>'); await fs.writeFile(out + 'middle.html', h); } } catch (e) {}
    return { noindex: n };
  },
};
})();
