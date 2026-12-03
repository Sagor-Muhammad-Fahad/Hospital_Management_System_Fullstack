import React from 'react';
import { HOSPITAL_BRAND } from '../../../core/config/branding.config';
import { PublicDepartment } from './types';

export interface FooterSectionProps {
  isBn: boolean;
  isLoggedIn: boolean;
  departments: PublicDepartment[];
  onScrollTo: (sectionId: string) => void;
  onSelectDepartment: (deptId: number) => void;
  onBookAppointment: () => void;
  onNavigate: (url: string) => void;
}

export const FooterSection: React.FC<FooterSectionProps> = ({
  isBn,
  isLoggedIn,
  departments,
  onScrollTo,
  onSelectDepartment,
  onBookAppointment,
  onNavigate,
}) => {
  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <footer id="contact" className="home-footer">
      <div className="container">
        <div className="row g-4 pb-5 border-bottom border-secondary border-opacity-25">
          {/* Col 1: Hospital Info */}
          <div className="col-lg-4">
            <div className="d-flex align-items-center gap-3 mb-3">
              <span className="brand-logo-img-wrap footer-logo-wrap" aria-hidden="true">
                <img
                  src={HOSPITAL_BRAND.logoUrl}
                  alt={HOSPITAL_BRAND.logoAlt}
                  className="brand-logo-img"
                />
              </span>
              <div>
                <h5 className="text-white fw-bold mb-0">
                  {isBn ? HOSPITAL_BRAND.nameBn : HOSPITAL_BRAND.name}
                </h5>
                <div className="small text-white-50">
                  {isBn ? HOSPITAL_BRAND.subtitleBn : HOSPITAL_BRAND.subtitle}
                </div>
              </div>
            </div>
            <p className="small text-white-75 mb-3">
              {isBn
                ? '২০০৯ সাল থেকে আধুনিক প্রযুক্তি, নির্ভুল ডায়াগনস্টিক পরীক্ষা এবং বিশেষজ্ঞ চিকিৎসকদের মাধ্যমে সাশ্রয়ী ও মানবিক স্বাস্থ্যসেবায় নিবেদিত।'
                : 'Dedicated to delivering world-class clinical care, accurate digital diagnostics, and 24/7 emergency medical services since 2009.'}
            </p>
            <div className="d-flex flex-column gap-2 small text-white-75">
              <div>
                <i className="bi bi-geo-alt-fill text-info me-2" aria-hidden="true"></i>
                {isBn
                  ? 'পশ্চিম পাইকপাড়া (বোবা স্কুলের বিপরীতে),পান্থপথ, ঢাকা'
                  : 'West Paikpara, Panthapath Medical Hub, Dhaka'}
              </div>
              <div>
                <i className="bi bi-telephone-fill text-success me-2" aria-hidden="true"></i>
                Hotline: 10616, +880 1740-931256, +880 1798-428348
              </div>
              <div>
                <i className="bi bi-envelope-fill text-warning me-2" aria-hidden="true"></i>
                info@fardincare.com · support@fardincare.com
              </div>
            </div>
          </div>

          {/* Col 2: Quick Navigation */}
          <div className="col-6 col-md-4 col-lg-2">
            <h6 className="text-white fw-bold mb-3">{isBn ? 'দ্রুত লিংক' : 'Quick Links'}</h6>
            <ul className="footer-links list-unstyled d-flex flex-column gap-2 small">
              <li>
                <a
                  href="#about"
                  onClick={(e) => {
                    e.preventDefault();
                    onScrollTo('about');
                  }}
                >
                  {isBn ? 'আমাদের কথা' : 'About Us'}
                </a>
              </li>
              <li>
                <a
                  href="#departments"
                  onClick={(e) => {
                    e.preventDefault();
                    onScrollTo('departments');
                  }}
                >
                  {isBn ? 'বিভাগসমূহ' : 'Departments'}
                </a>
              </li>
              <li>
                <a
                  href="#doctors"
                  onClick={(e) => {
                    e.preventDefault();
                    onScrollTo('doctors');
                  }}
                >
                  {isBn ? 'বিশেষজ্ঞ চিকিৎসকগণ' : 'Specialist Doctors'}
                </a>
              </li>
              <li>
                <a
                  href="#lab-tests"
                  onClick={(e) => {
                    e.preventDefault();
                    onScrollTo('lab-tests');
                  }}
                >
                  {isBn ? 'ল্যাব টেস্ট মূল্য' : 'Lab Test Prices'}
                </a>
              </li>
              <li>
                <a
                  href="#services"
                  onClick={(e) => {
                    e.preventDefault();
                    onScrollTo('services');
                  }}
                >
                  {isBn ? 'সেবাসমূহ' : 'Services'}
                </a>
              </li>
              <li>
                <a
                  href="#gallery"
                  onClick={(e) => {
                    e.preventDefault();
                    onScrollTo('gallery');
                  }}
                >
                  {isBn ? 'ফটো গ্যালারি' : 'Photo Gallery'}
                </a>
              </li>
              <li>
                <a
                  href="#health-tips"
                  onClick={(e) => {
                    e.preventDefault();
                    onScrollTo('health-tips');
                  }}
                >
                  {isBn ? 'স্বাস্থ্য টিপস' : 'Health Tips'}
                </a>
              </li>
            </ul>
          </div>

          {/* Col 3: Key Departments */}
          <div className="col-6 col-md-4 col-lg-3">
            <h6 className="text-white fw-bold mb-3">
              {isBn ? 'প্রধান বিভাগসমূহ' : 'Key Departments'}
            </h6>
            <ul className="footer-links list-unstyled d-flex flex-column gap-2 small">
              {departments.slice(0, 6).map((dep) => (
                <li key={dep.departmentId}>
                  <a
                    href="#doctors"
                    onClick={(e) => {
                      e.preventDefault();
                      onSelectDepartment(dep.departmentId);
                    }}
                  >
                    {dep.departmentName}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 4: Patient Portal & Emergency */}
          <div className="col-md-4 col-lg-3">
            <h6 className="text-white fw-bold mb-3">
              {isBn ? 'রোগী ও ভিজিটর পোর্টাল' : 'Visitor & Patient Portal'}
            </h6>
            <p className="small text-white-75 mb-3">
              {isBn
                ? 'অনলাইনে অ্যাপয়েন্টমেন্ট নিতে আপনার অ্যাকাউন্টে লগইন বা রেজিস্টার করুন।'
                : 'Sign in or create an account to book appointments online.'}
            </p>
            <div className="d-flex flex-column gap-2">
              {!isLoggedIn ? (
                <>
                  <a
                    href="/login"
                    className="btn btn-outline-light btn-sm rounded-pill"
                    onClick={(e) => handleLinkClick(e, '/login')}
                  >
                    <i className="bi bi-box-arrow-in-right me-1" aria-hidden="true"></i>
                    {isBn ? 'লগইন করুন (Login)' : 'Login to Portal'}
                  </a>
                  <a
                    href="/register"
                    className="btn btn-gradient btn-sm rounded-pill"
                    onClick={(e) => handleLinkClick(e, '/register')}
                  >
                    <i className="bi bi-person-plus-fill me-1" aria-hidden="true"></i>
                    {isBn ? 'নতুন অ্যাকাউন্ট খুলুন (Register)' : 'Register New Account'}
                  </a>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn btn-gradient btn-sm rounded-pill"
                    onClick={onBookAppointment}
                  >
                    <i className="bi bi-calendar2-check me-1" aria-hidden="true"></i>
                    {isBn ? 'অ্যাপয়েন্টমেন্ট নিন' : 'Book Appointment Now'}
                  </button>
                  <a
                    href="/dashboard"
                    className="btn btn-outline-light btn-sm rounded-pill"
                    onClick={(e) => handleLinkClick(e, '/dashboard')}
                  >
                    <i className="bi bi-grid-1x2 me-1" aria-hidden="true"></i>
                    {isBn ? 'ড্যাশবোর্ড' : 'Dashboard'}
                  </a>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="py-4 d-flex flex-wrap align-items-center justify-content-between gap-2 small text-white-50">
          <div>© 2026 {HOSPITAL_BRAND.fullName}. All rights reserved.</div>
          <div>
            24/7 Emergency · ISO 9001 Certified Diagnostic Center · BMDC Registered Consultants
          </div>
        </div>
      </div>
    </footer>
  );
};
