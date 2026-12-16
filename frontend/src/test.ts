// Explicit test entry point for Karma.

import 'zone.js/testing';
import './app/app.component.spec';
import './app/pages/try-on/try-on.component.spec';
import './app/pages/item-shop/item-preview/item-preview.component.spec';
import './app/pages/item-shop/item-shop.component.spec';
import { getTestBed } from '@angular/core/testing';
import {
  BrowserDynamicTestingModule,
  platformBrowserDynamicTesting
} from '@angular/platform-browser-dynamic/testing';

// First, initialize the Angular testing environment.
getTestBed().initTestEnvironment(
  BrowserDynamicTestingModule,
  platformBrowserDynamicTesting(),
);
