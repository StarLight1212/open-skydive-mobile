"""Compare production assets against each signed APK, validate shipped configuration."""
import hashlib,json,zipfile
from pathlib import Path
root=Path(__file__).resolve().parent.parent
web=root/'uniapp/hybrid/html'
cat=json.loads((web/'catalog.json').read_text())
assert cat==json.loads((web/'catalog.js').read_text().split('=',1)[1])
assert len(cat['cases'])==len(cat['titles']) and len(set(cat['apps'].values()))==len(cat['apps'])
for edition in ['Access','Research']:
    p=root/'dist'/('OpenSkyDive-'+edition+'.apk')
    with zipfile.ZipFile(p) as z:
        assert not z.testzip()
        assert not any(n.endswith(('.mp4','.wav')) or 'demo' in n.lower() for n in z.namelist())
        for f in web.iterdir():
            if f.is_file() and not f.name.startswith('.'):
                assert z.read('assets/'+f.name)==f.read_bytes(),f.name
        assert {'AndroidManifest.xml','classes.dex','resources.arsc','res/xml/service.xml'}<=set(z.namelist())
    print(hashlib.sha256(p.read_bytes()).hexdigest(),edition,'assets match')
