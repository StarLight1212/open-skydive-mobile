<template>
 <view class="wrap">
  <view class="panel">
   <text>随身问答 · {{platform}}</text><view class="big">想做什么？</view>
   <textarea v-model="goal" maxlength="1400" placeholder="使用键盘语音听写，或选择场景" />
   <button @click="pick">{{image?'更换图片':'附加图片'}}</button>
   <button v-if="image" @click="image=''">移除图片</button>
   <button class="go" :disabled="busy" @click="run">提问</button>
   <button v-if="busy" @click="cancel">停止等待</button>
  </view>
  <view class="status" aria-live="polite">{{status}}</view>
  <input placeholder="HTTPS 网关地址" v-model="url" />
  <input placeholder="配对码，请勿填写 API Key" password v-model="keycode" />
  <checkbox-group @change="consent=$event.detail.value.length>0"><label><checkbox value="yes"/>同意把本次问题、附图发送给网关和 OpenAI</label></checkbox-group>
  <view class="section">选择场景</view>
  <view>此端仅提供问答与图片讲解，不自动执行跨应用操作。每次问答独立。</view>
  <view class="grid"><button v-for="item in cases" :key="item[0]" @click="goal=item[1];top()">{{item[0]}}</button></view>
  <view v-if="platform==='android'"><view class="section">直接打开本机应用</view>
   <view class="grid"><button v-for="(pkg,name) in apps" :key="pkg" @click="openApp(pkg)">{{name}}</button></view>
  </view>
 </view>
</template>
<script>
import catalog from '../../hybrid/html/catalog.json'
export default {
 data(){return {goal:'',cases:catalog.cases,apps:catalog.apps,url:'',keycode:'',platform:uni.getSystemInfoSync().platform,status:'请先配对网关。',image:'',busy:false,consent:false}},
 methods:{
 top(){uni.pageScrollTo({scrollTop:0,duration:120})},
 openApp(pkg){
 // #ifdef APP-PLUS
 plus.runtime.launchApplication({pname:pkg},()=>uni.showToast({title:'应用不可用',icon:'none'}))
 // #endif
 },
 pick(){uni.chooseImage({count:1,sizeType:['compressed'],success:r=>{
 // #ifdef APP-PLUS
 plus.io.resolveLocalFileSystemURL(r.tempFilePaths[0],entry=>entry.file(file=>{
 if(file.size>1000000){this.status='请选择小于 1 MB 的 PNG 或 JPEG';return}
 const reader=new plus.io.FileReader()
 reader.onloadend=e=>{this.image=e.target.result;this.status='图片已选择，提问时上传'}
 reader.readAsDataURL(file)
 }),()=>{this.status='读取失败'})
 // #endif
 }})},
 cancel(){this._request?.abort();this.status='已停止等待';this.busy=false},
 run(){
 if(!this.goal.trim()||!this.consent||!/^https:\/\/[a-zA-Z0-9.-]+(:[0-9]+)?$/.test(this.url)||this.keycode.length<12){this.status='请检查问题、HTTPS 地址、配对码及授权';return}
 this.busy=true;this.status='正在请求模型…'
 this._request=uni.request({url:this.url+'/step',method:'POST',timeout:46000,header:{Authorization:'Bearer '+this.keycode,'Content-Type':'application/json'},data:{goal:this.goal,image:this.image,mode:'companion'},success:r=>{this.status=r.data.say||r.data.error||'未收到有效回答'},fail:()=>{this.status='请求未完成'},complete:()=>{this.busy=false}})
 }
 }
}
</script>
<style scoped>
.wrap{padding:32rpx}.panel{background:#123d36;border-radius:42rpx;padding:36rpx;color:white}
textarea,input{background:white;box-sizing:border-box;width:100%;border-radius:18rpx;padding:20rpx;margin:20rpx 0;color:#173a33}
input{height:102rpx}.big{font-size:62rpx;font-weight:700;margin-top:24rpx}.go{background:#c6f88b}.grid{display:flex;flex-wrap:wrap;justify-content:space-between}.grid button{width:48%}.status,.section{margin:30rpx 0;white-space:pre-wrap}.section{font-weight:bold}
</style>
