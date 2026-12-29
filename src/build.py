"""Builds index.html for the web (Firebase) version from the artifact page.

Usage: python3 src/build.py <artifact index.html>   (writes ./index.html)
The artifact page stays the source for the workout app itself; this adds the
web shell (head, manifest, sign-in gate, Firebase scripts) and the notifications UI.
"""
import sys, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
src = pathlib.Path(sys.argv[1]).read_text(encoding='utf8')
s = src

def rep(a, b, cnt=1):
    global s
    n = s.count(a)
    if n != cnt:
        sys.exit(f'expected {cnt}, found {n}: {a[:80]!r}')
    s = s.replace(a, b)

APP_URL = 'https://yamin-friedman.github.io/romi-fitness-app/'
rep('<title>האימונים של רומי</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n', '')
rep("const APP_URL='https://claude.ai/artifact/7kQ5vjNBqrx68bA7kfYfsD';", f"const APP_URL='{APP_URL}';")
rep("window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});",
    "window.__startApp=()=>{start({});loadPush()};")
rep("ST.err='כדי לשמור אימונים צריך להתחבר לחשבון Claude שיש לו גישה לעמוד הזה.'", "ST.err='אין חיבור למאגר הנתונים.'")
rep("ST.err=e&&e.code==='quota_exceeded'?", "ST.err=e&&(e.code==='quota_exceeded'||e.code==='resource-exhausted')?")
rep(":e&&e.code==='invalid_argument'?'השמירה נדחתה. כנראה יש לך הרשאת צפייה בלבד.'", ":e&&(e.code==='invalid_argument'||e.code==='permission-denied')?'השמירה נדחתה: לחשבון הזה אין הרשאה.'")
rep("catch(e){if(e&&e.code==='invalid_argument')ST.readOnly=true}", "catch(e){if(e&&(e.code==='invalid_argument'||e.code==='permission-denied'))ST.readOnly=true}")
# header: bell next to the guide button
rep('<button class="iconbtn q" data-act="guide" aria-label="איך זה עובד">?</button></div>`;',
    '<button class="iconbtn q" data-act="notify" aria-label="התראות">${pushOn()?\'🔔\':\'🔕\'}</button><button class="iconbtn q" data-act="guide" aria-label="איך זה עובד">?</button></div>`;')
# home card: offer notifications instead of the calendar file
rep("if(P===ST.me&&ST.dl&&routineOf(P)&&!ST.readOnly&&!ls('icsDone')&&!ST.remindHide)h+=`<div class=\"card remind\"><div class=\"flashrow\">${cat('mika','peek')}<div style=\"display:grid;gap:2px\"><h3>שמיקה תזכיר?</h3><div class=\"muted\">להוסיף את ימי האימון ליומן בטלפון, עם התראה.</div></div></div><div style=\"display:flex;gap:8px\"><button class=\"btn primary\" data-act=\"remind\" style=\"flex:1\">להוסיף ליומן</button><button class=\"btn ghost\" data-act=\"remindno\">לא עכשיו</button></div></div>`;",
    "if(P===ST.me&&ST.push&&routineOf(P)&&!ST.readOnly&&!pushOn()&&!ls('pushAsk')&&!ST.remindHide)h+=`<div class=\"card remind\"><div class=\"flashrow\">${cat('mika','peek')}<div style=\"display:grid;gap:2px\"><h3>שמיקה תזכיר?</h3><div class=\"muted\">התראה בטלפון בימי האימון, וגם כש${esc(partnerName())} מסיים אימון.</div></div></div><div style=\"display:flex;gap:8px\"><button class=\"btn primary\" data-act=\"notify\" style=\"flex:1\">להפעיל התראות</button><button class=\"btn ghost\" data-act=\"remindno\">לא עכשיו</button></div></div>`;")
rep("else if(a==='remindno'){ls('icsDone','skip');ST.remindHide=true;render()}",
    "else if(a==='remindno'){ls('pushAsk','skip');ST.remindHide=true;render()}\n  else if(a==='notify')openNotify();")
# after saving the plan
rep("if(ST.dl&&P===ST.me&&Object.keys(D).length){sheet.querySelector('.sheet').innerHTML=`<div class=\"guide\"><div class=\"art\">${cat('mika','sitHappy')}</div><h2>נשמר!</h2><p class=\"muted\" style=\"margin:0\">רוצה שמיקה תזכיר? אפשר להוסיף את ימי האימון ליומן בטלפון.</p><button class=\"go\" data-remind=\"1\">להוסיף תזכורות ליומן</button><button class=\"btn ghost\" data-close=\"1\">לא עכשיו</button></div>`}else closeSheet()",
    "if(P===ST.me&&Object.keys(D).length&&!pushOn()){sheet.querySelector('.sheet').innerHTML=`<div class=\"guide\"><div class=\"art\">${cat('mika','sitHappy')}</div><h2>נשמר!</h2><p class=\"muted\" style=\"margin:0\">רוצה שמיקה תזכיר? התראה בטלפון בכל יום אימון.</p><button class=\"go\" data-remind=\"1\">להפעיל התראות</button><button class=\"btn ghost\" data-close=\"1\">לא עכשיו</button></div>`}else closeSheet()")
