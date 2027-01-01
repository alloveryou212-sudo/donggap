# a quiet bed, three soft ticks before each midnight, a slow swell while the light goes round, and a low bell as the ring closes. All made here from sines.
import json, sys, numpy as np, wave
m=json.load(open(sys.argv[1])); T=m['seconds']; M=dict((k,v) for k,v in m['marks']); sr=48000; n=int(T*sr); L=np.zeros(n); R=np.zeros(n); t=np.arange(n)/sr
def add(at,sig,pan=0.5):
    i=int(at*sr)
    if i>=n: return
    s=sig[:n-i]; L[i:i+len(s)]+=s*np.cos(pan*np.pi/2); R[i:i+len(s)]+=s*np.sin(pan*np.pi/2)
def env(d,a,r): 
    x=np.arange(int(d*sr))/sr; return np.minimum(1,x/a)*np.minimum(1,np.maximum(0,(d-x)/r)),x
def pad(at,d,fs,g):
    e,x=env(d,2.2,2.6); s=sum(np.sin(2*np.pi*f*x+np.sin(2*np.pi*.13*x+i))*(1/(1+i*.35)) for i,f in enumerate(fs)); s+=.35*sum(np.sin(2*np.pi*2*f*x) for f in fs[:2]); add(at,s*e*g,.42); add(at+.012,s*e*g,.58)
chords=[[130.81,196,246.94,329.63],[110,164.81,220,261.63,329.63],[87.31,174.61,220,261.63],[98,146.83,196,293.66]]
k=0; at=0
while at<T: pad(at,9.5,chords[k%4],.018); at+=7.2; k+=1
def tick(at): e,x=env(.16,.002,.15); add(at,np.sin(2*np.pi*880*x)*np.exp(-x*34)*.10,.5)
def bell(at,g=.16):
    x=np.arange(int(6*sr))/sr
    for f,a,d in [(261.63,1,.55),(523.25,.5,.9),(783.99,.32,1.3),(1046.5,.16,2.0),(1318.5,.09,2.6)]: add(at,np.sin(2*np.pi*f*x)*np.exp(-x*d)*np.minimum(1,x/.006)*a*g,.5)
def swell(at,d):
    x=np.arange(int(d*sr))/sr; p=x/d
    for f0,f1,g in [(130.81,261.63,.03),(196,392,.022)]: ph=2*np.pi*np.cumsum(f0*(f1/f0)**p)/sr; add(at,np.sin(ph)*np.sin(np.pi*p*.5)**2*np.minimum(1,(1-p)*9)*g*1.6,.35); add(at,np.sin(ph*1.003)*np.sin(np.pi*p*.5)**2*np.minimum(1,(1-p)*9)*g*1.6,.65)
rng=np.random.default_rng(7)
def burst(at):
    # air that opens, a low soft push, and glass that falls slowly: all soft, nothing sharp
    d=4.2; N=int(d*sr); x=np.arange(N)/sr
    for pan in (.25,.75):
        z=rng.standard_normal(N); F=np.fft.rfft(z); fr=np.fft.rfftfreq(N,1/sr); F*=np.exp(-((np.log2(np.maximum(fr,1)/2300))**2)/1.1); z=np.fft.irfft(F,N); z/=np.abs(z).max(); add(at-.12,z*np.minimum(1,x/.34)**2*np.exp(-np.maximum(0,x-.34)*1.5)*.07,pan)
    add(at,np.sin(2*np.pi*(62*x-6*np.minimum(x,.5)**2))*np.minimum(1,x/.03)*np.exp(-x*2.6)*.17,.5)
    notes=[1046.5,1318.5,1568,1975.5,2093,2637,3136,3951]
    for i in range(26):
        w=.05+rng.random()**1.6*2.9; f=notes[rng.integers(0,8)]; y=x[:int(1.5*sr)]; add(at+w,(np.sin(2*np.pi*f*y)+.3*np.sin(2*np.pi*f*2.76*y)*np.exp(-y*9))*np.minimum(1,y/.004)*np.exp(-y*3.4)*.022*(1-w/3.6),rng.random()*.8+.1)
for lit in [x for x in ('light','light2') if x in M]:
    z=M[lit]
    for s in (3,2,1): tick(z-s)
    swell(z,7); bell(z+7,.19); burst(z+7)
out=np.stack([L,R],1); f=int(1.8*sr); out[-f:]*=np.linspace(1,0,f)[:,None]; out/=max(1,np.abs(out).max()/.8); w=wave.open(sys.argv[2],'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((out*32767).astype('<i2').tobytes())
