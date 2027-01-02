import './browser-polyfill.js';
import { startBackground } from './background-common.js';

startBackground(browser.browserAction);
