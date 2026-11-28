"""Regenerate src/modules/funeral-data/ca-facilities.json from the California Licensed Healthcare Facility Listing
(CDPH / HCAI open data on data.chhs.ca.gov and data.ca.gov, no account). Keeps only what Funeral needs: general acute
care hospitals, skilled nursing facilities, hospices and congregate living health facilities, with name, type,
address, city, ZIP, phone, latitude/longitude and the source date. Standard library only.
Run: python3 tools/fn_facilities.py [path-to-downloaded.csv]"""
import csv, io, json, os, re, sys, urllib.request, datetime

PKGS = [('https://data.chhs.ca.gov', 'healthcare-facility-locations'), ('https://data.chhs.ca.gov', 'licensed-healthcare-facility-listing'),
        ('https://data.ca.gov', 'licensed-healthcare-facility-listing'), ('https://data.chhs.ca.gov', 'licensed-and-certified-healthcare-facility-listing')]
TYPES = [('hosp', re.compile(r'GENERAL ACUTE CARE HOSPITAL', re.I)), ('snf', re.compile(r'SKILLED NURSING', re.I)),
         ('hospice', re.compile(r'HOSPICE', re.I)), ('clhf', re.compile(r'CONGREGATE LIVING', re.I))]
OUT = os.path.join(os.path.dirname(__file__), '..', 'src', 'modules', 'funeral-data', 'ca-facilities.json')

def get(url, timeout=120):
    req = urllib.request.Request(url, headers={'User-Agent': 'masjid-hub-data-refresh'})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()

def find_csv():
    for base, pid in PKGS:
        try:
            meta = json.loads(get(f'{base}/api/3/action/package_show?id={pid}', 60))['result']
        except Exception as e:  # try the next portal or id
            print('skip', base, pid, e); continue
        res = [r for r in meta.get('resources', []) if (r.get('format') or '').upper() == 'CSV']
        print('package', base, pid, [r.get('name') for r in res])
        res.sort(key=lambda r: (0 if re.search(r'facilit', r.get('name') or '', re.I) else 1, -(len(r.get('name') or ''))))
        res = [r for r in res if not re.search(r'across time|summary', r.get('name') or '', re.I)]
        for r in res:
            date = (r.get('last_modified') or r.get('created') or meta.get('metadata_modified') or '')[:10]
            if r.get('datastore_active'):  # the CKAN API answers when the file download is blocked
                try:
                    recs, off = [], 0
                    while True:
                        j = json.loads(get(f"{base}/api/3/action/datastore_search?resource_id={r['id']}&limit=10000&offset={off}"))['result']
                        recs += j['records']; off += 10000
                        if off >= j.get('total', 0) or not j['records']: break
                    cols = [f['id'] for f in j['fields'] if f['id'] != '_id']
                    buf = io.StringIO(); w = csv.DictWriter(buf, fieldnames=cols, extrasaction='ignore'); w.writeheader(); w.writerows(recs)
                    print('datastore', r.get('name'), len(recs))
                    return buf.getvalue(), f"{base}/dataset/{pid} ({r.get('name')})", date
                except Exception as e:
                    print('skip datastore', r.get('name'), e)
            try:
                return get(r['url']).decode('utf-8-sig', 'replace'), r['url'], date
            except Exception as e:
                print('skip resource', r.get('url'), e)
    raise SystemExit('No CSV could be downloaded from the listed portals.')

def col(cols, *pats):
    for p in pats:
        for c in cols:
            if re.fullmatch(p, c, re.I): return c
    return None

def main():
    if len(sys.argv) > 1:
        text, url, date = open(sys.argv[1], encoding='utf-8-sig').read(), sys.argv[1], datetime.date.today().isoformat()
    else:
        text, url, date = find_csv()
    rd = csv.DictReader(io.StringIO(text)); cols = rd.fieldnames or []
    print('columns', cols)
    c = {k: col(cols, *p) for k, p in {
        'name': [r'FACNAME', r'FACILITY_?NAME', r'NAME'], 'type': [r'FAC_FDR', r'FAC_TYPE_DESCRIPTION', r'FACILITY_?TYPE.*', r'LICENSE_CATEGORY_DESC'],
        'addr': [r'ADDRESS', r'FAC_ADDRESS', r'STREET.*'], 'city': [r'CITY', r'FAC_CITY'], 'zip': [r'ZIP', r'ZIP_?CODE', r'FAC_ZIP'],
        'phone': [r'CONTACT_PHONE_NUMBER', r'PHONE.*', r'FAC_PHONE.*'], 'lat': [r'LATITUDE', r'LAT'], 'lng': [r'LONGITUDE', r'LONG?', r'LNG'],
        'status': [r'LICENSE_STATUS_DESCRIPTION', r'STATUS.*', r'FAC_STATUS.*']}.items()}
    print('mapped', c)
    if not all(c[k] for k in ('name', 'type', 'addr', 'city', 'zip')): raise SystemExit('Unexpected columns; update the mapping.')
    rows, seen = [], set()
    for r in rd:
        t = next((k for k, p in TYPES if p.search(r.get(c['type']) or '')), None)
        if not t: continue
        st = (r.get(c['status']) or '') if c['status'] else ''
        if st and re.search(r'CLOSED|REVOKED|INACTIVE|SUSPENDED|DELICENSED', st, re.I): continue
        name = re.sub(r'\s+', ' ', r[c['name']]).strip()
        z = (r.get(c['zip']) or '')[:5]
        key = (name.upper(), z)
        if not name or key in seen: continue
        seen.add(key)
        def f(v): return re.sub(r'[|;]', ' ', (v or '').strip())
        try: lat = round(float(r.get(c['lat']) or 0), 4); lng = round(float(r.get(c['lng']) or 0), 4)
        except ValueError: lat = lng = 0
        ph = re.sub(r'\D', '', r.get(c['phone']) or '') if c['phone'] else ''
        rows.append('|'.join([f(name), t, f(r[c['addr']]).title(), f(r[c['city']]).title(), z, ph[-10:], str(lat) if lat else '', str(lng) if lng else '']))
    rows.sort()
    out = {'source': 'California Licensed Healthcare Facility Listing (CDPH/HCAI open data). ' + url, 'date': date,
           'format': 'rows: name|type|address|city|zip|phone|lat|lng separated by ;  type: hosp snf hospice clhf', 'count': len(rows), 'rows': ';'.join(rows)}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'w') as fh: json.dump(out, fh, ensure_ascii=False, separators=(',', ':'))
    print('wrote', len(rows), 'rows', os.path.getsize(OUT), 'bytes', 'source date', date)

if __name__ == '__main__':
    main()
