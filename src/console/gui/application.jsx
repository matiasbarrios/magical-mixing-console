// Requirements
import './polyfills';
import { createRoot } from 'react-dom/client';
import { devConsoleForward } from './helpers/devConsole';
import Global from './components/global';


devConsoleForward();
const container = document.getElementById('root');
const root = createRoot(container);
root.render(<Global />);
