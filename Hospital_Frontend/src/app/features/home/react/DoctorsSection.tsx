import React, { useMemo, useState } from 'react';
import {
  formatCurrencyBdt,
  formatDoctorName,
  PublicDepartment,
  PublicDoctor,
} from './types';

export interface DoctorsSectionProps {
  isBn: boolean;
  departments: PublicDepartment[];
  doctors: PublicDoctor[];
  selectedDeptId: number;
  doctorSearch: string;
  onSelectDept: (deptId: number) => void;
  onSearchChange: (q: string) => void;
  onOpenSchedule: (doctor: PublicDoctor) => void;
  onBookDoctor: (doctor: PublicDoctor) => void;
  resolveDoctorAvatar: (doctor: PublicDoctor | null | undefined) => string;
  resolveDoctorFallback: (gender?: string | number | null) => string;
}

export const DoctorsSection: React.FC<DoctorsSectionProps> = ({
  isBn,
  departments,
  doctors,
  selectedDeptId,
  doctorSearch,
  onSelectDept,
  onSearchChange,
  onOpenSchedule,
  onBookDoctor,
  resolveDoctorAvatar,
  resolveDoctorFallback,
}) => {
  const [showAllDoctors, setShowAllDoctors] = useState(false);

  const filteredDoctors = useMemo(() => {
    const q = doctorSearch.trim().toLowerCase();
    return doctors.filter((d) => {
      if (selectedDeptId > 0 && d.departmentId !== selectedDeptId) return false;
      if (!q) return true;
      const hay = `${d.firstName} ${d.lastName} ${d.firstNameBangla ?? ''} ${d.lastNameBangla ?? ''} ${d.specialization ?? ''} ${d.qualification ?? ''} ${d.departmentName ?? ''} ${d.designation ?? ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [doctors, selectedDeptId, doctorSearch]);

  const visibleDoctors = useMemo(
    () => (showAllDoctors ? filteredDoctors : filteredDoctors.slice(0, 8)),
    [filteredDoctors, showAllDoctors],
  );

  const handleImgError = (
    e: React.SyntheticEvent<HTMLImageElement>,
    gender?: string | number | null,
  ) => {
    const img = e.currentTarget;
    const fallback = resolveDoctorFallback(gender);
    if (img.dataset['fallbackApplied'] === '1' || img.src.endsWith(fallback)) return;
    img.dataset['fallbackApplied'] = '1';
    img.src = fallback;
  };

  return (
    <section id="doctors" className="home-section bg-surface">
      <div className="container">
        <div className="d-flex flex-wrap align-items-end justify-content-between gap-3 mb-4">
          <div>
            <span className="section-eyebrow">
              <i className="bi bi-person-badge-fill me-1" aria-hidden="true"></i>
              {isBn
                ? 'বিশেষজ্ঞ চিকিৎসকগণ (Specialist Doctors)'
                : 'Meet Our Specialist Consultants'}
            </span>
            <h2 className="section-heading mt-2 mb-1">
              {isBn
                ? 'অভিজ্ঞ প্রফেসর ও বিশেষজ্ঞ চিকিৎসকদের তালিকা'
                : 'Our Panel of Expert Physicians & Surgeons'}
            </h2>
            <p className="text-muted-2 mb-0">
              {isBn
                ? 'ডাক্তারের চেম্বার সময়সূচি দেখুন এবং লগইন করে সরাসরি অনলাইনে সিরিয়াল নিন'
                : 'Check qualification, consultation fees, visiting schedules, and book your serial online'}
            </p>
          </div>

          {/* Search Input */}
          <div className="doctor-search-box">
            <i className="bi bi-search" aria-hidden="true"></i>
            <input
              type="text"
              className="form-control"
              value={doctorSearch}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={
                isBn
                  ? 'ডাক্তারের নাম, ডিগ্রি বা বিভাগ খুঁজুন...'
                  : 'Search doctor name, degree, specialty...'
              }
              aria-label={
                isBn
                  ? 'ডাক্তারের নাম, ডিগ্রি বা বিভাগ খুঁজুন'
                  : 'Search doctor name, degree, specialty'
              }
            />
            {doctorSearch && (
              <button
                type="button"
                className="clear-btn"
                onClick={() => onSearchChange('')}
                aria-label={isBn ? 'সার্চ মুছুন' : 'Clear search'}
              >
                <i className="bi bi-x-lg" aria-hidden="true"></i>
              </button>
            )}
          </div>
        </div>

        {/* Department Filter Pills */}
        <div className="dept-pills-bar mb-4">
          <button
            type="button"
            className={`dept-pill${selectedDeptId === 0 ? ' active' : ''}`}
            onClick={() => {
              onSelectDept(0);
              setShowAllDoctors(false);
            }}
          >
            {isBn ? 'সকল বিভাগ' : 'All Departments'} ({doctors.length})
          </button>
          {departments.map((dep) => (
            <button
              key={dep.departmentId}
              type="button"
              className={`dept-pill${selectedDeptId === dep.departmentId ? ' active' : ''}`}
              onClick={() => {
                onSelectDept(dep.departmentId);
                setShowAllDoctors(false);
              }}
            >
              {dep.departmentName}
            </button>
          ))}
        </div>

        {/* Doctor Cards Grid */}
        {filteredDoctors.length === 0 ? (
          <div className="empty-state-box text-center py-5">
            <i className="bi bi-person-vcard fs-1 text-muted d-block mb-2" aria-hidden="true"></i>
            <h5>{isBn ? 'কোনো চিকিৎসক পাওয়া যায়নি' : 'No matching doctors found'}</h5>
            <p className="text-muted-2 small mb-3">
              {isBn
                ? 'অন্য বিভাগ নির্বাচন করুন অথবা সার্চ ফিল্টার রিসেট করুন'
                : 'Try clearing the search filter or selecting All Departments'}
            </p>
            <button
              type="button"
              className="btn btn-outline-primary btn-sm rounded-pill px-3"
              onClick={() => {
                onSelectDept(0);
                onSearchChange('');
              }}
            >
              {isBn ? 'সকল ডাক্তার দেখুন' : 'Reset Filters'}
            </button>
          </div>
        ) : (
          <>
            <div className="row g-4">
              {visibleDoctors.map((doc) => {
                const name = formatDoctorName(doc, isBn);
                const available = doc.isAvailable !== false;
                return (
                  <div key={doc.doctorId} className="col-md-6 col-xl-3">
                    <div className="doctor-public-card h-100 d-flex flex-column">
                      <div className="doc-card-top">
                        <img
                          src={resolveDoctorAvatar(doc)}
                          onError={(e) => handleImgError(e, doc.gender)}
                          alt={name}
                          className="doc-avatar"
                        />
                        <span className={`avail-badge${available ? ' available' : ''}`}>
                          <span className="dot"></span>
                          {available
                            ? isBn
                              ? 'চেম্বারে নিয়মিত'
                              : 'Available'
                            : isBn
                              ? 'ছুটিতে আছেন'
                              : 'On Leave'}
                        </span>
                      </div>

                      <div className="doc-card-body flex-grow-1 d-flex flex-column">
                        <div className="mb-2">
                          <span className="badge bg-primary-subtle text-primary rounded-pill mb-1">
                            {doc.departmentName || doc.specialization || 'Specialist'}
                          </span>
                          <h5 className="doc-name mb-1">{name}</h5>
                          {doc.designation && (
                            <div className="doc-designation text-primary fw-medium small">
                              {doc.designation}
                            </div>
                          )}
                        </div>

                        {doc.qualification && (
                          <div className="doc-qual small text-muted-2 mb-2">
                            <i
                              className="bi bi-mortarboard-fill me-1 text-secondary"
                              aria-hidden="true"
                            ></i>
                            {doc.qualification}
                          </div>
                        )}

                        {doc.govtHospitalAffiliation && (
                          <div className="doc-affil small text-muted-2 mb-2">
                            <i
                              className="bi bi-building me-1 text-secondary"
                              aria-hidden="true"
                            ></i>
                            {doc.govtHospitalAffiliation}
                          </div>
                        )}

                        <div className="doc-meta-box mt-auto pt-2 border-top">
                          <div className="d-flex align-items-center justify-content-between small mb-1">
                            <span className="text-muted-2">
                              {isBn ? 'পরামর্শ ফি (নতুন):' : 'Consultation Fee:'}
                            </span>
                            <strong className="text-success fs-6">
                              ৳{formatCurrencyBdt(doc.consultationFee)}
                            </strong>
                          </div>
                          {Boolean(doc.followUpFee) && (
                            <div className="d-flex align-items-center justify-content-between small">
                              <span className="text-muted-2">
                                {isBn ? 'ফলো-আপ ফি:' : 'Follow-Up Fee:'}
                              </span>
                              <span className="fw-semibold">
                                ৳{formatCurrencyBdt(doc.followUpFee)}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="doc-card-actions d-flex gap-2 p-3 pt-0">
                        <button
                          type="button"
                          className="btn btn-soft-secondary btn-sm flex-grow-1"
                          onClick={() => onOpenSchedule(doc)}
                        >
                          <i className="bi bi-clock-history me-1" aria-hidden="true"></i>
                          {isBn ? 'চেম্বার সময়' : 'Schedule'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-gradient btn-sm flex-grow-1"
                          onClick={() => onBookDoctor(doc)}
                        >
                          <i className="bi bi-calendar2-check me-1" aria-hidden="true"></i>
                          {isBn ? 'সিরিয়াল নিন' : 'Book Serial'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {filteredDoctors.length > 8 && (
              <div className="text-center mt-4">
                <button
                  type="button"
                  className="btn btn-outline-primary rounded-pill px-4"
                  onClick={() => setShowAllDoctors((v) => !v)}
                >
                  {!showAllDoctors ? (
                    <>
                      <i className="bi bi-chevron-down me-1" aria-hidden="true"></i>
                      {isBn
                        ? `সকল বিশেষজ্ঞ চিকিৎসক দেখুন (${filteredDoctors.length} জন)`
                        : `Show All ${filteredDoctors.length} Specialist Doctors`}
                    </>
                  ) : (
                    <>
                      <i className="bi bi-chevron-up me-1" aria-hidden="true"></i>
                      {isBn ? 'সংক্ষিপ্ত তালিকা দেখুন' : 'Show Less'}
                    </>
                  )}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
};
