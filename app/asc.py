# App Store Connect API: durum kontrolü, en yeni derlemeyi bağlama ve incelemeye gönderme
import os, sys, time, jwt, requests
MODE = sys.argv[1] if len(sys.argv) > 1 else 'durum'
BID = 'com.arenaefsanesi.app'
tok = jwt.encode({'iss': os.environ['ASC_ISSUER_ID'].strip(), 'iat': int(time.time()), 'exp': int(time.time()) + 1100, 'aud': 'appstoreconnect-v1'},
                 os.environ['ASC_KEY_P8'].strip(), algorithm='ES256', headers={'kid': os.environ['ASC_KEY_ID'].strip(), 'typ': 'JWT'})
H = {'Authorization': 'Bearer ' + tok, 'Content-Type': 'application/json'}
API = 'https://api.appstoreconnect.apple.com/v1/'
def req(m, path, **kw):
    r = requests.request(m, API + path, headers=H, **kw)
    if r.status_code >= 300:
        print('HATA', m, path, r.status_code, r.text[:1500]); sys.exit(1)
    return r.json() if r.text else {}
app = req('GET', 'apps', params={'filter[bundleId]': BID})['data'][0]; aid = app['id']
print('Uygulama:', app['attributes']['name'], aid)
builds = req('GET', 'builds', params={'filter[app]': aid, 'sort': '-uploadedDate', 'limit': 10})['data']
for b in builds: print('  derleme', b['attributes']['version'], b['attributes']['processingState'], b['attributes'].get('uploadedDate'))
ok = [b for b in builds if b['attributes']['processingState'] == 'VALID']
if not ok: sys.exit('Islenmis derleme yok, biraz bekle')
best = ok[0]; print('En yeni hazir derleme:', best['attributes']['version'])
# TestFlight: en yeni derlemeyi tüm iç test gruplarına ekle
for g in req('GET', 'betaGroups', params={'filter[app]': aid})['data']:
    if g['attributes'].get('isInternalGroup'):
        r = requests.post(API + f"builds/{best['id']}/relationships/betaGroups", headers=H, json={'data': [{'type': 'betaGroups', 'id': g['id']}]})
        print('TestFlight grubu', g['attributes']['name'], '<- derleme', best['attributes']['version'], r.status_code, r.text[:300])
if MODE == 'testflight': sys.exit(0)
if MODE == 'ulke':
    vs = req('GET', f'apps/{aid}/appStoreVersions', params={'filter[platform]': 'IOS', 'limit': 5})['data']
    for v in vs: print('  surum', v['attributes']['versionString'], v['attributes'].get('appStoreState'), v['attributes'].get('releaseType'))
    try:
        av = requests.get(API + f'apps/{aid}/appAvailabilityV2', headers=H); print('availability', av.status_code, av.text[:400])
        if av.ok:
            avid = av.json()['data']['id']; print('  yeni bolgelere otomatik:', av.json()['data']['attributes'])
            ta = requests.get(API.replace('/v1/', '/v2/') + f'appAvailabilities/{avid}/territoryAvailabilities', headers=H, params={'limit': 200}); j = ta.json(); print('  ta', ta.status_code, str(j)[:300])
            on = [x for x in j.get('data', []) if x['attributes'].get('available')]
            print('  bolge sayisi', len(j.get('data', [])), 'acik', len(on))
            for x in j.get('data', []):
                tid = x['relationships']['territory']['data']['id']
                if tid in ('TUR', 'USA', 'DEU'): print('  ', tid, x['attributes'])
    except Exception as e: print('hata', e)
    sys.exit(0)
if MODE == 'geri':
    for s_ in req('GET', 'reviewSubmissions', params={'filter[app]': aid, 'filter[platform]': 'IOS', 'limit': 10})['data']:
        if s_['attributes'].get('state') in ('WAITING_FOR_REVIEW', 'IN_REVIEW'):
            req('PATCH', f"reviewSubmissions/{s_['id']}", json={'data': {'type': 'reviewSubmissions', 'id': s_['id'], 'attributes': {'canceled': True}}})
            print('Inceleme geri cekildi:', s_['id'])
    sys.exit(0)
if MODE == 'yasoku':
    for inf in req('GET', f'apps/{aid}/appInfos')['data']:
        print('appInfo', inf['id'], inf['attributes'].get('appStoreState') or inf['attributes'].get('state'))
        ar = req('GET', f"appInfos/{inf['id']}/ageRatingDeclaration")['data']
        print('  yas derecesi:', {k: v for k, v in ar['attributes'].items() if v not in (None, False, 'NONE')})
    sys.exit(0)
