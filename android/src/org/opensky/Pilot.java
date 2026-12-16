package org.opensky;
import android.accessibilityservice.*;
import android.content.*;
import android.graphics.*;
import android.os.*;
import android.view.*;
import android.view.accessibility.*;
import android.widget.*;
import android.speech.*;
import android.speech.tts.*;
import org.json.*;
import java.io.*;
import java.net.*;
import java.util.*;
import java.util.concurrent.*;

public class Pilot extends AccessibilityService {
 static Pilot live;
 final Handler deadline=new Handler(Looper.getMainLooper());
 final Handler main=new Handler(Looper.getMainLooper());
 final ExecutorService worker=Executors.newSingleThreadExecutor();
 TextToSpeech tts;SpeechRecognizer mic;boolean speakingReady;
 WindowManager wm; LinearLayout bar;TextView label; Button confirm;
 boolean active,images,waiting,dual;String localQuery="";int localStep=0;volatile int epoch;int steps,tries;
 long begun;
 volatile HttpURLConnection current;
 String goal="",key="",url="",app="首页",last="";
 JSONArray history;
 Runnable pending;
 static final String RISK=".*(支付|下单|提交|发送|发出|发布|购买|付款|转账|删除|授权|同意|登录|登陆|注册|加入购物车|加购|充值|红包|提现|理财|基金|定投|交易|开通|分享|绑定|订阅|预订|预定|确认|结算|允许|接受|立即订|兑换|安装|续费|pay|buy|order|send|submit|delete|allow|confirm).*";
 static final String PRIVATE=".*(验证码|收银台|身份证|银行卡|支付密码|收货地址|输入密码|短信校验|人脸验证|指纹验证|确认订单).*";
 static boolean restricted(String s){return s.toLowerCase(Locale.ROOT).matches(RISK);}
 static String clean(CharSequence c){return c==null?"":c.toString().replaceAll("[\\p{Cntrl}•]"," ").replaceAll("\\d{7,}","[数字]").trim();}
 static String brief(String s,int n){return s.length()>n?s.substring(0,n):s;}
 protected void onServiceConnected(){
  live=this;wm=(WindowManager)getSystemService(WINDOW_SERVICE);
  tts=new TextToSpeech(this,s->{if(tts!=null&&s==0){speakingReady=tts.setLanguage(Locale.SIMPLIFIED_CHINESE)>=0;Home.update(Home.status);}});
  Home.update("服务已连接，请只启用一个版本");
 }
 public void onDestroy(){stop("服务已断开");live=null;if(tts!=null)tts.shutdown();worker.shutdownNow();super.onDestroy();}
 public void onInterrupt(){stop("系统已中断");}
 long changed;
 public void onAccessibilityEvent(AccessibilityEvent e){
  if(active&&Home.packages(this,app).contains(String.valueOf(e.getPackageName())))changed=SystemClock.elapsedRealtime();
 }
 void say(String s){
  Home.update(s);if(label!=null)label.setText(s);
  if(speakingReady)tts.speak(s,TextToSpeech.QUEUE_FLUSH,null,"state");
 }
 void cancel(){
  epoch++;main.removeCallbacksAndMessages(null);
  pending=null;if(confirm!=null){confirm.setEnabled(false);confirm.setAlpha(.48f);}
  HttpURLConnection c=current;if(c!=null)new Thread(c::disconnect).start();
  if(mic!=null){mic.destroy();mic=null;}if(tts!=null)tts.stop();
 }
 void stop(String why){
  if(active)metric(why.equals("已停止")?"cancelled":why.contains("超时")?"timeout":"stop",0,null);
  active=false;deadline.removeCallbacksAndMessages(null);cancel();key="";history=null;goal="";last="";
  if(bar!=null){try{wm.removeViewImmediate(bar);}catch(Exception ignored){}bar=null;label=null;confirm=null;}
  say(why);
 }
 void pause(String msg){metric("paused",0,null);cancel();waiting=true;say(msg);}
 Button button(String s,Runnable r){
  Button b=new Button(this);b.setText(s);b.setTextSize(16);b.setTextColor(Color.WHITE);
  android.graphics.drawable.GradientDrawable shape=new android.graphics.drawable.GradientDrawable();
  shape.setColor(Color.parseColor(s.equals("停止")?"#AC3026":"#303030"));shape.setCornerRadius(80);
  b.setBackground(shape);b.setMinWidth(0);b.setMinimumWidth(0);b.setPadding(6,8,6,8);b.setOnClickListener(v->r.run());return b;
 }
 void overlay(){
  bar=new LinearLayout(this);bar.setOrientation(1);bar.setBackgroundColor(Color.parseColor("#161616"));bar.setPadding(14,12,14,18);
  label=new TextView(this);label.setTextColor(Color.WHITE);label.setTextSize(17);label.setMaxLines(4);label.setPadding(24,14,24,14);
  bar.addView(label); LinearLayout row=new LinearLayout(this);
  confirm=button("执行",()->{Runnable action=pending;if(action!=null){pending=null;confirm.setEnabled(false);confirm.setAlpha(.48f);action.run();}});
  confirm.setEnabled(false);confirm.setAlpha(.48f);
  Button move=button("移位",()->{WindowManager.LayoutParams l=(WindowManager.LayoutParams)bar.getLayoutParams();l.gravity=l.gravity==Gravity.TOP?Gravity.BOTTOM:Gravity.TOP;wm.updateViewLayout(bar,l);});
  for(Button b:new Button[]{button("说话",this::listen),confirm,move,button("停止",()->stop("已停止"))}){LinearLayout.LayoutParams q=new LinearLayout.LayoutParams(0,(int)(52*getResources().getDisplayMetrics().density),1);q.setMargins(6,8,6,4);row.addView(b,q);}
  bar.addView(row);WindowManager.LayoutParams lp=new WindowManager.LayoutParams(-1,-2,WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,PixelFormat.TRANSLUCENT);lp.gravity=Gravity.TOP;wm.addView(bar,lp);
 }
 void start(JSONObject d){
  if(active)stop("已重置");
  String u=d.optString("url"),k=d.optString("key"),g=d.optString("goal").trim();
  if(!u.matches("http://(127[.]0[.]0[.]1|10[.]0[.]2[.]2):[0-9]{1,5}|https://[a-zA-Z0-9.-]+(:[0-9]{1,5})?")||!k.matches("[a-zA-Z0-9_-]{12,128}")||g.isEmpty()||!d.optBoolean("consent")){Home.update("请检查配对地址、配对码、授权和任务");return;}
  active=true;waiting=false;images=d.optBoolean("images");url=u+"/step";key=k;goal=g;app="首页";steps=tries=localStep=0;dual=d.optBoolean("dual");localQuery="";
  history=new JSONArray();Home.trace="";begun=SystemClock.elapsedRealtime();
  deadline.postDelayed(()->stop("任务超时，已停止"),600000);
  try{overlay();say("任务已开始，点停止可随时退出");plan();}catch(Exception e){stop("悬浮控制不可用，已停止");}
 }
 void reply(String text){
  if(!active||text.trim().isEmpty())return;
  if(text.matches(".*(停止|停下|停一下|取消任务|不要了).*")){stop("已停止");return;}
  if(pending!=null&&text.matches("^(确认|执行|确认执行)[。！]?$")){confirm.performClick();return;}
  cancel();waiting=false;tries=0;localQuery="";
  history.put(new JSONObject(Collections.singletonMap("user",brief(text,500))));
  plan();
 }
 static Intent speechIntent(){return new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,RecognizerIntent.LANGUAGE_MODEL_FREE_FORM).putExtra(RecognizerIntent.EXTRA_LANGUAGE,"zh-CN");}
 void listen(){
  if(!active)return;
  Runnable requested=pending;
  pause("请说话");if(tts!=null)tts.stop();
  if(!SpeechRecognizer.isRecognitionAvailable(this)||checkSelfPermission(android.Manifest.permission.RECORD_AUDIO)!=0){say("请回到助手使用语音或键盘输入");return;}
  int id=epoch;
  mic=SpeechRecognizer.createSpeechRecognizer(this);mic.setRecognitionListener(new RecognitionListener(){
   public void onReadyForSpeech(Bundle b){} public void onBeginningOfSpeech(){} public void onRmsChanged(float f){} public void onBufferReceived(byte[] b){}public void onEndOfSpeech(){}public void onEvent(int e,Bundle b){}public void onPartialResults(Bundle b){}
   public void onError(int e){if(id==epoch)pause("语音识别不可用，请回到助手输入");}
   public void onResults(Bundle b){if(id!=epoch)return;ArrayList<String>a=b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
    if(a!=null&&!a.isEmpty()){pending=requested;confirm.setEnabled(requested!=null);confirm.setAlpha(requested==null?.48f:1f);reply(a.get(0));}else pause("没有听清");}
  });mic.startListening(speechIntent());
 }
 class Frame{
  StringBuilder text=new StringBuilder();Map<String,AccessibilityNodeInfo> targets=new HashMap<>();
  AccessibilityNodeInfo field,scroll;boolean sensitive;int seen;
  void add(AccessibilityNodeInfo n,int depth){
   if(n==null||depth>28||seen++>450||text.length()>5800||sensitive)return;
   if(n.isPassword()){sensitive=true;return;}
   if(n.isVisibleToUser()){
    String v=brief(clean(n.getText())+" "+clean(n.getContentDescription()),95).trim();
    if(v.matches(PRIVATE)){sensitive=true;return;}
    if(n.isEnabled()&&n.isEditable()&&(v.contains("搜索")||clean(n.getViewIdResourceName()).toLowerCase(Locale.ROOT).contains("search")||clean(n.getHintText()).contains("搜索")))field=n;
    if(n.isScrollable()&&scroll==null)scroll=n;
    if(!v.isEmpty()){
     if(n.isSelected())v+=" [已选中]";
     AccessibilityNodeInfo click=n;for(int k=0;k<3&&click!=null&&!click.isClickable();k++)click=click.getParent();
     if(click!=null&&click.isClickable()&&click.isEnabled()&&click.isVisibleToUser()&&!restricted(v)&&!restricted(clean(click.getText())+" "+clean(click.getContentDescription()))){
      String id=""+(targets.size()+1);targets.put(id,click);text.append(id+" • ");
     }else text.append("- ");
     text.append(v).append("\n");
    }
   }
   for(int j=0;j<n.getChildCount()&&seen<452;j++)add(n.getChild(j),depth+1);
  }
 }
 Frame inspect(){
  Frame f=new Frame();if(app.equals("首页"))return f;
  if(Home.handoff(app))return null;
  AccessibilityNodeInfo root=getRootInActiveWindow();
  if(root==null||!Home.name(this,String.valueOf(root.getPackageName())).equals(app))return null;
  f.add(root,0);return f;
 }
 void later(){
  int id=epoch;long start=SystemClock.elapsedRealtime();
  main.postDelayed(new Runnable(){public void run(){
   if(id!=epoch||!active)return;
   long now=SystemClock.elapsedRealtime();
   if(now-start<3000&&(now-changed<300||inspect()==null)){main.postDelayed(this,200);return;}plan();
  }},650);
 }
 boolean fast(Frame f){
  try{
   if(app.equals("首页")&&history.length()==0){
    String command=goal.replaceFirst("^(请)?(帮我)?(打开|启动|进入|在)","").replaceFirst("^(B站|b站|bilibili)","哔哩哔哩");
    for(Iterator<String> it=Home.apps(this).keys();it.hasNext();){
     String name=it.next();if(!command.startsWith(name))continue;
     String rest=command.substring(name.length());
     if(!rest.matches("^[，, ]*(搜索|搜一下|搜|查找).{1,36}$"))break;
     String term=rest.replaceFirst("^[，, ]*(搜索|搜一下|搜|查找)","").replaceFirst("[。！]$","");
     if(term.isEmpty()||restricted(term)||term.matches(".*[，,。；！].*"))break;
     localQuery=term;localStep++;
     decide(new JSONObject().put("action","open").put("target",name).put("say","打开"+name),"",0);
     return true;
    }
   }
   if(!localQuery.isEmpty()&&f.field!=null&&!localQuery.equals(clean(f.field.getText()))){
    String term=localQuery;localQuery="";localStep++;
    decide(new JSONObject().put("action","search").put("target",term),f.text.toString(),0);return true;
   }
   if(!localQuery.isEmpty()&&localStep==1){
    String match=null;
    for(String line:f.text.toString().split("\n"))if(line.matches("[0-9]+ • (搜索|搜索框|点击搜索|Search)")){
     if(match!=null)return false;match=line.split(" ")[0];
    }
    if(match!=null){localStep++;decide(new JSONObject().put("action","tap").put("target",match),f.text.toString(),0);return true;}
   }
  }catch(Exception ignored){localQuery="";}
  localQuery="";return false;
 }
 void plan(){
  waiting=false;
  if(localStep+steps>=60||SystemClock.elapsedRealtime()-begun>600000){stop("已到本次任务上限");return;}
  Frame f=inspect();
  if(f==null){pause("目标页面不在前台，请返回目标应用再继续，或停止");return;}
  if(f.sensitive){stop("敏感页面，请本人接管");return;}
  if(!app.equals("首页"))metric("verified_open",0,null);
  if(!dual&&fast(f))return;
  int id=epoch;
  try{
   JSONObject d=new JSONObject().put("goal",goal).put("app",app).put("dual",dual).put("history",history).put("screen",f.text.toString());
   if(images&&!app.equals("首页")){
    takeScreenshot(Display.DEFAULT_DISPLAY,worker,new TakeScreenshotCallback(){
     public void onFailure(int code){main.post(()->{if(id==epoch)pause("屏幕采集不可用，已暂停");});}
     public void onSuccess(ScreenshotResult shot){
      try(android.hardware.HardwareBuffer buf=shot.getHardwareBuffer()){
       Bitmap b=Bitmap.wrapHardwareBuffer(buf,shot.getColorSpace());
       float scale=Math.min(1f,1100f/Math.max(b.getWidth(),b.getHeight()));
       Bitmap small=Bitmap.createScaledBitmap(b,Math.round(b.getWidth()*scale),Math.round(b.getHeight()*scale),true);
       ByteArrayOutputStream out=new ByteArrayOutputStream();small.compress(Bitmap.CompressFormat.JPEG,76,out);
       String data="data:image/jpeg;base64,"+android.util.Base64.encodeToString(out.toByteArray(),2);
       main.post(()->{if(id!=epoch)return;Frame now=inspect();
        if(now==null||now.sensitive||!now.text.toString().equals(f.text.toString())){pause("页面已变化，截图未上传");return;}
        try{d.put("image",data);request(d,id);}catch(Exception e){pause("图像处理失败");}});
      }catch(Exception e){main.post(()->{if(id==epoch)pause("截图失败");});}
     }
    });
   }else request(d,id);
  }catch(Exception e){pause("无法读取页面");}
 }
 void request(JSONObject d,int id){
  String body=d.toString(),endpoint=url,secret=key,screen=d.optString("screen");steps++;
  long sent=SystemClock.elapsedRealtime();
  label.setText("正在分析 · "+app+" · 第 "+steps+" 步");
  Home.update("Terra Medium 正在分析"+app+"，可随时停止");
  worker.execute(()->{
   HttpURLConnection c=null;
   try{
    if(id!=epoch)return;
    c=(HttpURLConnection)new URL(endpoint).openConnection(); current=c;
    c.setInstanceFollowRedirects(false);c.setConnectTimeout(6500);c.setReadTimeout(dual?145000:74000);c.setDoOutput(true);
    c.setRequestProperty("Content-Type","application/json");c.setRequestProperty("Authorization","Bearer "+secret);
    try(OutputStream out=c.getOutputStream()){out.write(body.getBytes("UTF-8"));}
    int code=c.getResponseCode();
    BufferedReader br=new BufferedReader(new InputStreamReader(code==200?c.getInputStream():c.getErrorStream(),"UTF-8"));
    String raw=br.readLine();br.close();JSONObject a=new JSONObject(raw);
    main.post(()->{if(id==epoch){if(code==200)decide(a,screen,SystemClock.elapsedRealtime()-sent);else pause(a.optString("error","网关异常"));}});
   }catch(Exception e){main.post(()->{if(id==epoch)pause("连接失败，请检查配对网关和网络");});}
   finally{if(c!=null)c.disconnect();current=null;}
  });
 }
 void metric(String event,long ms,JSONObject usage){
  if(!Home.research(this))return;
  try{Home.trace+=new JSONObject().put("step",steps).put("app",app).put("event",event).put("elapsedMs",SystemClock.elapsedRealtime()-begun).put("requestMs",ms).put("usage",usage).toString()+"\n";}catch(Exception ignored){}
 }
 boolean sameDecisionPage(Frame now,String old,String action,String target){
  if(now==null||now.sensitive)return false;
  if(now.text.toString().equals(old))return true;
  // Only non-mutating navigation in the AOSP clock may outlive a clock tick.
  if(!app.equals("时钟")||!action.equals("tap"))return false;
  String before="",after="";
  for(String line:old.split("\n"))if(line.contains(" • "))before+=line+"\n";
  for(String line:now.text.toString().split("\n"))if(line.contains(" • "))after+=line+"\n";
  String allowed=target+" • (Stopwatch|Clock|Alarm|Timer|秒表|时钟|闹钟|计时器)";
  for(String line:old.split("\n"))if(line.matches(allowed)){
    // Other clickable controls must still agree except the numeric clock readout.
    String time="(?i)\\b[0-9]{1,2}:[0-9]{2}(:[0-9]{2})?\\s*(am|pm)?";
    return before.replaceAll(time,"#").equals(after.replaceAll(time,"#"));
  }
  return false;
 }
 void decide(JSONObject a,String screen,long ms){
  String action=a.optString("action"),target=a.optString("target"),say=a.optString("say");
  metric((a.has("usage")?"proposed_":"local_")+action,ms,a.optJSONObject("usage"));
  if(a.has("review"))metric("review_"+a.optString("review"),0,null);
  history.put(new JSONObject(Collections.singletonMap("assistant",action+" "+target+" "+say+" "+a.optString("note"))));
  String fingerprint=app+screen+action+target;tries=last.equals(fingerprint)?tries+1:0;last=fingerprint;
  if(tries>=1&&!action.equals("ask")){pause("操作没有进展，已暂停");return;}
  if(action.equals("done")||action.equals("handoff")){
   if(!app.equals("首页")){
    Frame now=inspect();
    if(now==null||now.sensitive||!now.text.toString().equals(screen)){pause("反馈期间页面有变化，请核实当前结果");return;}
   }
   stop(say);return;
  }
  if(action.equals("ask")){pause(say);return;}
  if(action.equals("open")){
   if(!app.equals("首页")&&inspect()==null){pause("已切换应用，暂停任务");return;}
   Intent intent=Home.launch(this,target);if(intent==null){pause(target+" 未安装或无法启动");return;}
   try{startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));app=target;metric("launch_requested",0,null);
    if(Home.handoff(app)){stop("已请求打开"+app+"，请本人操作");return;}
    say("正在打开"+target);later();
   }catch(Exception e){pause("启动失败");}return;
  }
  Frame f=inspect();if(!sameDecisionPage(f,screen,action,target)){pause("页面有变化，已暂停");return;}
  if(app.equals("首页")){pause("请明确需要打开的应用");return;}
  if(action.equals("scroll")){
   result(f.scroll!=null&&f.scroll.performAction(AccessibilityNodeInfo.ACTION_SCROLL_FORWARD));return;
  }
  String desc="";
  if(action.equals("tap")){
   if(!f.targets.containsKey(target)){pause("未找到可点击控件");return;}
   for(String line:screen.split("\n"))if(line.startsWith(target+" • "))desc=line;
  }else if(action.equals("search")&&f.field!=null)desc="在搜索框填入 "+target;
  else if(action.equals("back"))desc="返回上一页";
  else{pause("没有对应控件，已暂停");return;}
  final Rect previousBounds=new Rect();
  if(action.equals("tap"))f.targets.get(target).getBoundsInScreen(previousBounds);
  pending=()->{
   Frame now=inspect();
   if(!sameDecisionPage(now,screen,action,target)){pause("页面变化，已取消本次操作");return;}
   boolean ok=false;
   if(action.equals("tap")){
    AccessibilityNodeInfo node=now.targets.get(target);
    Rect rect=new Rect();
    if(node!=null&&node.refresh())node.getBoundsInScreen(rect);
    if(node!=null&&!rect.isEmpty()&&rect.equals(previousBounds)&&node.getWindowId()==f.targets.get(target).getWindowId()&&node.equals(f.targets.get(target))&&node.isVisibleToUser()&&node.isEnabled()&&Home.name(this,String.valueOf(node.getPackageName())).equals(app)&&!restricted(clean(node.getText())+" "+clean(node.getContentDescription())))ok=node.performAction(AccessibilityNodeInfo.ACTION_CLICK);
   }else if(action.equals("search")&&now.field!=null&&now.field.equals(f.field)){
    Bundle b=new Bundle();b.putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE,target);
    ok=now.field.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT,b);
   }else if(action.equals("back"))ok=performGlobalAction(GLOBAL_ACTION_BACK);
   result(ok);
  };
  confirm.setEnabled(true);confirm.setAlpha(1f);say("请核对："+desc+"。点执行或说确认执行。");
 }
 void result(boolean ok){
  metric(ok?"action_requested":"action_rejected",0,null);
  history.put(new JSONObject(Collections.singletonMap("device",ok?"系统已受理，待核实界面":"系统拒绝")));
  if(!ok)pause("系统未接受该操作");else later();
 }
}
