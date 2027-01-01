# A private look at the page before it goes out: the built files with two differences.
# Pictures are saved through the frame the preview stands in, and since the address is not open yet,
# the row that hands a link on shows the reader's screen instead. usage: python3 scripts/dev/preview.py <built star folder> <out>
import sys, shutil, pathlib
src, out = map(pathlib.Path, sys.argv[1:3])
if out.exists(): shutil.rmtree(out)
out.mkdir(parents=True)
for f in ['data.json', 'first.json', 'draw.js', 'aura.js', 'night.js', 'shard.js', 'lang.js', 'letter.js', 'style.css', 'app.js', 'index.html']: shutil.copy(src / f, out / f)
shutil.copytree(src / 'fonts', out / 'fonts'); shutil.copytree(src / 'shard', out / 'shard')
def swap(name, pairs):
    p = out / name; s = p.read_text()
    for a, b in pairs:
        assert s.count(a) == 1, (name, s.count(a), a[:90]); s = s.replace(a, b)
    p.write_text(s)
swap('app.js', [
  ("if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: document.title, url: url() }); if (sent) sent(); return; } catch (e) { if (e && e.name === 'AbortError') return; } }\n",
   "{ const say = lk.firstElementChild, h = url().split('#')[1] || ''; if (!/(^|&)w=/.test(h)) { say.textContent = '비공개 미리보기라 링크는 아직 열리지 않아요'; return; } if (!lk.dataset.told) { lk.dataset.told = '1'; say.textContent = '받은 사람 화면으로 보기'; return; } if (sent && !lk.dataset.sent) { lk.dataset.sent = '1'; sent(); return; } store.set('dg-me', null); store.set('dg-words', null); store.set('dg-last', null); came = null; read = ''; closeSheet(); location.hash = ''; setTimeout(() => { location.hash = h; }, 60); return; }\n"),
  ("box.append(rowBtn(L.cardSave, async () => { const f = await file(), a = document.createElement('a');",
   "box.append(rowBtn(L.cardSave, async () => { const f = await file(); try { const d = window.claude && await window.claude.use('downloads'); if (d) { await d.save({ filename: f.name, data: f }); return; } } catch { return; } const a = document.createElement('a');"),
])
s = (out / 'index.html').read_text(); i = s.index('<meta name="description"')
(out / 'index.html').write_text(s[:i] + '<meta name="claude:search" content="생일 0시에 나이테가 밝아지는 나무. 첫 화면의 이름 둘 가운데 하나를 누르면 생일 자정이 미리 보기로 벌어지고, 생일인 사람에게 한마디를 적으면 그 말이 가장 크게 선 그림을 받는다. 받은 사람은 이어 쓴다.">\n' + s[i:])
print('preview ready:', sum(1 for _ in out.rglob('*') if _.is_file()), 'files')
