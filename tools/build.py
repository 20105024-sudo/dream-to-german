#!/usr/bin/env python3
"""Builds content/ and art/ from the shared course folder and records missing audio.

  python3 tools/build.py /path/to/course [--audio /path/to/say.py] [--levels A1,A2]

content/ holds what the site reads. Audio files are named by voice and a hash of the text
(the same hash as js/util.js), so changing a sentence records only that sentence again."""
import json, sys, os, re, shutil, subprocess, glob, unicodedata
SRC = sys.argv[1]; OUT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(OUT)
VOICES = {'mira': 'kerstin', 'krueger': 'kerstin', 'frau': 'kerstin', 'nusrat': 'ramona', 'gerda': 'ramona', 'yilmaz': 'ramona', 'brandt': 'ramona', 'kalle': 'karlsson', 'albrecht': 'kerstin', 'osman': 'ramona', 'ahrens': 'kerstin', 'reimers': 'thorsten', 'verkaeufer': 'ramona', 'jonas': 'karlsson', 'kwame': 'karlsson', 'mann': 'karlsson', 'arzt': 'karlsson', 'durchsage': 'kerstin'}
LEVELS = sys.argv[sys.argv.index('--levels') + 1].split(',') if '--levels' in sys.argv else None
load = lambda p: json.load(open(p, encoding='utf-8'))
def dump(p, d): os.makedirs(os.path.dirname(p), exist_ok=True); json.dump(d, open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
def u32(x): return x & 0xffffffff
def h53(s):
    a, b = 0xdeadbeef, 0x41c6ce57; raw = s.encode('utf-16-le')
    for i in range(0, len(raw), 2): c = raw[i] | raw[i + 1] << 8; a = u32((a ^ c) * 2654435761); b = u32((b ^ c) * 1597334677)
    # Math.imul mixes use the values as they were before each line, as in JavaScript
    a = u32(u32((a ^ (a >> 16)) * 2246822507) ^ u32((b ^ (b >> 13)) * 3266489909))
    b = u32(u32((b ^ (b >> 16)) * 2246822507) ^ u32((a ^ (a >> 13)) * 3266489909))
    n = 4294967296 * (2097151 & b) + a; d = '0123456789abcdefghijklmnopqrstuvwxyz'; r = ''
    while n: n, k = divmod(n, 36); r = d[k] + r
    return r or '0'
clean = lambda t: re.sub(r'\s+', ' ', unicodedata.normalize('NFC', str(t))).strip()
jobs = {}
def say(t, v='thorsten', spoken=None):
    t = clean(t)
    if t: jobs[f'{v}/{h53(t)}.mp3'] = {'v': v, 't': spoken or t, 'f': f'{v}/{h53(t)}.mp3'}
full = lambda v: (v['article'] + ' ' if v.get('article') else '') + v['de']
problems = []

course = load(f'{SRC}/course.json'); chars = load(f'{SRC}/characters.json'); words = []; art = set()
# Speakers that a book has drawn but that are not in the shared list yet
MORE = sorted(glob.glob(f'{SRC}/../book-source/add-*'))
for f in [x for d in MORE for x in glob.glob(d + '/*chars.json')]:
    for c in load(f):
        if any(x['id'] == c['id'] for x in chars): continue
        poses = {os.path.basename(x)[len(c['id']) + 1:-4]: os.path.basename(x) for x in glob.glob(f"{os.path.dirname(f)}/{c['id']}-*.svg")}
        if 'face' in poses: chars.append({'id': c['id'], 'name': c['name'], 'bio': c.get('bio') or {'en': c.get('en', ''), 'bn': c.get('bn', '')}, 'face': poses.pop('face'), 'poses': poses})
for c in chars: art.add(c['face']); art.update(c['poses'].values())
course['special'] = []
for p in sorted(glob.glob(f'{SRC}/units/bi-*.json')) if not LEVELS or 'BI' in LEVELS else []:
    d = load(p); course['special'].append({'id': d['id'], 'level': 'BI', 'number': d['number'], 'title': d['title'], 'topics': d['grammarFocus'] if not d.get('goals') else d['goals'][0]['en']})
for u in course['units'] + course['special']:
    p = f"{SRC}/units/{u['id']}.json"; u['ready'] = os.path.exists(p); u.pop('file', None)
    if LEVELS and u['level'] not in LEVELS: u['ready'] = False  # still being written
    if not u['ready']: continue
    try: d = load(p)
    except ValueError as e: problems.append(f"{u['id']}: unreadable ({e})"); u['ready'] = False; continue
    dump(f"content/units/{u['id']}.json", d); u['words'] = [v['id'] for v in d['vocab']]; say(d['title']['de'])
    ids = [v['id'] for v in d['vocab'] + d.get('chunks', [])]
    if len(set(ids)) != len(ids): problems.append(f"{u['id']}: repeated ids")
    for v in d['vocab']: words.append({**{k: x for k, x in v.items() if x not in ('', [], None) and k not in ('theme', 'ipa', 'tags')}, 'k': 'v'}); say(full(v)); say(v['example']['de'], 'kerstin')
    for v in d.get('chunks', []): words.append({**v, 'k': 'c'}); say(v['de'])
    lines = [l for e in d['story'] + d.get('reading', []) + d.get('listening', []) for l in e['lines']]
    for l in lines:
        say(l['de'], VOICES.get(l['speaker'], 'thorsten'))
    for e in d['story']: art.add(f"scene-{e['scene']}.svg")
    for g in d['grammar']:
        for x in g.get('examples') or []: say(x['de'], 'kerstin')
    for f in d.get('figures') or []: art.add(f['art'])
    if d.get('figure'):
        art.update((d['figure']['art'], d['figure']['artBlank'])); [say(full(l)) for l in d['figure']['labels']]
    s = d.get('sound')
    if s:
        for w in s['words']: say(w['de'])
        if s.get('twister'): say(s['twister']['de'])
    e = d.get('engineering')
    if e:
        for l in e['lines']: say(l['de'], 'karlsson')
        for l in e.get('facts') or []: say(l['de'])
    if d.get('longWord'): say(full(d['longWord']))
    for f in d.get('film') or []: say(f['de'])
    for m in d.get('memes') or []: art.add(m['art'])
    qs = d['exercises'] + [q for x in d.get('reading', []) + d.get('listening', []) for q in x.get('questions', [])]
    for x in qs:
        t = x['type']
        if t not in ('mc', 'tf', 'gap', 'order', 'match', 'fix', 'tr', 'write', 'speak'): problems.append(f"{u['id']}: unknown exercise type {t}")
        if t in ('mc', 'tf') and x['answer'] not in x.get('options', ['Richtig', 'Falsch']): problems.append(f"{u['id']}: answer not among options: {x['prompt']}")
        if t == 'gap' and x['prompt'].count('___') != len(x['answer']): problems.append(f"{u['id']}: gaps and answers differ: {x['prompt']}")
        if t == 'gap': 
            parts = x['prompt'].split('___'); say(''.join(q + (str(x['answer'][i]).split('|')[0] if i < len(parts) - 1 and i < len(x['answer']) else '') for i, q in enumerate(parts)))
        elif t in ('mc', 'tf', 'order', 'fix', 'tr', 'speak'): say(x['answer'])
        if t == 'order' and sorted(re.findall(r'\w+', ' '.join(x['words']).lower())) != sorted(re.findall(r'\w+', x['answer'].lower())): problems.append(f"{u['id']}: words do not build the answer: {x['answer']}")
        if t == 'match':
            for a in x['pairs']: say(a[0])
    for x in d.get('exam') or []:
        for q in x.get('items') or []:
            if q.get('answer') and q['type'] == 'speak': say(q['answer'] if isinstance(q['answer'], str) else ' '.join(q['answer']))
course['exams'] = []
# Ids that were online once and are gone now, so that the site stops asking for them
def online(f): r = subprocess.run(['git', 'show', 'HEAD:content/' + f], capture_output=True, text=True); return json.loads(r.stdout) if r.returncode == 0 else None
old, prev = online('words.json') or [], online('course.json') or {}
course['gone'] = sorted(({w['id'] for w in old} | set(prev.get('gone', []))) - {w['id'] for w in words})
for p in sorted(glob.glob(f'{SRC}/extra/exam-*.json')):
    d = load(p); k = re.search(r'exam-(.+)\.json', p)[1]; dump(f'content/exams/{k}.json', d); course['exams'].append({'id': k, 'title': d['title'], 'level': d['level']})
    for s in d.get('listening') or []:
        for l in s['lines']: say(l['de'], VOICES.get(l['speaker'], 'thorsten'))
        n = sum(bool(re.match(r'(Nummer|Text|Gespräch) \S+$', l['de'])) for l in s['lines']) or 1; q = [x for x in d['exam'] if x['part'] == s['title']['de']]
        if not q or len(q[0]['items']) % n: problems.append(f"exam {k}: {s['title']['de']} has {n} recordings for {len(q[0]['items']) if q else 0} questions")
    for x in d['exam']:
        for q in x['items']:
            if q['type'] in ('mc', 'tf') and q['answer'] not in q['options']: problems.append(f"exam {k}: answer not among options: {q['prompt']}")
            if q['type'] in ('write', 'speak'): say(q['answer'])
course['characters'] = {c['id']: {k: v for k, v in c.items() if k != 'id'} for c in chars}; course['voices'] = VOICES
dump('content/course.json', course); dump('content/words.json', words)

NAMES = dict(A='Ah', B='Beh', C='Zeh', D='Deh', E='Eh', F='Eff', G='Geh', H='Hah', I='Ih', J='Jott', K='Kah', L='Ell', M='Emm', N='Enn', O='Oh', P='Peh', Q='Kuh', R='Err', S='Ess', T='Teh', U='Uh', V='Vau', W='Weh', X='Ix', Y='Ypsilon', Z='Zett')
NAMES.update({'Ä': 'Äh', 'Ö': 'Öh', 'Ü': 'Üh', 'ß': 'Eszett'})
sounds = load(f'{SRC}/sounds.json')
for a in sounds['alphabet']: k = a['letter'].split()[0]; a['audio'] = NAMES.get(k, k); say(a['audio']); say(a['word']['de']); [say(x['de']) for x in a.get('more') or []]; a.get('code') and say(f"{a['audio']} wie {a['code']}")
for r in sounds['rules']:
    for x in r['examples']: say(x['de'])
dump('content/sounds.json', sounds)

test = load('src/test.json'); dump('content/test.json', test)
for l in test['levels']:
    for q in l['hear']: say(q['s'], q['v'])
    for q in l['lang'] + l['read'] + l['hear']:
        if len(set(q['o'])) != 4: problems.append(f"level test {l['id']}: options repeat: {q['q']}")
for q in test['kein']: say(q['q'].replace('___', q['a']))
gifts = load('src/gifts.json'); dump('content/gifts.json', gifts); [say(full(w)) for w in gifts]
tools = load('src/tools.json')
for w in tools['long']:
    w.setdefault('word', ''.join(p[1].lower() if i else p[1][0].upper() + p[1][1:] for i, p in enumerate(w['parts'])))
    say(w['parts'][-1][0] + ' ' + w['word']); [say(p[1]) for p in w['parts'] if p[2]]
for v in tools['prefix']:
    for f in v['forms']: say(f[0] + v['verb']); say(f[3])
for m in tools['maths']: say(m[1])
dump('content/tools.json', tools)

ONES = 'null eins zwei drei vier fünf sechs sieben acht neun zehn elf zwölf dreizehn vierzehn fünfzehn sechzehn siebzehn achtzehn neunzehn'.split(); TENS = '_ _ zwanzig dreißig vierzig fünfzig sechzig siebzig achtzig neunzig'.split()
def num(n):
    if n < 20: return ONES[n]
    if n < 100: o = n % 10; return (('ein' if o == 1 else ONES[o]) + 'und' if o else '') + TENS[n // 10]
    if n < 1000: return ('ein' if n // 100 == 1 else ONES[n // 100]) + 'hundert' + (num(n % 100) if n % 100 else '')
    t = n // 1000; return ('ein' if t == 1 else num(t)) + 'tausend' + (num(n % 1000) if n % 1000 else '')
small = list(range(0, 101)) + [111, 120, 137, 199, 200, 250, 316, 365, 444, 500, 555, 617, 720, 777, 808, 936, 999, 1000, 1250, 2027, 3600, 4711, 7850, 10000, 25000]
for n in small: say(num(n))
prices = []
for e, c in [(0, 99), (1, 29), (2, 49), (3, 75), (4, 60), (7, 95), (9, 99), (12, 50), (16, 80), (19, 19), (27, 45), (35, 90), (49, 95), (58, 30), (64, 70), (85, 15), (99, 99)]:
    prices.append({'n': f'{e},{c:02d}', 'de': f"{num(e)} Euro {num(c)}" if e else f'{num(c)} Cent'})
prices[0]['n'] = '0,99'
years = [{'n': str(y), 'de': num(y // 100) + 'hundert' + num(y % 100) if y < 2000 else num(y)} for y in (1815, 1888, 1937, 1945, 1961, 1971, 1989, 1990, 1998, 2002, 2006, 2014, 2024, 2027)]
phones = [{'n': p, 'de': ', '.join(' '.join(ONES[int(c)] for c in g) for g in p.split())} for p in ('0176 452', '030 918', '06151 16', '0151 738', '0160 294', '069 805', '0172 663')]
for x in prices + years + phones: say(x['de'])
dump('content/numbers.json', dict(small=small, prices=prices, years=years, phones=phones))

for a in sorted(art):
    p = next((x for x in [f'{SRC}/art/{a}'] + [f'{d}/{a}' for d in MORE] if os.path.exists(x)), f'{SRC}/art/{a}')
    if os.path.exists(p):
        if not os.path.exists(f'art/{a}') or open(p, 'rb').read() != open(f'art/{a}', 'rb').read(): shutil.copyfile(p, f'art/{a}')
    else: problems.append(f'missing picture {a}')
have = {p[6:] for p in glob.glob('audio/*/*.mp3')}
for old in have - set(jobs) if not LEVELS else (): os.remove('audio/' + old)
todo = [j for f, j in jobs.items() if f not in have]
print(sum(u['ready'] for u in course['units'] + course['special']), 'lessons,', len(words), 'cards,', len(jobs), 'recordings,', len(todo), 'to make')
if '--audio' in sys.argv and todo:
    json.dump(todo, open('/tmp/jobs.json', 'w')); subprocess.run([sys.executable, sys.argv[sys.argv.index('--audio') + 1], '/tmp/jobs.json', 'audio'], check=True, env={**os.environ, 'OMP_NUM_THREADS': '1'})
print('\n'.join(problems) or 'no problems')
