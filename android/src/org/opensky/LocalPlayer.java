package org.opensky;

import android.app.*;
import android.content.*;
import android.content.res.AssetFileDescriptor;
import android.os.*;
import android.view.*;
import android.webkit.*;
import java.io.*;
import java.util.*;
import org.json.JSONObject;

/** Local origin serving only the document explicitly selected in the Android picker. */
public final class LocalPlayer extends Activity {
 private WebView web;
 private static final String ORIGIN="https://player.invalid/";
 private volatile Content content;
 private final Handler handler=new Handler(Looper.getMainLooper());
 private static final class Content{
  final android.net.Uri uri;
  final String url,mime;
  Content(android.net.Uri u,String m){uri=u;mime=m;url=ORIGIN+UUID.randomUUID();}
 }
 private void eval(String code){if(web!=null)web.evaluateJavascript(code,null);}
 private void pick(){
  Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
   .setType("*/*").putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"audio/*","video/*"})
   .putExtra(Intent.EXTRA_LOCAL_ONLY,true);
  try{startActivityForResult(i,1);}catch(ActivityNotFoundException e){eval("statusText('没有可用的文件选择器')");}
 }
 private final Runnable pause=()->eval("pauseNow()");
 private final class Controls{
  @JavascriptInterface public void choose(){runOnUiThread(()->pick());}
  @JavascriptInterface public void close(){runOnUiThread(()->finish());}
  @JavascriptInterface public void timer(int minutes){
   if(minutes<0||minutes>180)return;
   runOnUiThread(()->{
    handler.removeCallbacks(pause);
    if(minutes>0)handler.postDelayed(pause,minutes*60000L);
    eval("statusText('"+(minutes==0?"已取消定时":minutes+" 分钟后暂停")+"')");
   });
  }
 }
 private WebResourceResponse reject(){
  return new WebResourceResponse("text/plain","utf-8",403,"Denied",Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
 }
 private WebResourceResponse serve(WebResourceRequest r){
  if(r.isForMainFrame()&&ORIGIN.equals(r.getUrl().toString())){
   try{return new WebResourceResponse("text/html","utf-8",getAssets().open("player.html"));}
   catch(IOException e){return reject();}
  }
  Content c=content;
  if(c==null||!c.url.equals(r.getUrl().toString())||!r.getMethod().equals("GET")||r.isForMainFrame())return reject();
  try{
   AssetFileDescriptor fd=getContentResolver().openAssetFileDescriptor(c.uri,"r");
   if(fd==null)return reject();
   long length=fd.getLength(),start=0,end=length-1;
   String range=null;
   for(Map.Entry<String,String> e:r.getRequestHeaders().entrySet())if(e.getKey().equalsIgnoreCase("Range"))range=e.getValue();
   boolean partial=range!=null&&length>0&&range.matches("bytes=[0-9]{1,17}-[0-9]{0,17}");
   if(partial){
    String[] parts=range.substring(6).split("-", -1);
    start=Long.parseLong(parts[0]);
    if(!parts[1].isEmpty())end=Math.min(end,Long.parseLong(parts[1]));
    if(start>end){fd.close();return reject();}
   }
   InputStream stream=fd.createInputStream();
   try{
    for(long rem=start;rem>0;){
     long n=stream.skip(rem);
     if(n<=0){if(stream.read()==-1)throw new EOFException();n=1;}
     rem-=n;
    }
   }catch(IOException e){stream.close();throw e;}
   Map<String,String> headers=new HashMap<>();headers.put("Cache-Control","no-store");
   final long count=length<0?Long.MAX_VALUE:end-start+1;
   if(length>=0){headers.put("Accept-Ranges","bytes");headers.put("Content-Length",""+count);}
   if(partial)headers.put("Content-Range","bytes "+start+"-"+end+"/"+length);
   InputStream body=new FilterInputStream(stream){
    long left=count;
    public int read()throws IOException{if(left==0)return -1;int n=super.read();if(n>=0)left--;return n;}
    public int read(byte[] b,int off,int len)throws IOException{if(left==0)return -1;int n=super.read(b,off,(int)Math.min(left,len));if(n>0)left-=n;return n;}
    public long skip(long n)throws IOException{long done=super.skip(Math.min(n,left));left-=done;return done;}
   };
   return new WebResourceResponse(c.mime,null,partial?206:200,partial?"Partial Content":"OK",headers,body);
  }catch(Exception e){return reject();}
 }
 protected void onCreate(Bundle state){
  super.onCreate(state);web=new WebView(this);
  web.setOnApplyWindowInsetsListener((v,in)->{android.graphics.Insets i=in.getInsets(WindowInsets.Type.systemBars());v.setPadding(i.left,i.top,i.right,i.bottom);return in;});
  WebSettings settings=web.getSettings();settings.setJavaScriptEnabled(true);settings.setAllowContentAccess(false);settings.setAllowFileAccess(false);
  settings.setMediaPlaybackRequiresUserGesture(false);settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
  web.addJavascriptInterface(new Controls(),"Player");
  web.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return true;}
   public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest r){return serve(r);}
  });
  setContentView(web);
  web.loadUrl(ORIGIN);
 }
 protected void onActivityResult(int code,int result,Intent data){
  super.onActivityResult(code,result,data);
  if(code!=1||result!=RESULT_OK||data==null||data.getData()==null)return;
  android.net.Uri u=data.getData();
  if(!"content".equals(u.getScheme()))return;
  try{
   String m=getContentResolver().getType(u);
   if(m==null||!m.matches("(video|audio)/[a-zA-Z0-9.+_-]+"))throw new IOException();
   handler.removeCallbacks(pause);content=new Content(u,m);
   eval("openMedia("+JSONObject.quote(content.url)+")");
  }catch(Exception e){eval("statusText('文件类型不支持')");}
 }
 protected void onPause(){eval("document.querySelector('video').pause()");super.onPause();}
 protected void onDestroy(){handler.removeCallbacksAndMessages(null);content=null;web.destroy();web=null;super.onDestroy();}
}
