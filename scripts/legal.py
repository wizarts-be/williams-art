# Neemt de privacy- en cookieverklaring woordelijk over van de oude site (gedownloade HTML) en bewaart enkel de inhoud.
# Gebruik: python3 scripts/legal.py <map met old-privacy-policy.html en old-cookie-policy.html>
import re, sys
S = sys.argv[1].rstrip('/') + '/'
def clean(f):
    h = open(S + f).read()
    i = h.find('</h1>', h.find('<h1')) + 5; j = h.find('<footer', i)
    s = h[i:j]
    s = re.sub(r'<!--.*?-->', '', s, flags=re.S)
    s = re.sub(r'^.*?(?=<p[ >]|<h2)', '', s, flags=re.S)   # sociale iconen boven de tekst weg
    # Cookietabellen (Complianz): naam, vervaldatum en functie per cookie als lijstje
    cookie = r'<div class="name-header">.*?<div class="name">(.*?)</div>.*?<div class="retention">(.*?)</div>.*?<div class="function">(.*?)</div>'
    s = re.sub(cookie, lambda m: f'<li>{m.group(1)}, vervaldatum: {m.group(2)}, functie: {m.group(3)}</li>', s, flags=re.S)
    s = re.sub(r'(<div class="purpose"><h4>.*?</h4></div>)', r'\1<ul>', s)
    s = re.sub(r'(</li>)\s*</div>\s*</details>', r'\1</ul></details>', s)
    s = re.sub(r'<span class="cmplz-obfuscate">.*?</span></span>', 'info@williams-art-design.com', s, flags=re.S)
    s = re.sub(r'<(svg|script|style|label)\b.*?</\1>', '', s, flags=re.S)
    s = re.sub(r'<input[^>]*>', '', s)
    s = re.sub(r'<summary[^>]*>(.*?)</summary>', r'\1', s, flags=re.S)
    keep = {'h2', 'h3', 'h4', 'h5', 'p', 'ul', 'ol', 'li', 'a', 'br', 'strong', 'em', 'i', 'b'}
    def tag(m):
        close, name, attrs = m.group(1), m.group(2).lower(), m.group(3)
        if name not in keep: return ''
        if name == 'a' and not close:
            hr = re.search(r'href="([^"]+)"', attrs)
            return f'<a href="{hr.group(1)}" target="_blank" rel="noopener">' if hr else '<a>'
        if name == 'h5': name = 'h4'
        return f'<{close}{name}>'
    s = re.sub(r'<(/?)([a-zA-Z0-9]+)([^>]*)>', tag, s)
    s = re.sub(r'<a>(.*?)</a>', r'\1', s, flags=re.S)
    s = re.sub(r'<p>(\s|&nbsp;|\xa0)*</p>', '', s)
    s = re.sub(r'<h4>Gebruik</h4>\s*(?=<h4>)', '', s)   # lege kopjes
    return re.sub(r'\n\s*\n+', '\n', s).strip()
for f, o in [('old-privacy-policy.html', 'privacy-policy'), ('old-cookie-policy.html', 'cookie-policy')]:
    open(f'data/legal/{o}.html', 'w').write(clean(f))
