import React, { useEffect, useState } from 'react';
import { HOSPITAL_BRAND } from '../../../core/config/branding.config';
import { HOME_NAV_ITEMS, MORE_NAV_IDS } from './types';

export interface NavbarProps {
  isBn: boolean;
  theme: 'light' | 'dark';
  activeSection: string;
  scrolled: boolean;
  isLoggedIn: boolean;
  isStaffUser: boolean;
  username: string;
  userInitial: string;
  userRoleLabel: string;
  onSetLang: (lang: 'en' | 'bn') => void;
  onToggleTheme: () => void;
  onScrollTo: (sectionId: string) => void;
  onNavigate: (url: string, queryParams?: Record<string, string | number>) => void;
  onLogout: () => void;
  onBookAppointment: () => void;
}

const DESKTOP_NAV_MIN_WIDTH = 1200;

export const Navbar: React.FC<NavbarProps> = ({
  isBn,
  theme,
  activeSection,
  scrolled,
  isLoggedIn,
  isStaffUser,
  username,
  userInitial,
  userRoleLabel,
  onSetLang,
  onToggleTheme,
  onScrollTo,
  onNavigate,
  onLogout,
  onBookAppointment,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  const moreNavItems = HOME_NAV_ITEMS.filter((i) => MORE_NAV_IDS.includes(i.id));
  const isMoreSectionActive = MORE_NAV_IDS.includes(activeSection);

  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
    document.body.style.overflow = '';
  };

  const toggleMobileMenu = () => {
    if (mobileMenuOpen) {
      closeMobileMenu();
    } else {
      setMobileMenuOpen(true);
      setMoreOpen(false);
      document.body.style.overflow = 'hidden';
    }
  };

  const handleSectionSelect = (sectionId: string) => {
    closeMobileMenu();
    setMoreOpen(false);
    onScrollTo(sectionId);
  };

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    path: string,
    closeDrawer = false,
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    if (closeDrawer) closeMobileMenu();
    setMoreOpen(false);
    onNavigate(path);
  };

  useEffect(() => {
    const onDocClick = () => {
      setMoreOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMoreOpen(false);
        closeMobileMenu();
      }
    };
    const onResize = () => {
      if (window.innerWidth >= DESKTOP_NAV_MIN_WIDTH) {
        closeMobileMenu();
      } else {
        setMoreOpen(false);
      }
    };

    document.addEventListener('click', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);

    return () => {
      document.removeEventListener('click', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
      document.body.style.overflow = '';
    };
  }, []);

  return (
    <>
      {/* Skip link for keyboard users */}
      <a
        className="skip-link"
        href="#hero"
        onClick={(e) => {
          e.preventDefault();
          handleSectionSelect('hero');
        }}
      >
        {isBn ? 'মূল বিষয়বস্তুতে যান' : 'Skip to main content'}
      </a>

      {/* ================= SITE HEADER (Top Utility Bar + Main Navbar) ================= */}
      <header className={`site-header${scrolled ? ' is-scrolled' : ''}`}>
        {/* ---------- Top Emergency & Utility Bar ---------- */}
        <div className="top-utility-bar">
          <div className="container header-container top-bar-inner">
            <div className="top-bar-info">
              <span className="emergency-pill">
                <span className="pulse-dot" aria-hidden="true"></span>
                <span className="d-none d-sm-inline">
                  {isBn ? '২৪/৭ জরুরি ও অ্যাম্বুলেন্স' : '24/7 Emergency & Ambulance'}
                </span>
                <span className="d-sm-none">{isBn ? '২৪/৭ জরুরি' : '24/7'}</span>
              </span>
              <a href="tel:10616" className="top-link">
                <i className="bi bi-telephone-inbound-fill text-warning" aria-hidden="true"></i>
                <strong>10616</strong>
                <span className="d-none d-md-inline">/ +880 1701-740998</span>
              </a>
              <a href="mailto:info@fardincare.com" className="top-link d-none d-lg-inline-flex">
                <i className="bi bi-envelope-fill" aria-hidden="true"></i>
                <span>info@isdbcare.com</span>
              </a>
              <span className="top-link top-address d-none d-xl-inline-flex">
                <i className="bi bi-geo-alt-fill text-info" aria-hidden="true"></i>
                <span className="text-truncate">
                  {isBn
                    ? 'পান্থপথ মেডিকেল হাব, ঢাকা ও পশ্চিম পাইকপাড়া'
                    : 'Panthapath Medical Hub, Dhaka & West Paikpara'}
                </span>
              </span>
            </div>

            <div className="top-bar-controls">
              <div
                className="lang-pill-group"
                role="group"
                aria-label={isBn ? 'ভাষা নির্বাচন' : 'Language switcher'}
              >
                <button
                  type="button"
                  className={!isBn ? 'active' : ''}
                  aria-pressed={!isBn}
                  onClick={() => onSetLang('en')}
                >
                  EN
                </button>
                <button
                  type="button"
                  className={isBn ? 'active' : ''}
                  aria-pressed={isBn}
                  onClick={() => onSetLang('bn')}
                >
                  বাংলা
                </button>
              </div>
              <button
                type="button"
                className="theme-btn"
                onClick={onToggleTheme}
                title={isBn ? 'থিম পরিবর্তন করুন' : 'Toggle light / dark theme'}
                aria-label={isBn ? 'থিম পরিবর্তন করুন' : 'Toggle light / dark theme'}
              >
                <i className={`bi ${theme === 'light' ? 'bi-moon-stars-fill' : 'bi-sun-fill'}`}></i>
              </button>
            </div>
          </div>
        </div>

        {/* ---------- Main Navigation Bar ---------- */}
        <nav className="home-navbar" aria-label={isBn ? 'প্রধান নেভিগেশন' : 'Primary navigation'}>
          <div className="container header-container navbar-inner">
            {/* Brand Logo + Hospital Name */}
            <a
              className="brand-logo"
              href="#hero"
              onClick={(e) => {
                e.preventDefault();
                handleSectionSelect('hero');
              }}
            >
              <span className="brand-logo-img-wrap" aria-hidden="true">
                <img
                  src={HOSPITAL_BRAND.logoUrl}
                  alt={HOSPITAL_BRAND.logoAlt}
                  className="brand-logo-img"
                />
              </span>
              <span className="brand-text">
                <span className="brand-title">
                  {isBn ? HOSPITAL_BRAND.nameBn : HOSPITAL_BRAND.name}
                </span>
                <span className="brand-sub">
                  {isBn ? HOSPITAL_BRAND.subtitleBn : HOSPITAL_BRAND.subtitle}
                </span>
              </span>
            </a>

            {/* Desktop Nav Links (>=1200px) */}
            <ul className="nav-links" role="list">
              {HOME_NAV_ITEMS.map((item) => {
                const isWideOnly =
                  item.id === 'gallery' || item.id === 'health-tips' || item.id === 'contact';
                const isActive = activeSection === item.id;
                return (
                  <li key={item.id} className={isWideOnly ? 'only-wide' : undefined}>
                    <button
                      type="button"
                      className={`nav-link-btn${isActive ? ' active' : ''}`}
                      aria-current={isActive ? 'true' : undefined}
                      onClick={() => handleSectionSelect(item.id)}
                    >
                      {isBn ? item.bn : item.en}
                    </button>
                  </li>
                );
              })}

              {/* "More" dropdown for 1200px-1479px */}
              <li className="nav-more">
                <button
                  type="button"
                  className={`nav-link-btn more-toggle${isMoreSectionActive ? ' active' : ''}`}
                  aria-expanded={moreOpen}
                  aria-haspopup="true"
                  aria-controls="nav-more-menu"
                  onClick={(e) => {
                    e.stopPropagation();
                    setMoreOpen((v) => !v);
                  }}
                >
                  {isBn ? 'আরও' : 'More'}
                  <i
                    className={`bi bi-chevron-down more-caret${moreOpen ? ' rotated' : ''}`}
                    aria-hidden="true"
                  ></i>
                </button>
                {moreOpen && (
                  <ul
                    id="nav-more-menu"
                    className="more-menu"
                    role="list"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {moreNavItems.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          className={`more-item${activeSection === item.id ? ' active' : ''}`}
                          onClick={() => handleSectionSelect(item.id)}
                        >
                          <i className={`bi ${item.icon}`} aria-hidden="true"></i>
                          <span>{isBn ? item.bn : item.en}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            </ul>

            {/* Desktop Actions */}
            <div className="nav-actions">
              {!isLoggedIn ? (
                <>
                  <a
                    href="/login"
                    className="btn btn-nav btn-outline-primary"
                    onClick={(e) => handleLinkClick(e, '/login')}
                  >
                    <i className="bi bi-box-arrow-in-right" aria-hidden="true"></i>
                    <span>{isBn ? 'লগইন' : 'Login'}</span>
                  </a>
                  <a
                    href="/register"
                    className="btn btn-nav btn-soft-primary"
                    onClick={(e) => handleLinkClick(e, '/register')}
                  >
                    <i className="bi bi-person-plus-fill" aria-hidden="true"></i>
                    <span>{isBn ? 'রেজিস্টার' : 'Register'}</span>
                  </a>
                </>
              ) : (
                <>
                  <a
                    href="/profile"
                    className="logged-user-chip text-decoration-none"
                    title={`${username} · ${userRoleLabel}`}
                    onClick={(e) => handleLinkClick(e, '/profile')}
                  >
                    <span className="user-avatar" aria-hidden="true">
                      {userInitial}
                    </span>
                    <span className="user-meta">
                      <span className="user-name">{username}</span>
                      <span className="user-role">{userRoleLabel}</span>
                    </span>
                  </a>
                  <a
                    href={isStaffUser ? '/dashboard' : '/appointments'}
                    className="btn btn-nav btn-outline-primary"
                    onClick={(e) => handleLinkClick(e, isStaffUser ? '/dashboard' : '/appointments')}
                  >
                    <i className="bi bi-grid-1x2-fill" aria-hidden="true"></i>
                    <span>{isStaffUser ? (isBn ? 'ড্যাশবোর্ড' : 'Dashboard') : (isBn ? 'অ্যাপয়েন্টমেন্ট' : 'My Portal')}</span>
                  </a>
                  <button
                    type="button"
                    className="btn btn-nav-icon btn-soft-danger"
                    onClick={onLogout}
                    title={isBn ? 'লগআউট' : 'Logout'}
                    aria-label={isBn ? 'লগআউট' : 'Logout'}
                  >
                    <i className="bi bi-power"></i>
                  </button>
                </>
              )}
              <button
                type="button"
                className="btn btn-nav btn-gradient btn-book"
                onClick={onBookAppointment}
              >
                <i className="bi bi-calendar2-check-fill" aria-hidden="true"></i>
                <span>{isBn ? 'অ্যাপয়েন্টমেন্ট নিন' : 'Book Appointment'}</span>
              </button>
            </div>

            {/* Compact Actions (<1200px) */}
            <div className="nav-compact-actions">
              <button
                type="button"
                className="btn btn-gradient btn-book-compact"
                onClick={onBookAppointment}
                aria-label={isBn ? 'অ্যাপয়েন্টমেন্ট নিন' : 'Book Appointment'}
              >
                <i className="bi bi-calendar2-check-fill" aria-hidden="true"></i>
                <span className="d-none d-sm-inline">
                  {isBn ? 'অ্যাপয়েন্টমেন্ট' : 'Book Appointment'}
                </span>
              </button>
              <button
                type="button"
                className={`hamburger-btn${mobileMenuOpen ? ' open' : ''}`}
                onClick={toggleMobileMenu}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-nav-drawer"
                aria-label={
                  mobileMenuOpen
                    ? isBn
                      ? 'মেনু বন্ধ করুন'
                      : 'Close menu'
                    : isBn
                      ? 'মেনু খুলুন'
                      : 'Open menu'
                }
              >
                <span className="hamburger-line"></span>
                <span className="hamburger-line"></span>
                <span className="hamburger-line"></span>
              </button>
            </div>
          </div>
        </nav>
      </header>

      {/* ================= MOBILE / TABLET NAVIGATION DRAWER ================= */}
      <div
        className={`mobile-nav-backdrop${mobileMenuOpen ? ' show' : ''}`}
        onClick={closeMobileMenu}
        aria-hidden="true"
      ></div>
      <aside
        id="mobile-nav-drawer"
        className={`mobile-nav-drawer${mobileMenuOpen ? ' open' : ''}`}
        aria-hidden={!mobileMenuOpen}
        role="dialog"
        aria-modal="true"
        aria-label={isBn ? 'মোবাইল নেভিগেশন' : 'Mobile navigation'}
      >
        <div className="drawer-header">
          <span className="brand-logo">
            <span className="brand-logo-img-wrap sm" aria-hidden="true">
              <img
                src={HOSPITAL_BRAND.logoUrl}
                alt={HOSPITAL_BRAND.logoAlt}
                className="brand-logo-img"
              />
            </span>
            <span className="brand-text">
              <span className="brand-title">
                {isBn ? HOSPITAL_BRAND.nameBn : HOSPITAL_BRAND.name}
              </span>
              <span className="brand-sub">
                {isBn ? HOSPITAL_BRAND.shortSubtitleBn : HOSPITAL_BRAND.shortSubtitle}
              </span>
            </span>
          </span>
          <button
            type="button"
            className="drawer-close"
            onClick={closeMobileMenu}
            aria-label={isBn ? 'মেনু বন্ধ করুন' : 'Close menu'}
          >
            <i className="bi bi-x-lg"></i>
          </button>
        </div>

        <div className="drawer-body">
          {isLoggedIn && (
            <a
              href="/profile"
              className="drawer-user-card text-decoration-none text-reset"
              onClick={(e) => handleLinkClick(e, '/profile', true)}
            >
              <span className="user-avatar lg" aria-hidden="true">
                {userInitial}
              </span>
              <div className="min-w-0">
                <div className="fw-semibold text-truncate">{username}</div>
                <div className="small text-muted-2 text-truncate">{userRoleLabel}</div>
              </div>
            </a>
          )}

          <ul className="drawer-links" role="list">
            {HOME_NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`drawer-link${isActive ? ' active' : ''}`}
                    aria-current={isActive ? 'true' : undefined}
                    onClick={() => handleSectionSelect(item.id)}
                  >
                    <i className={`bi ${item.icon}`} aria-hidden="true"></i>
                    <span>{isBn ? item.bn : item.en}</span>
                    <i className="bi bi-chevron-right drawer-chevron" aria-hidden="true"></i>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="drawer-footer">
          <button
            type="button"
            className="btn btn-gradient w-100 drawer-btn"
            onClick={() => {
              closeMobileMenu();
              onBookAppointment();
            }}
          >
            <i className="bi bi-calendar2-check-fill me-2" aria-hidden="true"></i>
            {isBn ? 'অ্যাপয়েন্টমেন্ট নিন' : 'Book Appointment'}
          </button>

          {!isLoggedIn ? (
            <div className="drawer-btn-row">
              <a
                href="/login"
                className="btn btn-outline-primary drawer-btn"
                onClick={(e) => handleLinkClick(e, '/login', true)}
              >
                <i className="bi bi-box-arrow-in-right me-1" aria-hidden="true"></i>
                {isBn ? 'লগইন' : 'Login'}
              </a>
              <a
                href="/register"
                className="btn btn-soft-primary drawer-btn"
                onClick={(e) => handleLinkClick(e, '/register', true)}
              >
                <i className="bi bi-person-plus me-1" aria-hidden="true"></i>
                {isBn ? 'রেজিস্টার' : 'Register'}
              </a>
            </div>
          ) : (
            <div className="drawer-btn-row">
              <a
                href={isStaffUser ? '/dashboard' : '/appointments'}
                className="btn btn-outline-primary drawer-btn"
                onClick={(e) => handleLinkClick(e, isStaffUser ? '/dashboard' : '/appointments', true)}
              >
                <i className="bi bi-grid-1x2 me-1" aria-hidden="true"></i>
                {isStaffUser ? (isBn ? 'ড্যাশবোর্ড' : 'Dashboard') : (isBn ? 'অ্যাপয়েন্টমেন্ট' : 'My Portal')}
              </a>
              <button
                type="button"
                className="btn btn-soft-danger drawer-btn"
                onClick={() => {
                  closeMobileMenu();
                  onLogout();
                }}
              >
                <i className="bi bi-power me-1" aria-hidden="true"></i>
                {isBn ? 'লগআউট' : 'Logout'}
              </button>
            </div>
          )}

          <a href="tel:10616" className="drawer-hotline">
            <i className="bi bi-telephone-inbound-fill" aria-hidden="true"></i>
            <span>
              {isBn ? 'জরুরি হটলাইন' : 'Emergency Hotline'}: <strong>10616</strong>
            </span>
          </a>
        </div>
      </aside>
    </>
  );
};
