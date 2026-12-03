import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
// @ts-ignore
import * as bootstrap from 'bootstrap/dist/js/bootstrap.bundle.min.js';

(window as any).bootstrap = bootstrap;

bootstrapApplication(App, appConfig)
  .catch((err) => console.error(err));
