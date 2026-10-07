import {Component} from 'react';
import type {ReactNode,ErrorInfo} from 'react';

export default class ErrorBoundary extends Component<{children:ReactNode},{failed:boolean;details:string}> {
 state={failed:false,details:''};
 static getDerivedStateFromError(){return {failed:true};}
 componentDidCatch(error:Error,info:ErrorInfo){
  this.setState({details:[new Date().toISOString(),error.name,error.message,info.componentStack].join('\n')});
 }
 render(){
  if(!this.state.failed)return this.props.children;
  return <main className="recovery-screen" role="alert"><section><span>HONEYAGENT · 界面恢复</span><h1>当前界面遇到了异常</h1><p>已保存的任务记录仍保留，可以重新加载界面。</p><div><button className="primary" onClick={()=>location.reload()}>重新加载界面</button></div><details><summary>查看错误详情</summary><pre>{this.state.details}</pre></details></section></main>;
 }
}
