"""Decode a single local 16 kHz mono, signed little-endian PCM utterance."""
import ctypes as c,json,os,sys
def recognizer():
 lib=c.CDLL(os.environ["SKY_VOSK_LIB"])
 def bind(name,restype,*types):
  f=getattr(lib,'vosk_'+name); f.argtypes=types; f.restype=restype; return f
 ptr=c.c_void_p
 bind('set_log_level',None,c.c_int)(-1)
 model=bind('model_new',ptr,c.c_char_p)(os.fsencode(os.environ["SKY_VOSK_MODEL"]))
 if not model:raise RuntimeError('No Vosk model')
 rec=bind('recognizer_new',ptr,ptr,c.c_float)(model,16000)
 if not rec:raise RuntimeError('No recognizer')
 feed=bind('recognizer_accept_waveform',c.c_int,ptr,c.c_char_p,c.c_int)
 result=bind('recognizer_result',c.c_char_p,ptr)
 end=bind('recognizer_final_result',c.c_char_p,ptr)
 data=sys.stdin.buffer.read(480001)
 if not 6400<=len(data)<=480000 or len(data)%2:raise ValueError('Invalid PCM')
 parts=[]
 for offset in range(0,len(data),4000):
  block=data[offset:offset+4000]
  if feed(rec,block,len(block))==1:parts.append(json.loads(result(rec))['text'])
 parts.append(json.loads(end(rec))['text'])
 print(json.dumps({'text':''.join(parts).replace(' ','')}))
if __name__=='__main__':recognizer()
