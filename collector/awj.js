// 스케줄용 안원잘부 영상 목록(12/28 — 조회수 수집을 비공개 scene-data 로 옮기며): 공개 저장소 .github/workflows/sched-awj.yml 이 하루 한 번 돈다.
//   채널 '동영상' 탭(UULF… — 쇼츠 · 라이브 제외)의 영상 ID · 제목 · 게시 시각만. 조회수는 받지도 적지도 않는다. 스케줄(schedule.js AWJ_SRC)이 읽는다.
//   실행: YT_API_KEY=키 node collector/awj.js <awj.json>   · 한 번에 1 ~ 2단위 · 바뀐 것이 없으면 파일을 건드리지 않는다
//   파일: { at: ISO, videos: [{ id, published: ISO, title }] }(게시 늦은 순) — awj 브랜치. 원본 = 비공개 site/tools/collect-awj.js(공개 collector/awj.js 는 publish 가 복사)
'use strict';
const fs = require('fs');
const LIST = 'UULF', HANDLE = '@helloiamwoninicetomeetyou', KEY = process.env.YT_API_KEY, FILE = process.argv[2] || 'awj.json';
async function api(name, q){
  const u = new URL('https://www.googleapis.com/youtube/v3/' + name);
  Object.keys(q).forEach(k => { if (q[k]) u.searchParams.set(k, q[k]); }); u.searchParams.set('key', KEY);
  const r = await fetch(u), b = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(name + ' 요청 실패 (' + r.status + ')');
  return b;
}
(async function(){
  if (!KEY) throw new Error('YT_API_KEY 가 없습니다');
  const ch = ((await api('channels', { part: 'id', forHandle: HANDLE })).items || [])[0]; if (!ch) throw new Error('채널을 찾지 못했습니다');
  const L = []; let t = '';
  do { const r = await api('playlistItems', { part: 'snippet,contentDetails', playlistId: LIST + ch.id.slice(2), maxResults: 50, pageToken: t });
    (r.items || []).forEach(x => { const p = x.contentDetails.videoPublishedAt; if (p) L.push({ id: x.contentDetails.videoId, published: p, title: x.snippet.title }); });
    t = r.nextPageToken || ''; } while (t);
  if (!L.length) throw new Error('영상 목록이 비었습니다(지난 파일 그대로)');
  L.sort((a, b) => a.published < b.published ? 1 : -1);
  let old = null; try { old = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e){}
  if (old && JSON.stringify(old.videos) === JSON.stringify(L)){ console.log('바뀐 것 없음 · 영상 ' + L.length + '개'); return; }
  fs.writeFileSync(FILE, JSON.stringify({ at: new Date().toISOString(), videos: L })); console.log('영상 ' + L.length + '개 적음');
})().catch(e => { console.error('실패: ' + e.message); process.exit(1); });
