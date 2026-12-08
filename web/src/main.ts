import '@t11z/deepfield/tokens.css';
import '@t11z/deepfield/bundle.css';
import './styles.css';
import { lang } from './i18n';
import { App } from './ui/app';

const html = document.documentElement;
html.lang = lang;

// Theme follows the OS preference; tint and register are fixed in index.html.
const dark = matchMedia('(prefers-color-scheme: dark)');
const applyTheme = () => html.setAttribute('data-theme', dark.matches ? 'dark' : 'light');
applyTheme();
dark.addEventListener('change', applyTheme);

const root = document.getElementById('app')!;
void new App(root).start();
