package org.opensky;

import android.speech.tts.TextToSpeech;
import java.io.*;
import java.net.*;
import java.util.Locale;
import org.json.JSONObject;

final class Assistant {
 private final Home home;
 private volatile int generation;
 private volatile HttpURLConnection current;
 private TextToSpeech reader;
 private String pendingText;
 private boolean ready,initializing;

 Assistant(Home home){this.home=home;}

 void speak(String text){
  if(text.isEmpty()){pendingText=null;if(reader!=null)reader.stop();return;}
  if(initializing){pendingText=text;return;}
  if(reader==null){
   initializing=true;
   pendingText=text;
   reader=new TextToSpeech(home,status->home.runOnUiThread(()->{
    initializing=false;
    if(reader==null)return;
    ready=status==TextToSpeech.SUCCESS&&reader.setLanguage(Locale.SIMPLIFIED_CHINESE)>=0;
    if(pendingText!=null)speak(pendingText);
    pendingText=null;
   }));
  }else if(ready){
   reader.speak(text.substring(0,Math.min(text.length(),3000)),TextToSpeech.QUEUE_FLUSH,null,"assistant");
  }else home.update("中文朗读未就绪，请使用系统读屏或检查语音包");
 }

 void cancel(){
  generation++;
  HttpURLConnection connection=current;
  if(connection!=null)new Thread(connection::disconnect).start();
  speak("");
 }

 void close(){cancel();if(reader!=null)reader.shutdown();reader=null;}

 void request(JSONObject command)throws Exception{
  cancel();
  int ticket=generation,id=command.getInt("id");
  String path=command.getString("path"),url=command.getString("url"),key=command.getString("key");
  if(!(path.equals("/outing")||path.equals("/desk"))||!command.optBoolean("authorized")||
    !url.matches("http://(127[.]0[.]0[.]1|10[.]0[.]2[.]2):[0-9]{1,5}|https://[a-zA-Z0-9.-]+(:[0-9]{1,5})?")||!key.matches("[A-Za-z0-9_-]{12,128}")){
   answer(ticket,id,"{\"error\":\"请核对授权、配对码和网关地址\"}");return;
  }
  byte[] body=command.getJSONObject("body").toString().getBytes("UTF-8");
  new Thread(()->{
   HttpURLConnection connection=null;
   try{
    connection=(HttpURLConnection)new URL(url+path).openConnection();
    synchronized(this){if(ticket!=generation)return;current=connection;}
    connection.setConnectTimeout(5000);connection.setReadTimeout(path.equals("/desk")?15000:100000);
    connection.setInstanceFollowRedirects(false);connection.setDoOutput(true);
    connection.setRequestProperty("Content-Type","application/json");connection.setRequestProperty("Authorization","Bearer "+key);
    try(OutputStream out=connection.getOutputStream()){out.write(body);}
    try(InputStream stream=connection.getResponseCode()==200?connection.getInputStream():connection.getErrorStream()){
     ByteArrayOutputStream bytes=new ByteArrayOutputStream();byte[] buffer=new byte[4096];int count;
     while((count=stream.read(buffer))!=-1){if(bytes.size()+count>32768)throw new IOException();bytes.write(buffer,0,count);}
     answer(ticket,id,new JSONObject(bytes.toString("UTF-8")).toString());
    }
   }catch(Exception error){answer(ticket,id,"{\"error\":\"连接中断，请检查网关。若操作过网页，请先核对当前选择。\"}");}
   finally{if(connection!=null)connection.disconnect();synchronized(this){if(current==connection)current=null;}}
  },"assistant-request").start();
 }

 private void answer(int ticket,int id,String json){
  home.runOnUiThread(()->{if(ticket==generation)home.js("window.assistantResult("+id+",JSON.parse("+JSONObject.quote(json)+"))");});
 }
}
