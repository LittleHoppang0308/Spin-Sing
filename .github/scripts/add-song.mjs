// 이슈 본문(이슈 폼)을 읽어 data/songs.json에 노래를 추가한다.
// 결과는 $GITHUB_OUTPUT 의 status(added|duplicate|invalid|skip), message, label 로 내보낸다.
import fs from 'node:fs';

const FILE = 'data/songs.json';
const event = JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
const issue = event.issue;

function out(key, value) {
  const delim = `EOF_${Math.random().toString(36).slice(2)}`;
  fs.appendFileSync(process.env.GITHUB_OUTPUT, `${key}<<${delim}\n${value}\n${delim}\n`);
}
function done(status, message, label = '') {
  message = message.replace(/@/g, '@\u200b'); // 멘션 알림 방지
  out('status', status);
  out('message', message);
  out('label', label);
  console.log(status, message);
  process.exit(0);
}

function parse(body) {
  const fields = {};
  for (const chunk of String(body || '').replace(/\r/g, '').split(/^###\s+/m).slice(1)) {
    const nl = chunk.indexOf('\n');
    const key = (nl < 0 ? chunk : chunk.slice(0, nl)).trim();
    let val = nl < 0 ? '' : chunk.slice(nl + 1).trim();
    if (val === '_No response_') val = '';
    fields[key] = val;
  }
  return fields;
}
const clean = (s, max) => String(s || '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const norm = (s) => s.toLowerCase().replace(/\s+/g, '');

const f = parse(issue.body);
const title = clean(f['노래 제목'], 100);
const artist = clean(f['가수'], 100);
const by = clean(f['등록자'], 30);
let url = clean(f['링크'], 300);

if (!title || !artist) {
  done('invalid', '노래 제목과 가수를 찾지 못했어요. 사이트의 **＋ 노래 등록** 버튼(또는 "🎵 노래 등록" 이슈 양식)으로 다시 등록해 주세요.');
}
if (url) {
  try {
    const u = new URL(url);
    if (!['http:', 'https:'].includes(u.protocol)) throw new Error('protocol');
    url = u.toString();
  } catch {
    done('invalid', `링크 형식이 올바르지 않아요: \`${url.replace(/`/g, '')}\``);
  }
}

const songs = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const dup = songs.find((s) => norm(s.title) === norm(title) && norm(s.artist) === norm(artist));
if (dup) done('duplicate', `이미 등록된 노래예요: **${dup.title} — ${dup.artist}**`);

songs.push({
  id: `issue-${issue.number}`,
  title,
  artist,
  url,
  by: by || issue.user?.login || '',
  addedAt: new Date().toISOString(),
  issue: issue.number,
});
fs.writeFileSync(FILE, JSON.stringify(songs, null, 2) + '\n');
done('added', `🎵 **${title} — ${artist}** 등록 완료! 1~2분 후 사이트에 반영돼요. (총 ${songs.length}곡)`, `${title} - ${artist}`);
