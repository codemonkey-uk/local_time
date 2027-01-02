// Chrome MV3 background service worker.
import './browser-polyfill.js';
import { startBackground } from './background-common.js';

startBackground(browser.action);
