import React from 'react';
import { PublicDepartment } from './types';

export interface QuickActionsAndSearchProps {
  isBn: boolean;
  isLoggedIn: boolean;
  departments: PublicDepartment[];
  doctorsCount: number;
  labTestsCount: number;
  selectedDeptId: number;
  doctorSearch: string;
  onSelectDept: (deptId: number) => void;
  onSearchChange: (q: string) => void;
  onBookAppointment: () => void;
  onScrollTo: (sectionId: string) => void;
  onNavigate: (url: string) => void;
}

export const QuickActionsAndSearch: React.FC<QuickActionsAndSearchProps> = ({
  isBn,
  isLoggedIn,
  departments,
  doctorsCount,
  labTestsCount,
  selectedDeptId,
  doctorSearch,
  onSelectDept,
  onSearchChange,
  onBookAppointment,
  onScrollTo,
  onNavigate,
}) => {
  const handleRegisterClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate('/register');
  };

  const handleSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onScrollTo('doctors');
  };

  return (
    <div className="hero-action-dock">
      <style>{`
        .hero-action-dock .hero-dock-card {
          background: var(--hms-surface, #ffffff);
          border: 1px solid rgba(15, 157, 148, 0.16);
          border-radius: 24px;
          padding: clamp(1.35rem, 2.8vw, 2.25rem);
          box-shadow: 0 14px 38px -12px rgba(11, 26, 44, 0.1), 0 2px 8px -2px rgba(15, 157, 148, 0.06);
        }

        [data-bs-theme='dark'] .hero-action-dock .hero-dock-card {
          border-color: rgba(45, 212, 191, 0.18);
          box-shadow: 0 18px 42px -12px rgba(0, 0, 0, 0.55);
        }

        .hero-action-dock .qas-dock-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: clamp(1.35rem, 2.6vw, 2.25rem);
          align-items: center;
        }

        @media (min-width: 992px) {
          .hero-action-dock .qas-dock-grid {
            grid-template-columns: minmax(0, 0.94fr) minmax(0, 1.06fr);
          }
        }

        .hero-action-dock .qas-intro-col {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          min-width: 0;
        }

        .hero-action-dock .hero-badge {
          display: inline-flex;
          align-items: center;
          gap: 0.45rem;
          padding: 0.36rem 0.9rem;
          border-radius: 999px;
          background: rgba(15, 157, 148, 0.1);
          border: 1px solid rgba(15, 157, 148, 0.24);
          color: var(--hms-primary, #0f9d94);
          font-size: clamp(0.75rem, 1.2vw, 0.82rem);
          font-weight: 600;
          line-height: 1.35;
          margin-bottom: 0.85rem;
          max-width: 100%;
        }

        .hero-action-dock .hero-dock-title {
          font-size: clamp(1.55rem, 2.5vw, 2.2rem);
          font-weight: 800;
          line-height: 1.24;
          letter-spacing: -0.02em;
          margin-bottom: 0.75rem;
          color: var(--hms-text, #0f172a);
          text-wrap: balance;
        }

        .hero-action-dock .hero-dock-lead {
          font-size: clamp(0.9rem, 1.15vw, 0.98rem);
          color: var(--hms-text-muted, #64748b);
          line-height: 1.68;
          margin-bottom: 1.35rem;
          max-width: 62ch;
        }

        .hero-action-dock .qas-actions-row {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 0.65rem;
          width: 100%;
        }

        .hero-action-dock .qas-action-btn {
          min-height: 44px;
          padding: 0.55rem 1.2rem;
          border-radius: 999px;
          font-size: 0.9rem;
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.48rem;
          white-space: nowrap;
          transition: transform 0.2s ease, box-shadow 0.2s ease, background-color 0.2s ease, border-color 0.2s ease;
        }

        .hero-action-dock .qas-action-btn i {
          margin: 0 !important;
          font-size: 0.98rem;
          line-height: 1;
        }

        .hero-action-dock .qas-action-btn:hover {
          transform: translateY(-1px);
        }

        .hero-action-dock .qas-action-btn:focus-visible {
          outline: 2px solid var(--hms-primary, #0f9d94);
          outline-offset: 2px;
        }

        /* ---------- Right Column: Quick Doctor & Chamber Finder ---------- */
        .hero-action-dock .quick-finder-card {
          background: linear-gradient(180deg, rgba(243, 246, 251, 0.85) 0%, rgba(248, 250, 252, 0.95) 100%);
          border: 1px solid rgba(15, 23, 42, 0.09);
          border-radius: 20px;
          padding: clamp(1.15rem, 2.2vw, 1.5rem);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.8), 0 6px 20px -8px rgba(15, 23, 42, 0.07);
          min-width: 0;
        }

        [data-bs-theme='dark'] .hero-action-dock .quick-finder-card {
          background: rgba(19, 30, 51, 0.78);
          border-color: rgba(255, 255, 255, 0.09);
          box-shadow: 0 8px 24px -8px rgba(0, 0, 0, 0.45);
        }

        .hero-action-dock .qas-finder-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 0.75rem;
          margin-bottom: 1rem;
          padding-bottom: 0.8rem;
          border-bottom: 1px solid rgba(15, 23, 42, 0.07);
        }

        [data-bs-theme='dark'] .hero-action-dock .qas-finder-header {
          border-bottom-color: rgba(255, 255, 255, 0.08);
        }

        .hero-action-dock .qas-finder-heading-wrap {
          display: flex;
          align-items: center;
          gap: 0.65rem;
          min-width: 0;
          flex: 1 1 auto;
        }

        .hero-action-dock .finder-icon-badge {
          width: 38px;
          height: 38px;
          border-radius: 11px;
          background: var(--hms-gradient, linear-gradient(135deg, #14b8a6 0%, #0ea5e9 55%, #6366f1 100%));
          color: #ffffff;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 1.05rem;
          flex-shrink: 0;
          box-shadow: 0 6px 14px -4px rgba(14, 165, 233, 0.45);
        }

        .hero-action-dock .qas-finder-title {
          margin: 0;
          font-size: clamp(0.98rem, 1.3vw, 1.1rem);
          font-weight: 700;
          color: var(--hms-primary, #0f9d94);
          line-height: 1.3;
        }

        .hero-action-dock .finder-hotline-pill {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          font-size: 0.78rem;
          font-weight: 600;
          padding: 0.32rem 0.78rem;
          border-radius: 999px;
          background: rgba(239, 68, 68, 0.11);
          border: 1px solid rgba(239, 68, 68, 0.22);
          color: #dc2626;
          text-decoration: none;
          white-space: nowrap;
          flex-shrink: 0;
          transition: background-color 0.2s ease, color 0.2s ease, border-color 0.2s ease;
        }

        [data-bs-theme='dark'] .hero-action-dock .finder-hotline-pill {
          background: rgba(239, 68, 68, 0.16);
          color: #f87171;
        }

        .hero-action-dock .finder-hotline-pill:hover,
        .hero-action-dock .finder-hotline-pill:focus-visible {
          background: #ef4444;
          border-color: #ef4444;
          color: #ffffff;
        }

        /* ---------- Search Form Grid ---------- */
        .hero-action-dock .qas-search-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 0.75rem;
          align-items: end;
        }

        @media (min-width: 576px) and (max-width: 1199.98px) {
          .hero-action-dock .qas-search-grid {
            grid-template-columns: minmax(0, 0.86fr) minmax(0, 1.14fr);
          }
          .hero-action-dock .qas-search-btn-col {
            grid-column: 1 / -1;
          }
        }

        @media (min-width: 1200px) {
          .hero-action-dock .qas-search-grid {
            grid-template-columns: minmax(145px, 0.85fr) minmax(195px, 1.35fr) auto;
          }
        }

        .hero-action-dock .qas-field-group {
          display: flex;
          flex-direction: column;
          gap: 0.35rem;
          min-width: 0;
        }

        .hero-action-dock .qas-field-label {
          font-size: 0.76rem;
          font-weight: 600;
          color: var(--hms-text-muted, #64748b);
          margin: 0;
          line-height: 1.25;
          display: flex;
          align-items: center;
          gap: 0.3rem;
        }

        .hero-action-dock .qas-field-label i {
          color: var(--hms-primary, #0f9d94);
          font-size: 0.8rem;
        }

        .hero-action-dock .qas-control {
          height: 46px;
          min-height: 46px;
          border-radius: 12px;
          border: 1px solid var(--hms-border, #e2e8f0);
          background-color: var(--hms-surface, #ffffff);
          color: var(--hms-text, #0f172a);
          font-size: 0.88rem;
          font-weight: 500;
          padding-top: 0.5rem;
          padding-bottom: 0.5rem;
          box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03);
          transition: border-color 0.2s ease, box-shadow 0.2s ease;
          width: 100%;
          min-width: 0;
        }

        .hero-action-dock select.qas-control {
          padding-left: 0.8rem;
          padding-right: 2rem;
          text-overflow: ellipsis;
        }

        .hero-action-dock input.qas-control {
          padding-left: 0.85rem;
          padding-right: 0.85rem;
        }

        .hero-action-dock input.qas-control::placeholder {
          color: var(--hms-text-muted, #64748b);
          opacity: 0.8;
        }

        .hero-action-dock .qas-control:focus {
          border-color: var(--hms-primary, #0f9d94);
          box-shadow: 0 0 0 3px rgba(15, 157, 148, 0.16);
          outline: none;
        }

        .hero-action-dock .qas-search-btn {
          height: 46px;
          min-height: 46px;
          padding: 0 1.25rem;
          border-radius: 12px;
          font-size: 0.9rem;
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.45rem;
          white-space: nowrap;
          flex-wrap: nowrap;
          flex-shrink: 0;
          width: 100%;
          background: linear-gradient(135deg, #0f9d94 0%, #0d9488 55%, #0284c7 100%);
          border: 1px solid rgba(15, 157, 148, 0.3);
          color: #ffffff;
          box-shadow: 0 6px 16px -4px rgba(15, 157, 148, 0.45);
          transition: transform 0.2s ease, box-shadow 0.2s ease, filter 0.2s ease;
        }

        .hero-action-dock .qas-search-btn:hover {
          filter: brightness(1.05);
          transform: translateY(-1px);
          color: #ffffff;
        }

        .hero-action-dock .qas-search-btn:active {
          transform: translateY(0);
        }

        .hero-action-dock .qas-search-btn:focus-visible {
          outline: 2px solid var(--hms-primary, #0f9d94);
          outline-offset: 2px;
        }

        .hero-action-dock .qas-search-btn i {
          margin: 0 !important;
          font-size: 0.92rem;
          line-height: 1;
          flex-shrink: 0;
        }

        /* ---------- Popular Specialty Chips ---------- */
        .hero-action-dock .finder-quick-chips {
          margin-top: 1rem;
          padding-top: 0.85rem;
          border-top: 1px solid rgba(15, 23, 42, 0.07);
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 0.42rem;
        }

        [data-bs-theme='dark'] .hero-action-dock .finder-quick-chips {
          border-top-color: rgba(255, 255, 255, 0.08);
        }

        .hero-action-dock .qas-popular-label {
          font-size: 0.76rem;
          font-weight: 600;
          color: var(--hms-text-muted, #64748b);
          margin-right: 0.2rem;
          white-space: nowrap;
        }

        .hero-action-dock .finder-chip {
          border: 1px solid var(--hms-border, #e2e8f0);
          background: var(--hms-surface, #ffffff);
          color: var(--hms-text, #0f172a);
          font-size: 0.76rem;
          font-weight: 500;
          line-height: 1.25;
          min-height: 30px;
          padding: 0.28rem 0.72rem;
          border-radius: 999px;
          display: inline-flex;
          align-items: center;
          transition: all 0.18s ease;
        }

        .hero-action-dock .finder-chip:hover,
        .hero-action-dock .finder-chip.active {
          border-color: var(--hms-primary, #0f9d94);
          background: rgba(15, 157, 148, 0.12);
          color: var(--hms-primary, #0f9d94);
        }

        .hero-action-dock .finder-chip:focus-visible {
          outline: 2px solid var(--hms-primary, #0f9d94);
          outline-offset: 2px;
        }

        @media (max-width: 575.98px) {
          .hero-action-dock .qas-actions-row {
            gap: 0.5rem;
          }
          .hero-action-dock .qas-action-btn {
            flex: 1 1 calc(50% - 0.5rem);
            min-width: 145px;
            padding: 0.5rem 0.9rem;
            font-size: 0.84rem;
          }
          .hero-action-dock .qas-finder-header {
            align-items: flex-start;
          }
        }
      `}</style>

      <div className="container">
        {/* Main Hero Intro + Quick Action Cards + Quick Doctor Finder */}
        <div className="hero-dock-card">
          <div className="qas-dock-grid">
            {/* Left Column: Welcome Intro & Primary Actions */}
            <div className="qas-intro-col">
              <div className="hero-badge">
                <i className="bi bi-patch-check-fill text-primary" aria-hidden="true"></i>
                <span>
                  {isBn
                    ? '২০০৯ সাল থেকে আস্থার সাথে বিশ্বমানের স্বাস্থ্যসেবা ও আধুনিক ডায়াগনস্টিক'
                    : 'Trusted Healthcare & Modern Diagnostic Excellence Since 2009'}
                </span>
              </div>

              <h1 className="hero-dock-title">
                {isBn ? (
                  <>
                    আইএসডিবি কেয়ার হাসপাতালে{' '}
                    <span className="text-gradient">আধুনিক ও মানবিক স্বাস্থ্যসেবা</span>
                  </>
                ) : (
                  <>
                    Welcome to <span className="text-gradient">IsDBCare Hospital</span> &amp;
                    Diagnostic Center
                  </>
                )}
              </h1>

              <p className="hero-dock-lead">
                {isBn
                  ? 'আইএসডিবি কেয়ার জেনারেল হাসপাতাল এন্ড ডায়াগনস্টিক সেন্টারে দেশের খ্যাতনামা মেডিকেল কলেজের প্রফেসর ও বিশেষজ্ঞ চিকিৎসকগণ নিয়মিত রোগী দেখছেন। ২৪/৭ জরুরি বিভাগ, অত্যাধুনিক ডিজিটাল ল্যাবরেটরি, আইসিইউ এবং সাশ্রয়ী খরচে নির্ভরযোগ্য চিকিৎসা সেবা।'
                  : 'Experience comprehensive medical care at IsDBCare Hospital with senior professors and specialist consultants, 24/7 emergency & trauma support, automated pathology & digital imaging, and seamless online doctor serial booking.'}
              </p>

              {/* Prominent Quick Action Buttons */}
              <div className="qas-actions-row">
                <button
                  type="button"
                  className="btn btn-gradient qas-action-btn shadow-sm"
                  onClick={onBookAppointment}
                >
                  <i className="bi bi-calendar2-plus-fill" aria-hidden="true"></i>
                  <span>{isBn ? 'অ্যাপয়েন্টমেন্ট বুক করুন' : 'Book an Appointment'}</span>
                </button>
                <button
                  type="button"
                  className="btn btn-outline-primary qas-action-btn"
                  onClick={() => onScrollTo('doctors')}
                >
                  <i className="bi bi-person-badge" aria-hidden="true"></i>
                  <span>{isBn ? 'বিশেষজ্ঞ ডাক্তার খুঁজুন' : 'Find Specialist Doctor'}</span>
                </button>
                <button
                  type="button"
                  className="btn btn-soft-primary qas-action-btn"
                  onClick={() => onScrollTo('lab-tests')}
                >
                  <i className="bi bi-eyedropper" aria-hidden="true"></i>
                  <span>{isBn ? 'ল্যাব টেস্ট মূল্য' : 'Lab Test Prices'}</span>
                </button>
                {!isLoggedIn && (
                  <a
                    href="/register"
                    className="btn btn-soft-secondary qas-action-btn"
                    onClick={handleRegisterClick}
                  >
                    <i className="bi bi-person-check-fill" aria-hidden="true"></i>
                    <span>{isBn ? 'নতুন অ্যাকাউন্ট খুলুন' : 'Create Free Account'}</span>
                  </a>
                )}
              </div>
            </div>

            {/* Right Column: Quick Doctor & Chamber Finder */}
            <div className="qas-finder-col">
              <div className="quick-finder-card">
                <div className="qas-finder-header">
                  <div className="qas-finder-heading-wrap">
                    <span className="finder-icon-badge" aria-hidden="true">
                      <i className="bi bi-search-heart"></i>
                    </span>
                    <h2 className="qas-finder-title">
                      {isBn
                        ? 'দ্রুত বিশেষজ্ঞ ডাক্তার ও চেম্বার সময়সূচি খুঁজুন'
                        : 'Quick Doctor & Chamber Finder'}
                    </h2>
                  </div>
                  <a href="tel:01740931256" className="finder-hotline-pill">
                    <i className="bi bi-telephone-fill" aria-hidden="true"></i>
                    <span>{isBn ? 'সিরিয়াল:' : 'Serial:'} 01740-931256</span>
                  </a>
                </div>

                <form className="qas-search-grid" onSubmit={handleSearchSubmit} role="search">
                  <div className="qas-field-group">
                    <label htmlFor="qas-dept-select" className="qas-field-label">
                      <i className="bi bi-hospital" aria-hidden="true"></i>
                      <span>{isBn ? 'বিভাগ নির্বাচন করুন' : 'Department'}</span>
                    </label>
                    <select
                      id="qas-dept-select"
                      className="form-select qas-control"
                      value={selectedDeptId}
                      onChange={(e) => onSelectDept(Number(e.target.value))}
                      aria-label={isBn ? 'বিভাগ নির্বাচন করুন' : 'Filter by department'}
                    >
                      <option value={0}>
                        {isBn ? 'সকল বিভাগ (All Departments)' : 'All Medical Departments'}
                      </option>
                      {departments.map((dep) => (
                        <option key={dep.departmentId} value={dep.departmentId}>
                          {dep.departmentName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="qas-field-group">
                    <label htmlFor="qas-doctor-input" className="qas-field-label">
                      <i className="bi bi-person-vcard" aria-hidden="true"></i>
                      <span>{isBn ? 'ডাক্তার বা বিশেষজ্ঞতা' : 'Doctor or Specialty'}</span>
                    </label>
                    <input
                      id="qas-doctor-input"
                      type="text"
                      className="form-control qas-control"
                      value={doctorSearch}
                      onChange={(e) => onSearchChange(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          onScrollTo('doctors');
                        }
                      }}
                      placeholder={
                        isBn ? 'ডাক্তারের নাম বা বিশেষজ্ঞতা' : 'Doctor name or specialty'
                      }
                      aria-label={
                        isBn
                          ? 'ডাক্তারের নাম বা রোগের বিভাগ লিখুন'
                          : 'Search doctor name, degree or specialty'
                      }
                    />
                  </div>

                  <div className="qas-search-btn-col">
                    <button
                      type="submit"
                      className="btn qas-search-btn"
                      onClick={() => onScrollTo('doctors')}
                    >
                      <i className="bi bi-search" aria-hidden="true"></i>
                      <span>{isBn ? 'খুঁজুন' : 'Search'}</span>
                    </button>
                  </div>
                </form>

                {/* Quick Department Chips */}
                {departments.length > 0 && (
                  <div className="finder-quick-chips">
                    <span className="qas-popular-label">
                      {isBn ? 'জনপ্রিয় বিভাগ:' : 'Popular:'}
                    </span>
                    {departments.slice(0, 4).map((dep) => (
                      <button
                        key={dep.departmentId}
                        type="button"
                        className={`finder-chip${selectedDeptId === dep.departmentId ? ' active' : ''}`}
                        onClick={() => {
                          onSelectDept(dep.departmentId);
                          onScrollTo('doctors');
                        }}
                      >
                        {dep.departmentName}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Key Hospital Highlights Strip */}
        <div className="row g-3 mt-3">
          <div className="col-12 col-sm-6 col-lg-3">
            <div
              className="metric-strip-card clickable"
              role="button"
              tabIndex={0}
              onClick={() => onScrollTo('departments')}
              onKeyDown={(e) => e.key === 'Enter' && onScrollTo('departments')}
            >
              <div className="metric-icon text-primary bg-primary-subtle">
                <i className="bi bi-building-fill-check" aria-hidden="true"></i>
              </div>
              <div>
                <div className="metric-val">{departments.length || 12}+</div>
                <div className="metric-lbl">
                  {isBn ? 'বিশেষায়িত বিভাগ' : 'Specialized Departments'}
                </div>
              </div>
            </div>
          </div>
          <div className="col-12 col-sm-6 col-lg-3">
            <div
              className="metric-strip-card clickable"
              role="button"
              tabIndex={0}
              onClick={() => onScrollTo('doctors')}
              onKeyDown={(e) => e.key === 'Enter' && onScrollTo('doctors')}
            >
              <div className="metric-icon text-success bg-success-subtle">
                <i className="bi bi-person-check-fill" aria-hidden="true"></i>
              </div>
              <div>
                <div className="metric-val">{doctorsCount || 25}+</div>
                <div className="metric-lbl">{isBn ? 'অভিজ্ঞ কনসালট্যান্ট' : 'Expert Consultants'}</div>
              </div>
            </div>
          </div>
          <div className="col-12 col-sm-6 col-lg-3">
            <div
              className="metric-strip-card clickable"
              role="button"
              tabIndex={0}
              onClick={() => onScrollTo('lab-tests')}
              onKeyDown={(e) => e.key === 'Enter' && onScrollTo('lab-tests')}
            >
              <div className="metric-icon text-info bg-info-subtle">
                <i className="bi bi-eyedropper" aria-hidden="true"></i>
              </div>
              <div>
                <div className="metric-val">{labTestsCount || 50}+</div>
                <div className="metric-lbl">
                  {isBn ? 'ডিজিটাল ল্যাব টেস্ট' : 'Diagnostic Lab Tests'}
                </div>
              </div>
            </div>
          </div>
          <div className="col-12 col-sm-6 col-lg-3">
            <div
              className="metric-strip-card clickable"
              role="button"
              tabIndex={0}
              onClick={() => onScrollTo('services')}
              onKeyDown={(e) => e.key === 'Enter' && onScrollTo('services')}
            >
              <div className="metric-icon text-warning bg-warning-subtle">
                <i className="bi bi-clock-history" aria-hidden="true"></i>
              </div>
              <div>
                <div className="metric-val">24/7</div>
                <div className="metric-lbl">
                  {isBn ? 'জরুরি ও অ্যাম্বুলেন্স সেবা' : 'Emergency & Ambulance'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
