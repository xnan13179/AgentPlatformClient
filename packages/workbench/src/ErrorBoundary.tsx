import {Component} from 'react';
import type {ReactNode,ErrorInfo} from 'react';

export default class ErrorBoundary extends Component<{children:ReactNode},{failed:boolean;details:string}> {
 state={failed:false,details:''};
 static getDerivedStateFromError(){return {failed:true};}
 componentDidCatch(error:Error,info:ErrorInfo){
  this.setState({details:[new Date().toISOString(),error.name,error.message,info.componentStack].join('\n')});
 }
 recover=()=>{
  // Change only the view preference; preserve all task and evidence records.
  try{for(const key of Object.keys(localStorage)){if(key.startsWith('honeyagent.v3.')&&key.endsWith('.graphView'))localStorage.setItem(key,JSON.stringify('2d'));}}catch{}
  location.reload();
 };
 render(){
  if(!this.state.failed)return this.props.children;
  return <main className="recovery-screen" role="alert"><section><span>HONEYAGENT · 界面恢复</span><h1>当前界面遇到了异常</h1><p>已保存的任务记录仍保留。可以重新加载界面，或切换到 2D 视图后重新打开。</p><div><button className="primary" onClick={()=>location.reload()}>重新加载界面</button><button onClick={this.recover}>使用 2D 重新打开</button></div><details><summary>查看错误详情</summary><pre>{this.state.details}</pre></details></section></main>;
 }
}
