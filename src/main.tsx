import { createRoot } from 'react-dom/client';
import '@fontsource-variable/quicksand';
import '@fontsource/milonga/400.css';
import '@fontsource/oleo-script/700.css';
import '@fontsource/cormorant-upright/700.css';
import '@fontsource/cormorant-garamond/600.css';
import '@fontsource/cormorant-garamond/600-italic.css';
import '@fontsource/cormorant-garamond/700-italic.css';
import '@fontsource/cinzel/600.css';
import './index.css';
import App from './App';
import { loadConfig } from './config';

const root = createRoot(document.getElementById('root')!);
loadConfig()
  .then((c) => root.render(<App c={c} />))
  .catch((e) => { console.error(e); root.render(<p className="oops">The invitation could not load. Please refresh the page.</p>); });
