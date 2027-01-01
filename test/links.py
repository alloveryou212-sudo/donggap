# Every link, picture and script of the built site leads to a file that is there. usage: python3 test/links.py <dist> <site address>
import os,re,sys,html,urllib.parse as U,collections
D=os.path.abspath(sys.argv[1]); B=sys.argv[2]
bad=collections.Counter(); ex={}; n=0; ids={}
def idset(p):
    if p not in ids: ids[p]=set(re.findall(r'\bid="([^"]+)"',open(p,encoding='utf8').read()))
    return ids[p]
for r,_,fs in os.walk(D):
    for f in fs:
        if not f.endswith('.html'): continue
        p=os.path.join(r,f); h=open(p,encoding='utf8').read(); base=B+os.path.relpath(r,D).replace('./','')+'/' if r!=D else B
        h=re.sub(r'<script[\s\S]*?</script>','',h)
        for a in re.findall(r'(?:href|src)="([^"]+)"',h)+re.findall(r'(?:og:image|og:url)" content="([^"]+)"',h):
            a=html.unescape(a)
            if a.startswith(('mailto:','data:','tel:','webcal:')): continue
            u=U.urljoin(base,a); 
            if not u.startswith(B): continue
            n+=1; q,_,frag=u.partition('#'); q=q.split('?')[0]; t=D+'/'+U.unquote(q[len(B):])
            if t.endswith('/'): t+='index.html'
            if not os.path.exists(t): k='missing '+re.sub(r'^(g|s|n|y|k)/[^/]+/',r'\1/*/',q[len(B):]); bad[k]+=1; ex.setdefault(k,(p[len(D):],a)); continue
            if frag and not re.match(r'(s|g|f|we)=',frag) and t.endswith('.html') and U.unquote(frag) not in idset(t): k='no #'+frag+' in '+t[len(D):][:20]; bad[k]+=1; ex.setdefault(k,(p[len(D):],a))
print(n,'links'); 
for k,c in bad.most_common(30): print(c,k,ex[k])
sys.exit(1 if bad else 0)
