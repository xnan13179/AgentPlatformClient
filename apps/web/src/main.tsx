import React from 'react';
import {createRoot} from 'react-dom/client';
import Shell from '../../../packages/workbench/src/Shell';
import ErrorBoundary from '../../../packages/workbench/src/ErrorBoundary';
import '../../../packages/workbench/src/styles.css';
import '../../../packages/workbench/src/module-navigation.css';
createRoot(document.getElementById('root')!).render(<React.StrictMode><ErrorBoundary><Shell/></ErrorBoundary></React.StrictMode>);
