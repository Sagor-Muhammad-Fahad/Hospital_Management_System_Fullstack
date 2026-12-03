import { AfterViewInit, Component, ElementRef, NgZone, OnDestroy, effect, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { I18nService } from '../../core/services/i18n.service';
import { translatePhraseToBangla } from '../../i18n/phrase-map';
import { Sidebar } from '../sidebar/sidebar';
import { Topbar } from '../topbar/topbar';

const KEY = 'hms_sidebar_collapsed';

/** Authenticated app layout: sidebar + topbar + routed content. */
@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, Sidebar, Topbar],
  template: `
    <app-sidebar [collapsed]="collapsed()" [mobileOpen]="mobileOpen()" (navigate)="mobileOpen.set(false)" />
    @if (mobileOpen()) {
      <div class="mobile-backdrop" (click)="mobileOpen.set(false)"></div>
    }
    <div class="app-main" [class.collapsed]="collapsed()">
      <app-topbar (toggleSidebar)="toggle()" />
      <main class="app-content" id="main-content">
        <router-outlet />
      </main>
    </div>
  `,
  styles: `
    .app-main { margin-left: 272px; min-height: 100vh; min-width: 0; transition: margin-left .3s cubic-bezier(.2,.8,.2,1); display: flex; flex-direction: column; }
    .app-main.collapsed { margin-left: 80px; }
    .app-content { padding: clamp(0.75rem, 2.5vw, 1.75rem); flex: 1; max-width: 1680px; width: 100%; min-width: 0; margin: 0 auto; }
    .mobile-backdrop { position: fixed; inset: 0; background: rgba(2,6,23,.5); backdrop-filter: blur(2px); z-index: 1025; }
    @media (max-width: 991.98px) {
      .app-main, .app-main.collapsed { margin-left: 0; }
    }
    @media (max-width: 575.98px) {
      .app-content { padding: 0.85rem 0.85rem 1.25rem; }
    }
  `,
})
export class Shell implements AfterViewInit, OnDestroy {
  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly i18n = inject(I18nService);
  private readonly zone = inject(NgZone);

  readonly collapsed = signal(localStorage.getItem(KEY) === '1');
  readonly mobileOpen = signal(false);

  private readonly nodeMap = new WeakMap<Text, { en: string; bn: string }>();
  private readonly attrMap = new WeakMap<
    Element,
    { placeholder?: { en: string; bn: string }; title?: { en: string; bn: string } }
  >();
  private observer?: MutationObserver;
  private rafId: number | null = null;

  constructor() {
    inject(Router)
      .events.pipe(filter((e) => e instanceof NavigationEnd))
      .subscribe(() => {
        this.mobileOpen.set(false);
        window.scrollTo({ top: 0 });
        this.scheduleTranslate();
      });

    effect(() => {
      this.i18n.lang();
      this.scheduleTranslate();
    });
  }

  ngAfterViewInit(): void {
    this.zone.runOutsideAngular(() => {
      this.observer = new MutationObserver(() => this.scheduleTranslate());
      this.translateDom();
    });
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
  }

  toggle(): void {
    if (window.innerWidth < 992) {
      this.mobileOpen.update((v) => !v);
    } else {
      this.collapsed.update((v) => !v);
      localStorage.setItem(KEY, this.collapsed() ? '1' : '0');
    }
  }

  private observeMain(): void {
    const main = this.el.nativeElement.querySelector('#main-content') ?? this.el.nativeElement;
    this.observer?.observe(main, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  }

  private scheduleTranslate(): void {
    if (this.rafId !== null) return;
    this.zone.runOutsideAngular(() => {
      this.rafId = requestAnimationFrame(() => {
        this.rafId = null;
        this.translateDom();
      });
    });
  }

  private translateDom(): void {
    const main = this.el.nativeElement.querySelector('#main-content');
    if (!main) return;

    // Disconnect observer while mutating DOM to prevent self-triggering loops
    this.observer?.disconnect();
    try {
      const isBn = this.i18n.isBangla();

      // 1. Walk all text nodes inside #main-content
      const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
      let current = walker.nextNode() as Text | null;
      while (current) {
        this.processTextNode(current, isBn);
        current = walker.nextNode() as Text | null;
      }

      // 2. Translate placeholder and title attributes inside #main-content
      const elements = main.querySelectorAll('[placeholder], [title]');
      elements.forEach((elem: Element) => this.processElementAttrs(elem, isBn));
    } finally {
      this.observeMain();
    }
  }

  private processTextNode(node: Text, isBn: boolean): void {
    const parent = node.parentElement;
    if (!parent) return;
    const tag = parent.tagName;
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'TEXTAREA' || tag === 'CODE') return;
    if (parent.classList.contains('font-monospace') || parent.classList.contains('avatar') || parent.classList.contains('avatar-sm')) {
      return;
    }

    const val = node.nodeValue ?? '';
    if (!val.trim()) return;

    const isEnglishSource = /[A-Za-z0-9]/.test(val) && !/[\u0980-\u09F2\u09F4-\u09FF]/.test(val);
    let entry = this.nodeMap.get(node);

    if (!entry) {
      if (!isEnglishSource) return;
      entry = { en: val, bn: translatePhraseToBangla(val) };
      this.nodeMap.set(node, entry);
    } else if (val !== entry.en && val !== entry.bn && isEnglishSource) {
      entry = { en: val, bn: translatePhraseToBangla(val) };
      this.nodeMap.set(node, entry);
    }

    const target = isBn ? entry.bn : entry.en;
    if (node.nodeValue !== target) {
      node.nodeValue = target;
    }
  }

  private processElementAttrs(elem: Element, isBn: boolean): void {
    let saved = this.attrMap.get(elem);
    if (!saved) {
      saved = {};
      this.attrMap.set(elem, saved);
    }

    const ph = elem.getAttribute('placeholder');
    if (ph && ph.trim()) {
      const isEn = /[A-Za-z0-9]/.test(ph) && !/[\u0980-\u09FF]/.test(ph);
      if (!saved.placeholder && isEn) {
        saved.placeholder = { en: ph, bn: translatePhraseToBangla(ph) };
      } else if (saved.placeholder && ph !== saved.placeholder.en && ph !== saved.placeholder.bn && isEn) {
        saved.placeholder = { en: ph, bn: translatePhraseToBangla(ph) };
      }
      if (saved.placeholder) {
        const target = isBn ? saved.placeholder.bn : saved.placeholder.en;
        if (ph !== target) elem.setAttribute('placeholder', target);
      }
    }

    const title = elem.getAttribute('title');
    if (title && title.trim()) {
      const isEn = /[A-Za-z0-9]/.test(title) && !/[\u0980-\u09FF]/.test(title);
      if (!saved.title && isEn) {
        saved.title = { en: title, bn: translatePhraseToBangla(title) };
      } else if (saved.title && title !== saved.title.en && title !== saved.title.bn && isEn) {
        saved.title = { en: title, bn: translatePhraseToBangla(title) };
      }
      if (saved.title) {
        const target = isBn ? saved.title.bn : saved.title.en;
        if (title !== target) elem.setAttribute('title', target);
      }
    }
  }
}
