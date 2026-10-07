import React from 'react';
import {createRoot} from 'react-dom/client';
import Shell from '../../../packages/workbench/src/Shell';
import ErrorBoundary from '../../../packages/workbench/src/ErrorBoundary';
import '../../../packages/workbench/src/styles.css';
import '../../../packages/workbench/src/module-navigation.css';

// Some intranet HTTP origins provide getRandomValues but not randomUUID.
// These IDs identify local UI records; they are not authentication credentials.
if (!crypto.randomUUID) {
 Object.defineProperty(crypto,'randomUUID',{value:()=>{
  const bytes=crypto.getRandomValues(new Uint8Array(16));
  bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;
  const h=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
  return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`;
 }});
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><ErrorBoundary><Shell/></ErrorBoundary></React.StrictMode>);
