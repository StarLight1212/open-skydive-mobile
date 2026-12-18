package org.opensky;

import android.app.Activity;
import android.content.*;
import android.graphics.Insets;
import android.os.Bundle;
import android.speech.tts.*;
import android.text.*;
import android.view.*;
import android.widget.*;
import java.util.*;

public final class TextReader extends Activity {
 private static final int LIMIT=20000;
 private final float[] rates={1f,1.25f,1.5f,0.75f};
 private LinearLayout panel;
 private EditText input;
 private TextView status,preview;
 private Button play,previous,next,settings;
 private TextToSpeech engine;
 private List<String> parts=Collections.emptyList();
 private int position,rate,ticket;
 private boolean playing,ready;

 private Button button(String label,View.OnClickListener action){
  Button button=new Button(this);button.setText(label);button.setTextSize(19);
  button.setMinHeight(Math.round(56*getResources().getDisplayMetrics().density));
  button.setOnClickListener(action);panel.addView(button,-1,-2);return button;
 }
 private TextView label(String value){
  TextView view=new TextView(this);view.setTextSize(19);view.setTextColor(0xff181818);
  view.setText(value);panel.addView(view,-1,-2);return view;
 }
 protected void onCreate(Bundle state){
  super.onCreate(state);
  getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
  ScrollView scroll=new ScrollView(this);panel=new LinearLayout(this);panel.setOrientation(LinearLayout.VERTICAL);
  scroll.addView(panel);setContentView(scroll);
  int gap=Math.round(16*getResources().getDisplayMetrics().density);
  scroll.setOnApplyWindowInsetsListener((view,window)->{
   Insets bars=window.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
   view.setPadding(gap+bars.left,gap+bars.top,gap+bars.right,gap+bars.bottom);return window;
  });
  label("文字朗读").setAccessibilityHeading(true);
  status=label("正在准备中文语音…");status.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
  play=button("开始朗读",view->{if(playing)stop();else speak();});
  previous=button("上一段",view->move(-1));next=button("下一段",view->move(1));
  button("语速 1.0 倍",view->{rate=(rate+1)%rates.length;((Button)view).setText("语速 "+rates[rate]+" 倍");if(playing)speak();});
  settings=button("检查系统语音设置",view->{
   try{startActivity(new Intent("com.android.settings.TTS_SETTINGS"));}
   catch(ActivityNotFoundException unavailable){startActivity(new Intent(android.provider.Settings.ACTION_SETTINGS));}
  });settings.setVisibility(View.GONE);
  preview=label("");
  TextView caption=label("粘贴文字，或从其他应用分享纯文本。仅分享网址不会读取网页正文。");
  input=new EditText(this);input.setId(View.generateViewId());caption.setLabelFor(input.getId());
  input.setSaveEnabled(false);input.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO);
  input.setHint("在这里输入或粘贴文字");input.setTextSize(19);input.setMinLines(2);input.setMaxLines(5);
  input.setFilters(new InputFilter[]{new InputFilter.LengthFilter(LIMIT)});panel.addView(input,-1,-2);
  input.addTextChangedListener(new TextWatcher(){
   public void beforeTextChanged(CharSequence text,int start,int count,int after){}
   public void onTextChanged(CharSequence text,int start,int before,int count){}
   public void afterTextChanged(Editable text){position=0;parts=ReaderSegments.split(text.toString());stop();}
  });
  button("清空文字",view->input.setText(""));button("退出朗读",view->finish());
  Intent source=getIntent();
  CharSequence shared=source.getCharSequenceExtra(Intent.ACTION_PROCESS_TEXT.equals(source.getAction())?Intent.EXTRA_PROCESS_TEXT:Intent.EXTRA_TEXT);
  input.setText(shared==null?"":shared.toString());
  if(shared!=null&&shared.length()>LIMIT)label("内容过长，仅保留前 20000 个字符。");
  if(parts.isEmpty()){
   panel.removeView(caption);panel.removeView(input);
   panel.addView(caption,2);panel.addView(input,3);
  }
  render();
 }
 protected void onResume(){
  super.onResume();render();status.setText("正在准备中文语音…");
  int init=++ticket;
  engine=new TextToSpeech(this,result->runOnUiThread(()->{
   if(engine==null||init!=ticket)return;
   ready=result==TextToSpeech.SUCCESS&&engine.setLanguage(Locale.SIMPLIFIED_CHINESE)>=0;
   settings.setVisibility(ready?View.GONE:View.VISIBLE);
   status.setText(ready?"点击开始朗读，暂停后从本段重读。":"请安装或启用中文语音包，也可使用系统读屏。");
   engine.setOnUtteranceProgressListener(new UtteranceProgressListener(){
    public void onStart(String id){}
    public void onDone(String id){runOnUiThread(()->complete(id,false));}
    public void onError(String id){runOnUiThread(()->complete(id,true));}
   });render();
  }));
 }
 private void render(){
  play.setEnabled(ready&&!parts.isEmpty());play.setText(playing?"暂停朗读":"开始朗读");
  previous.setEnabled(position>0);next.setEnabled(position+1<parts.size());
  preview.setText(parts.isEmpty()?"等待文字":"第 "+(position+1)+" 段，共 "+parts.size()+" 段。\n"+parts.get(position));
 }
 private void move(int delta){position+=delta;if(playing)speak();else render();}
 private void speak(){
  if(!playing)status.setText("正在朗读");
  playing=true;render();engine.setSpeechRate(rates[rate]);
  String id=String.valueOf(++ticket);
  if(engine.speak(parts.get(position),TextToSpeech.QUEUE_FLUSH,null,id)==TextToSpeech.ERROR)complete(id,true);
 }
 private void complete(String id,boolean failed){
  if(!playing||!String.valueOf(ticket).equals(id))return;
  if(!failed&&position+1<parts.size()){move(1);return;}
  if(!failed)position=0;
  stop();status.setText(failed?"播放失败，请检查媒体音量和中文语音包。":"已读完，可从头重听。");
  if(failed)settings.setVisibility(View.VISIBLE);
 }
 private void stop(){
  if(playing){playing=false;ticket++;engine.stop();}
  if(ready)status.setText("点击开始朗读，暂停后从本段重读。");render();
 }
 protected void onPause(){stop();ticket++;if(engine!=null)engine.shutdown();engine=null;ready=false;super.onPause();}
}