vers = req('GET', f'apps/{aid}/appStoreVersions', params={'filter[platform]': 'IOS', 'limit': 10})['data']
for v in vers: print('  surum', v['attributes']['versionString'], v['attributes'].get('appStoreState'), v['attributes'].get('appVersionState'))
for s_ in req('GET', 'reviewSubmissions', params={'filter[app]': aid, 'filter[platform]': 'IOS', 'limit': 10})['data']: print('  inceleme kaydi', s_['attributes'].get('state'), 'gonderim:', s_['attributes'].get('submittedDate'))
v = next((v for v in vers if v['attributes'].get('appStoreState') in ('PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED')), None)
VER = os.environ.get('VER', '1.0.1')
if not v and not any(x['attributes']['versionString'] == VER for x in vers):
    v = req('POST', 'appStoreVersions', json={'data': {'type': 'appStoreVersions', 'attributes': {'platform': 'IOS', 'versionString': VER, 'releaseType': 'AFTER_APPROVAL'}, 'relationships': {'app': {'data': {'type': 'apps', 'id': aid}}}}})['data']
    print('Yeni surum olusturuldu:', VER)
if not v: sys.exit('Duzenlenebilir surum yok (zaten incelemede olabilir)')
WN = {'tr': 'Yenilikler: Becerili Dövüş (zamanlama çubuğu ile kritik vuruşlar), yeni giriş ekranı ve daha kısa eğitim, İngilizce dil desteği, canlı düello düzeltmeleri, yeni yoldaş Yıldırım Kuşu ve yeni binek Fırtına Pegasusu.', 'en': "What's new: Skill Combat (critical hits with a timing bar), a new intro and shorter tutorial, English language support, live duel fixes, a new companion and a new mount."}
try:
    for loc in req('GET', f"appStoreVersions/{v['id']}/appStoreVersionLocalizations")['data']:
        if not loc['attributes'].get('whatsNew'):
            req('PATCH', f"appStoreVersionLocalizations/{loc['id']}", json={'data': {'type': 'appStoreVersionLocalizations', 'id': loc['id'], 'attributes': {'whatsNew': WN['en' if loc['attributes']['locale'].startswith('en') else 'tr']}}})
            print('Yenilikler metni yazildi:', loc['attributes']['locale'])
except SystemExit as e: print('Yenilikler metni yazilamadi', e)
vid = v['id']
if v['attributes'].get('releaseType') != 'AFTER_APPROVAL':
    req('PATCH', f'appStoreVersions/{vid}', json={'data': {'type': 'appStoreVersions', 'id': vid, 'attributes': {'releaseType': 'AFTER_APPROVAL'}}})
    print('Yayin: onaylaninca otomatik')
req('PATCH', f'appStoreVersions/{vid}/relationships/build', json={'data': {'type': 'builds', 'id': best['id']}})
print('Surume baglanan derleme:', best['attributes']['version'])
if MODE != 'gonder': sys.exit(0)
subs = req('GET', 'reviewSubmissions', params={'filter[app]': aid, 'filter[platform]': 'IOS', 'limit': 10})['data']
for s in subs: print('  inceleme kaydi', s['id'], s['attributes'].get('state'))
sub = next((s for s in subs if s['attributes'].get('state') == 'UNRESOLVED_ISSUES'), None) or next((s for s in subs if s['attributes'].get('state') == 'READY_FOR_REVIEW'), None)
if not sub:
    sub = req('POST', 'reviewSubmissions', json={'data': {'type': 'reviewSubmissions', 'attributes': {'platform': 'IOS'}, 'relationships': {'app': {'data': {'type': 'apps', 'id': aid}}}}})['data']
items = req('GET', f"reviewSubmissions/{sub['id']}/items")['data']
if not items:
    req('POST', 'reviewSubmissionItems', json={'data': {'type': 'reviewSubmissionItems', 'relationships': {'reviewSubmission': {'data': {'type': 'reviewSubmissions', 'id': sub['id']}}, 'appStoreVersion': {'data': {'type': 'appStoreVersions', 'id': vid}}}}})
r = req('PATCH', f"reviewSubmissions/{sub['id']}", json={'data': {'type': 'reviewSubmissions', 'id': sub['id'], 'attributes': {'submitted': True}}})
print('INCELEMEYE GONDERILDI:', r['data']['attributes'].get('state'))
