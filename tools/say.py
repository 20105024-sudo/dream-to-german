# Usage: say.py jobs.json outdir   jobs: [{"v":"thorsten","t":"text","f":"file.mp3"}]
import sys, json, subprocess, os
from multiprocessing import Pool
# Folder with the sherpa-onnx Piper models (vits-piper-de_DE-*), from github.com/k2-fsa/sherpa-onnx releases, tag tts-models
R=os.environ.get('VOICES','voices')+'/vits-piper-de_DE-'
V={'thorsten':'thorsten-high','kerstin':'kerstin-low','ramona':'ramona-low','karlsson':'karlsson-low','eva':'eva_k-x_low'}
M={}
def tts(v):
    if v not in M:
        import glob
        from piper_tts import PiperVoice
        M[v]=PiperVoice.load(glob.glob(R+V[v]+'/*.onnx')[0])
    return M[v]
def one(j):
    out=os.path.join(sys.argv[2],j['f'])
    if os.path.exists(out): return 0
    os.makedirs(os.path.dirname(out),exist_ok=True)
    from piper_tts.config import SynthesisConfig
    v=tts(j['v']); sr=v.config.sample_rate
    pcm=b''.join(c.audio_int16_bytes for c in v.synthesize(j['t'],SynthesisConfig(length_scale=j.get('s',1.1),noise_scale=.5,noise_w_scale=.6,sentence_silence=.25)))
    subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(sr),'-ac','1','-i','-','-af','silenceremove=start_periods=1:start_threshold=-50dB,loudnorm=I=-18:TP=-2,apad=pad_dur=0.12','-ar','22050','-b:a','32k',out],input=pcm,check=True)
    return 1
if __name__=='__main__':
    J=json.load(open(sys.argv[1]))
    with Pool(4) as p: print(sum(p.imap_unordered(one,J,chunksize=8)),'made of',len(J))
