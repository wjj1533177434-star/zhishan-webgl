"""Run acceptance and rendering tests in order, from the actual published file.
Pass a list of test names to repeat just those checks. Without names every
test is run. Keep this serial to avoid contaminating playback timings."""
from pathlib import Path
import sys, hashlib, json, time, subprocess, os, shutil
root = Path(__file__).resolve().parents[1]
film = root.parents[1] / "outputs" / "织山_典藏版.html"
logdir = root.parent / "rushes" / "qa"
logdir.mkdir(parents=True,exist_ok=True)
digest = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
stamp = digest(film)
def source():
    return {p.name:digest(p) for p in sorted((root/'src').glob('*')) if p.is_file()}
inputs = source()
for name in ('controls','voyage','continuous','loom','shuttles','flight','packing','warp','film'):
    (root/'review'/name).mkdir(parents=True,exist_ok=True)
node = shutil.which('node') or 'node'
test = ['run','accept','controls','performance','atlas','joins','living','thread-path','selvedge','packing','shed','gauge','shuttle-eye','fibre','reel','through','flight-screen','mechanics','reversible']
cmd = {k:[node,'tests/'+k+'.cjs'] for k in test}
cmd.update({
    'shuttle-screen':[node,'tests/flight-screen.cjs','--shuttle'],
    'journeys':[sys.executable,'tools/journeys.py'],
    'proof':[node,'tests/proof.cjs',os.path.relpath(film,root),'film','1920x1080','390x844','844x390','320x720','820x820'],
    'sheet':[sys.executable,'tools/sheet.py','film'],
    'audio':[sys.executable,'review/dye/check-audio.py']
})
selected = sys.argv[1:] or list(cmd)
unknown = set(selected)-set(cmd)
if unknown: raise SystemExit('Unknown checks '+repr(unknown))
result = root/'review'/'suite.json'
summary = {'sha256':stamp,'source':inputs,'checks':{},'passed':False}
if sys.argv[1:] and result.exists():
    last=json.loads(result.read_text(encoding='utf8'))
    if last['sha256']==stamp and last.get('source')==inputs:
        summary=last
def save():
    summary['passed']=set(summary['checks'])==set(cmd) and all(v['passed'] for v in summary['checks'].values())
    result.write_text(json.dumps(summary,indent=2,ensure_ascii=False),encoding='utf8')
for case in selected:
    log=logdir/(case+'.txt')
    args=cmd[case]
    t=time.perf_counter()
    print('Running',case,flush=True)
    with log.open('wb') as out:
        run=subprocess.run(args,stdout=out,stderr=subprocess.STDOUT,cwd=root)
    if case=='audio' and run.returncode==0:
        res=json.loads(log.read_bytes())
        (root/'review'/'dye'/'audio-check.json').write_text(json.dumps(res,indent=2,ensure_ascii=False),encoding='utf8')
        for name in ['mix.json','sound-events.json']:
            if (logdir.parent/name).is_file():shutil.copyfile(logdir.parent/name,root/'review'/'dye'/name)
    check={'command':['node' if args[0]==node else 'python']+args[1:],
           'elapsedSeconds':round(time.perf_counter()-t,2),'passed':run.returncode==0}
    assert digest(film)==stamp and source()==inputs, 'Edition changed during screening'
    summary['checks'][case]=check
    save()
    print('PASS' if check['passed'] else 'FAIL',case,check['elapsedSeconds'],flush=True)
    if not check['passed']:print(log.read_text(encoding='utf8',errors='replace')[-1500:],flush=True)
raise SystemExit(int(not all(summary['checks'][c]['passed'] for c in selected)))

