package org.opensky;

import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.graphics.*;
import android.os.*;
import android.view.*;
import android.webkit.*;
import android.speech.*;
import org.json.*;
import java.io.*;
import java.util.*;

public class Home extends Activity {
 WebView web;
 final Dictation dictation=new Dictation(this);
 final Assistant assistant=new Assistant(this);
 static JSONObject apps,config;
 static String status="就绪",trace="";
 static java.lang.ref.WeakReference<Home> visible=new java.lang.ref.WeakReference<>(null);
 static boolean research(Context c){return c.getPackageName().endsWith(".research");}
 static JSONObject apps(Context c){
  if(apps==null)try(InputStream in=c.getAssets().open("catalog.json")){
   ByteArrayOutputStream out=new ByteArrayOutputStream();byte[] buf=new byte[4096];int n;
   while((n=in.read(buf))!=-1)out.write(buf,0,n);
   config=new JSONObject(out.toString("UTF-8"));
   apps=config.getJSONObject("apps");
  }catch(Exception e){throw new IllegalStateException(e);}
  return apps;
 }
 static void update(String msg){
  status=msg; Home a=visible.get(); if(a!=null)a.refresh();
 }
 static boolean handoff(String name){
  if(name.equals("支付宝")||name.equals("微信"))return true;
  JSONArray list=config.optJSONArray("assist");
  if(list!=null)for(int n=0;n<list.length();n++)if(name.equals(list.optString(n)))return false;
  return true; // Extensions are launch-only until explicitly enabled.
 }
 static List<String> packages(Context c,String name){
  List<String> ids=new ArrayList<>();
  String pkg=apps(c).optString(name);
  if(pkg.isEmpty())return ids;
  ids.add(pkg);
  JSONArray others=config.optJSONObject("variants").optJSONArray(name);
  if(others!=null)for(int i=0;i<others.length();i++)ids.add(others.optString(i));
  return ids;
 }
 static Intent launch(Context c,String name){
  for(String pkg:packages(c,name)){
   Intent intent=c.getPackageManager().getLaunchIntentForPackage(pkg);
   if(intent!=null)return intent;
  }
  return null;
 }
 static String name(Context c,String pkg){
  for(Iterator<String> it=apps(c).keys();it.hasNext();){
   String k=it.next();
   if(packages(c,k).contains(pkg))return k;
  }
  return "";
 }
 protected void onCreate(Bundle b){
  super.onCreate(b);apps(this);
  web=new WebView(this);
  web.setOnApplyWindowInsetsListener((v,w)->{Insets i=w.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout());v.setPadding(i.left,i.top,i.right,i.bottom);return w;});
  web.getSettings().setJavaScriptEnabled(true);web.getSettings().setAllowFileAccess(false);
  web.getSettings().setAllowContentAccess(false);web.getSettings().setBlockNetworkLoads(true);
  web.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}
   public void onPageFinished(WebView v,String url){refresh();}
  });
  web.addJavascriptInterface(new Bridge(),"Sky");setContentView(web);web.loadUrl("file:///android_asset/index.html");
 }
 protected void onResume(){super.onResume();visible=new java.lang.ref.WeakReference<>(this);refresh();}
 protected void onPause(){assistant.speak("");dictation.cancel();js("window.recordingState&&recordingState(false)");visible.clear();super.onPause();}
 protected void onDestroy(){assistant.close();web.destroy();super.onDestroy();}
 void js(String s){if(!isDestroyed())web.evaluateJavascript(s,null);}
 void refresh(){

  try{
   JSONObject o=new JSONObject();o.put("status",status);o.put("trace",trace);
   o.put("research",research(this));o.put("ready",Pilot.live!=null);
   o.put("active",Pilot.live!=null&&Pilot.live.active);
   o.put("speaks",Pilot.live!=null&&Pilot.live.speakingReady);
   o.put("audio",Pilot.speechIntent().resolveActivity(getPackageManager())!=null);
   o.put("emulator",Build.FINGERPRINT.contains("generic")||Build.MODEL.contains("sdk_gphone"));
   JSONArray installed=new JSONArray();
   for(Iterator<String> it=apps.keys();it.hasNext();){String k=it.next();if(launch(this,k)!=null)installed.put(k);}
   o.put("installed",installed);
   js("window.syncState&&syncState("+o+")");
  }catch(Exception ignored){}
 }
 void voice(){
  if(checkSelfPermission(android.Manifest.permission.RECORD_AUDIO)!=PackageManager.PERMISSION_GRANTED){
   requestPermissions(new String[]{android.Manifest.permission.RECORD_AUDIO},5);return;
  }
  try{startActivityForResult(Pilot.speechIntent(),11);}catch(Exception e){update("未安装语音识别服务，请使用键盘输入");}
 }
 public void onRequestPermissionsResult(int code,String[] p,int[] r){
  if(r.length==0||r[0]!=PackageManager.PERMISSION_GRANTED){update("麦克风未授权，仍可输入文字或使用首页按钮");return;}
  if(code==5)voice();else if(code==6)update("麦克风已授权，请再点一次开始录音");
 }
 void announce(String result){
  update(result);
  if(!getSystemService(android.view.accessibility.AccessibilityManager.class).isTouchExplorationEnabled())assistant.speak(result);
 }
 protected void onActivityResult(int code,int result,Intent data){
  super.onActivityResult(code,result,data);
  if(code==11&&result==RESULT_OK&&data!=null){
   ArrayList<String> words=data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
   if(words!=null&&!words.isEmpty())js("voiceResult("+JSONObject.quote(words.get(0))+")");
  }
 }
 final class Bridge{
  @JavascriptInterface public void command(String payload){
   runOnUiThread(()->{
    try{
     JSONObject d=new JSONObject(payload);String op=d.getString("op");Pilot p=Pilot.live;
     switch(op){
      case "clock":announce(new java.text.SimpleDateFormat("M月d日 EEEE HH点mm分",Locale.CHINA).format(new Date()));break;
      case "battery":
       BatteryManager battery=getSystemService(BatteryManager.class);
       int percent=battery.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY);
       announce(percent<0||percent>100?"无法读取电量":"剩余电量 "+percent+"%"+(battery.isCharging()?"，正在充电":""));break;
      case "reader":
       if(p!=null&&p.active){update("请先停止当前任务");break;}
       startActivity(new Intent(Home.this,TextReader.class).putExtra(Intent.EXTRA_TEXT,d.optString("text")));break;
      case "assist":assistant.request(d);break;
      case "cancelAssist":assistant.cancel();break;
      case "readAssist":assistant.speak(d.optString("text"));break;
      case "media":
       if(p!=null&&p.active){update("请先停止当前任务");break;}
       startActivity(new Intent(Home.this,LocalPlayer.class));break;
      case "calendar":
       if(p!=null&&p.active){update("请先停止当前任务");break;}
       String text=d.optString("title").trim();
       if(text.isEmpty()){update("先输入日程标题");break;}
       try{
        startActivity(new Intent(Intent.ACTION_INSERT,android.provider.CalendarContract.Events.CONTENT_URI)
         .putExtra(android.provider.CalendarContract.Events.TITLE,text));
       }catch(ActivityNotFoundException ex){update("没有可用的日历应用，请先安装");}
       break;
      case "sync":refresh();break;
      case "dictate":
       if(dictation.finish())break;
       if(!d.optBoolean("consent")){update("请先授权语音上传");break;}
       if(checkSelfPermission(android.Manifest.permission.RECORD_AUDIO)!=PackageManager.PERMISSION_GRANTED){requestPermissions(new String[]{android.Manifest.permission.RECORD_AUDIO},6);break;}
       dictation.start(d.getString("url"),d.getString("key"));break;
      case "cancelVoice":dictation.cancel();js("recordingState(false)");break;
      case "voice":voice();break;
      case "settings":startActivity(new Intent(android.provider.Settings.ACTION_ACCESSIBILITY_SETTINGS));break;
      case "open":
       if(p!=null&&p.active)p.stop("已交还控制");
       Intent i=launch(Home.this,d.getString("app"));if(i==null)update("此应用未安装或没有可用入口");else{update("已请求打开"+d.getString("app"));startActivity(i);}break;
      case "run":if(p==null)update("请先在系统设置启用本版本的无障碍服务");else p.start(d);break;
      case "reply":if(p!=null&&p.active)p.reply(d.getString("goal"));break;
      case "stop":if(p!=null)p.stop("已停止");break;
      case "share":if(research(Home.this)&&!trace.isEmpty())startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,trace),"导出本次指标"));break;
     }
    }catch(Exception e){update("操作失败，请检查设备设置");}
   });
  }
 }
}
