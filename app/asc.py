# App Store Connect: kimlik = paket kimliğini kaydet, durum = bilgi ver, metin = mağaza metni ve görselleri yükle, gonder = incelemeye gönder
import glob, hashlib, json, os, sys, time, jwt, requests
MODE = sys.argv[1]; BID = 'com.serdarstars.aracdefteri'; ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'magaza')
T = json.load(open(os.path.join(ROOT, 'metin.json'), encoding='utf-8'))
tok = jwt.encode({'iss': os.environ['ASC_ISSUER_ID'].strip(), 'iat': int(time.time()), 'exp': int(time.time()) + 1100, 'aud': 'appstoreconnect-v1'}, os.environ['ASC_KEY_P8'].strip(), algorithm='ES256', headers={'kid': os.environ['ASC_KEY_ID'].strip(), 'typ': 'JWT'})
H = {'Authorization': 'Bearer ' + tok, 'Content-Type': 'application/json'}; API = 'https://api.appstoreconnect.apple.com/v1/'
def req(m, p, **k):
    r = requests.request(m, API + p, headers=H, **k)
    if r.status_code >= 300: sys.exit(f'HATA {m} {p} {r.status_code} {r.text[:1200]}')
    return r.json() if r.text else {}
def patch(t, i, a): return req('PATCH', f'{t}/{i}', json={'data': {'type': t, 'id': i, 'attributes': a}})
if MODE == 'kimlik':
    d = [x for x in req('GET', 'bundleIds', params={'filter[identifier]': BID})['data'] if x['attributes']['identifier'] == BID]
    if not d: req('POST', 'bundleIds', json={'data': {'type': 'bundleIds', 'attributes': {'identifier': BID, 'name': 'Arac Defteri', 'platform': 'IOS'}}})
    print('Paket kimligi hazir:', BID); sys.exit()
apps = req('GET', 'apps', params={'filter[bundleId]': BID})['data']
if not apps: sys.exit('Uygulama kaydi yok: App Store Connect > Uygulamalar > + ile olustur')
aid = apps[0]['id']; print('Uygulama:', apps[0]['attributes']['name'])
builds = req('GET', 'builds', params={'filter[app]': aid, 'sort': '-uploadedDate', 'limit': 5})['data']
for b in builds: print(' derleme', b['attributes']['version'], b['attributes']['processingState'])
vers = req('GET', f'apps/{aid}/appStoreVersions', params={'filter[platform]': 'IOS', 'limit': 5})['data']
for v in vers: print(' surum', v['attributes']['versionString'], v['attributes'].get('appStoreState'))
if MODE == 'durum':
    gs = req('GET', 'betaGroups', params={'filter[app]': aid})['data']
    for g in gs: print(' test grubu', 'ic' if g['attributes'].get('isInternalGroup') else 'dis', 'tum derlemeler' if g['attributes'].get('hasAccessToAllBuilds') else '')
    if not gs: print(' test grubu yok')
    for v in vers[:1]:
        for l in req('GET', f"appStoreVersions/{v['id']}/appStoreVersionLocalizations")['data']:
            for x in req('GET', f"appStoreVersionLocalizations/{l['id']}/appScreenshotSets")['data']:
                print(' gorseller', l['attributes']['locale'], [o['attributes']['assetDeliveryState']['state'] for o in req('GET', f"appScreenshotSets/{x['id']}/appScreenshots")['data']])
    sys.exit()
v = next((v for v in vers if v['attributes'].get('appStoreState') in ('PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED')), None)
if not v: sys.exit('Duzenlenebilir surum yok')
vid = v['id']
if MODE == 'metin':
    patch('appStoreVersions', vid, {'versionString': T['surum'], 'copyright': '2026 SerdarStars'})
    for info in req('GET', f'apps/{aid}/appInfos')['data']:
        if (info['attributes'].get('appStoreState') or '') in ('READY_FOR_SALE',): continue
        for l in req('GET', f"appInfos/{info['id']}/appInfoLocalizations")['data']: patch('appInfoLocalizations', l['id'], {'subtitle': T['altBaslik'], 'privacyPolicyUrl': T['gizlilik']})
        req('PATCH', f"appInfos/{info['id']}", json={'data': {'type': 'appInfos', 'id': info['id'], 'relationships': {'primaryCategory': {'data': {'type': 'appCategories', 'id': 'UTILITIES'}}}}})
    for l in req('GET', f'appStoreVersions/{vid}/appStoreVersionLocalizations')['data']:
        patch('appStoreVersionLocalizations', l['id'], {'description': T['aciklama'], 'keywords': T['anahtar'], 'promotionalText': T['tanitim'], 'supportUrl': T['destek']})
        sets = req('GET', f"appStoreVersionLocalizations/{l['id']}/appScreenshotSets")['data']; s = next((x for x in sets if x['attributes']['screenshotDisplayType'] == 'APP_IPHONE_67'), None)
        if s:
            for o in req('GET', f"appScreenshotSets/{s['id']}/appScreenshots")['data']: req('DELETE', f"appScreenshots/{o['id']}")
        else: s = req('POST', 'appScreenshotSets', json={'data': {'type': 'appScreenshotSets', 'attributes': {'screenshotDisplayType': 'APP_IPHONE_67'}, 'relationships': {'appStoreVersionLocalization': {'data': {'type': 'appStoreVersionLocalizations', 'id': l['id']}}}}})['data']
        for f in sorted(glob.glob(os.path.join(ROOT, 'ekran', '*.png'))):
            raw = open(f, 'rb').read(); o = req('POST', 'appScreenshots', json={'data': {'type': 'appScreenshots', 'attributes': {'fileName': os.path.basename(f), 'fileSize': len(raw)}, 'relationships': {'appScreenshotSet': {'data': {'type': 'appScreenshotSets', 'id': s['id']}}}}})['data']
            for op in o['attributes']['uploadOperations']: requests.request(op['method'], op['url'], headers={h['name']: h['value'] for h in op['requestHeaders']}, data=raw[op['offset']:op['offset'] + op['length']]).raise_for_status()
            patch('appScreenshots', o['id'], {'uploaded': True, 'sourceFileChecksum': hashlib.md5(raw).hexdigest()}); print(' gorsel', os.path.basename(f))
    print('Metin ve gorseller yuklendi'); sys.exit()
if MODE == 'gonder':
    b = next((b for b in builds if b['attributes']['processingState'] == 'VALID'), None)
    if not b: sys.exit('Islenmis derleme yok')
    req('PATCH', f'appStoreVersions/{vid}/relationships/build', json={'data': {'type': 'builds', 'id': b['id']}})
    subs = req('GET', 'reviewSubmissions', params={'filter[app]': aid, 'filter[platform]': 'IOS'})['data']
    s = next((x for x in subs if x['attributes'].get('state') in ('READY_FOR_REVIEW', 'UNRESOLVED_ISSUES')), None) or req('POST', 'reviewSubmissions', json={'data': {'type': 'reviewSubmissions', 'attributes': {'platform': 'IOS'}, 'relationships': {'app': {'data': {'type': 'apps', 'id': aid}}}}})['data']
    if not req('GET', f"reviewSubmissions/{s['id']}/items")['data']: req('POST', 'reviewSubmissionItems', json={'data': {'type': 'reviewSubmissionItems', 'relationships': {'reviewSubmission': {'data': {'type': 'reviewSubmissions', 'id': s['id']}}, 'appStoreVersion': {'data': {'type': 'appStoreVersions', 'id': vid}}}}})
    print('INCELEMEYE GONDERILDI:', patch('reviewSubmissions', s['id'], {'submitted': True})['data']['attributes'].get('state'))