rep("if(b.dataset.remind){closeSheet();return openReminder()}", "if(b.dataset.remind){closeSheet();return openNotify()}")
# the "male" partner wording above is gender-neutral enough in Hebrew? use a noun instead
rep("וגם כש${esc(partnerName())} מסיים אימון.", "וגם על אימונים של ${esc(partnerName())}.")
# quick log card replaces "did something else?"
rep("if(!ST.readOnly)h+=`<div class=\"card\"><div style=\"display:flex;align-items:center;gap:10px\"><div style=\"flex:1\"><h3>עשית משהו אחר?</h3><div class=\"muted\">יוגה, ריקוד, פילאטיס… גם זה נחשב.</div></div><button class=\"btn primary\" data-act=\"other\">לרשום</button></div></div>`;",
    "if(!ST.readOnly)h+=quickCard(P);")
rep("${ST.flash.sub?`<span class=\"muted\">${esc(ST.flash.sub)}</span>`:''}</div></div></div>`;",
    "${ST.flash.sub?`<span class=\"muted\">${esc(ST.flash.sub)}</span>`:''}</div>${ST.flash.undo?'<button class=\"btn sm\" data-act=\"undo\">ביטול</button>':''}</div></div>`;")
rep("  else if(a==='notify')openNotify();", "  else if(a==='notify')openNotify();\n  else if(a==='ql')quickLog(b);\n  else if(a==='undo')undoQuick();")
# notifications module
ui = (ROOT / 'src' / 'notify-ui.js').read_text(encoding='utf8') + (ROOT / 'src' / 'quick.js').read_text(encoding='utf8')
rep('// ---------- render ----------', ui + '// ---------- render ----------')

head, rest = s.split('<style>', 1)
style, rest = rest.split('</style>', 1)
EXTRA_CSS = r'''
[hidden]{display:none!important}
body{margin:0;min-height:100vh;-webkit-tap-highlight-color:transparent}
#gate{position:fixed;inset:0;z-index:60;background:var(--bg);display:grid;place-items:center;padding:24px 16px;overflow:auto;direction:rtl}
.gcard{max-width:400px;width:100%;display:grid;gap:14px;justify-items:center;text-align:center}
.gcard h2{margin:0;font-family:var(--f-display)}.gcard p{margin:0}
.gform{display:grid;gap:10px;width:100%}.gform label{display:grid;gap:4px;text-align:start;font-weight:600}
input,select{font:inherit;padding:11px 12px;border:1px solid var(--line);border-radius:10px;background:var(--surface);color:var(--ink)}
.okmsg{color:var(--good);font-weight:600}
ol.steps{text-align:start;margin:0;padding-inline-start:22px;display:grid;gap:8px}
.nset{display:grid;gap:12px;width:100%}.nset select{margin-inline-start:8px}
.qrow{display:flex;flex-wrap:wrap;gap:8px;margin-top:4px}.qchip{border:1px solid var(--line);background:var(--sunk);color:var(--ink);border-radius:999px;padding:10px 14px;font-weight:700;font-size:16px;display:inline-flex;gap:6px;align-items:center}.qchip svg{width:18px;height:18px}.qchip.ghost{background:transparent;font-weight:600}.qchip:disabled{opacity:.5}.flashrow>.btn{margin-inline-start:auto;flex:none}
.top{gap:8px}.top h1{flex:1;min-width:0;font-size:clamp(19px,5.6vw,22px)}.top .spacer{display:none}.top .iconbtn{flex:none}
html,body{overflow-x:hidden}
'''
out = f'''<!doctype html>
<html lang="he" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>האימונים של רומי</title>
<meta name="theme-color" content="#F7995A">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="האימונים">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icons/icon-192.png">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
{head.strip()}
<style>{style}{EXTRA_CSS}</style>
</head>
<body>
<div id="gate" hidden></div>
{rest.strip()}
<script src="https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/10.14.1/firebase-auth-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js"></script>
<script src="config.js"></script>
<script src="shim.js"></script>
</body>
</html>
'''
(ROOT / 'index.html').write_text(out, encoding='utf8')
print('wrote', ROOT / 'index.html', len(out))
