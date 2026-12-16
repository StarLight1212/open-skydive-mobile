package org.opensky;

import android.media.*;
import android.os.SystemClock;
import java.io.*;
import java.net.*;
import org.json.JSONObject;

// Explicit push to talk only. Temporary mono PCM stays in memory.
final class Dictation {
 private final Home home;
 private volatile long generation;
 private volatile boolean recording;
 Dictation(Home h){home=h;}
 void cancel(){generation++;recording=false;}
 boolean finish(){if(!recording)return false;recording=false;return true;}
 void start(String url,String token){
  if(!url.matches("http://(127[.]0[.]0[.]1|10[.]0[.]2[.]2):[0-9]{1,5}|https://[a-zA-Z0-9.-]+(:[0-9]{1,5})?")||!token.matches("[a-zA-Z0-9_-]{12,128}")){Home.update("请先配对语音网关");return;}
  long id=++generation;recording=true;
  home.js("recordingState(true)");
  Home.update("正在录音，点麦克风结束。最长 12 秒。");
  new Thread(()->{
   HttpURLConnection c=null;
   try{
    int size=Math.max(AudioRecord.getMinBufferSize(16000,16,2),8192);
    AudioRecord r=new AudioRecord(MediaRecorder.AudioSource.MIC,16000,16,2,size);
    ByteArrayOutputStream audio=new ByteArrayOutputStream();
    try{
     byte[] buf=new byte[3200];r.startRecording();long t=SystemClock.elapsedRealtime();
     while(id==generation&&recording&&SystemClock.elapsedRealtime()-t<12000){
      int n=r.read(buf,0,buf.length);
      if(n<=0)throw new IOException();audio.write(buf,0,n);
     }
    }finally{r.release();}
    if(id!=generation)return;
    recording=false;
    home.runOnUiThread(()->{if(id==generation){home.js("recordingState(false)");Home.update("正在识别中文…");}});
    c=(HttpURLConnection)new URL(url+"/speech").openConnection();
    c.setConnectTimeout(4000);c.setReadTimeout(20000);c.setInstanceFollowRedirects(false);c.setDoOutput(true);
    c.setRequestProperty("Content-Type","application/octet-stream");c.setRequestProperty("Authorization","Bearer "+token);
    try(OutputStream out=c.getOutputStream()){audio.writeTo(out);}
    InputStream stream=c.getResponseCode()==200?c.getInputStream():c.getErrorStream();
    try(BufferedReader in=new BufferedReader(new InputStreamReader(stream,"UTF-8"))){
     JSONObject result=new JSONObject(in.readLine());
     home.runOnUiThread(()->{if(id==generation){
      if(result.has("text")){Home.update("已转写，请核对后再提交");home.js("dictated("+JSONObject.quote(result.optString("text"))+")");}
      else Home.update(result.optString("error","语音识别未完成"));
     }});
    }
   }catch(Exception e){home.runOnUiThread(()->{if(id==generation){recording=false;home.js("recordingState(false)");Home.update("未能识别，请检查麦克风与网关或使用键盘");}});}
   finally{if(c!=null)c.disconnect();}
  },"push-to-talk").start();
 }
}
