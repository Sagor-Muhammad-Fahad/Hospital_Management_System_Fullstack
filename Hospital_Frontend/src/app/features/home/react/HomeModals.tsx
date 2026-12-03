import React from 'react';
import {
  formatCurrencyBdt,
  formatDayLabel,
  formatDoctorName,
  formatTime12h,
  GalleryItem,
  HealthTipItem,
  PublicDoctor,
  PublicSchedule,
} from './types';

export interface HomeModalsProps {
  isBn: boolean;
  authPromptOpen: boolean;
  authPromptDoctor: PublicDoctor | null;
  scheduleModalDoctor: PublicDoctor | null;
  doctorSchedules: PublicSchedule[];
  loadingSchedule: boolean;
  activeGalleryItem: GalleryItem | null;
  activeHealthTip: HealthTipItem | null;
  onCloseAuthPrompt: () => void;
  onGoToLoginForBooking: () => void;
  onGoToRegisterForBooking: () => void;
  onCloseScheduleModal: () => void;
  onBookFromScheduleModal: (doctor: PublicDoctor) => void;
  onCloseGalleryModal: () => void;
  onCloseHealthTipModal: () => void;
  onBookFromHealthTipModal: () => void;
  resolveDoctorAvatar: (doctor: PublicDoctor | null | undefined) => string;
  resolveDoctorFallback: (gender?: string | number | null) => string;
}

export const HomeModals: React.FC<HomeModalsProps> = ({
  isBn,
  authPromptOpen,
  authPromptDoctor,
  scheduleModalDoctor,
  doctorSchedules,
  loadingSchedule,
  activeGalleryItem,
  activeHealthTip,
  onCloseAuthPrompt,
  onGoToLoginForBooking,
  onGoToRegisterForBooking,
  onCloseScheduleModal,
  onBookFromScheduleModal,
  onCloseGalleryModal,
  onCloseHealthTipModal,
  onBookFromHealthTipModal,
  resolveDoctorAvatar,
  resolveDoctorFallback,
}) => {
  const handleDoctorImgError = (
    e: React.SyntheticEvent<HTMLImageElement>,
    gender?: string | number | null,
  ) => {
    const img = e.currentTarget;
    const fallback = resolveDoctorFallback(gender);
    if (img.dataset['fallbackApplied'] === '1' || img.src.endsWith(fallback)) return;
    img.dataset['fallbackApplied'] = '1';
    img.src = fallback;
  };

  const handleHeroImgFallback = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (!img.src.endsWith('/images/auth-hero.png')) {
      img.src = '/images/auth-hero.png';
    }
  };

  return (
    <>
      {/* ================= MODAL 1: LOGIN / REGISTER PROMPT FOR GUESTS ================= */}
      {authPromptOpen && (
        <div className="custom-modal-backdrop" onClick={onCloseAuthPrompt}>
          <div className="custom-modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span className="badge bg-warning-subtle text-warning rounded-pill px-3 py-2">
                <i className="bi bi-shield-lock-fill me-1" aria-hidden="true"></i>
                {isBn ? 'লগইন বা রেজিস্ট্রেশন আবশ্যক' : 'Login or Registration Required'}
              </span>
              <button
                type="button"
                className="btn-close"
                onClick={onCloseAuthPrompt}
                aria-label="Close"
              ></button>
            </div>

            <h4 className="fw-bold mb-2">
              {isBn
                ? 'অ্যাপয়েন্টমেন্ট বুক করতে লগইন অথবা রেজিস্টার করুন'
                : 'Sign In or Register to Book Your Appointment'}
            </h4>
            <p className="text-muted-2 small mb-4">
              {isBn ? (
                <>
                  সম্মানিত ভিজিটর, ডাক্তারের অ্যাপয়েন্টমেন্ট ও সিরিয়াল টোকেন নিশ্চিত করার জন্য
                  আপনাকে অবশ্যই নিবন্ধিত (Registered) হতে হবে। আপনার যদি ইতিমধ্যে অ্যাকাউন্ট থাকে
                  তবে <strong>লগইন</strong> করুন, অথবা মাত্র ৩০ সেকেন্ডে নতুন অ্যাকাউন্ট{' '}
                  <strong>রেজিস্টার</strong> করুন।
                </>
              ) : (
                'To book an appointment and receive your official serial token at IsDBCare Hospital, please log in to your account. If you are a new visitor, please register a free account first.'
              )}
            </p>

            {authPromptDoctor && (
              <div className="p-3 rounded-3 bg-body-tertiary d-flex align-items-center gap-3 mb-4">
                <img
                  src={resolveDoctorAvatar(authPromptDoctor)}
                  onError={(e) => handleDoctorImgError(e, authPromptDoctor.gender)}
                  alt={formatDoctorName(authPromptDoctor, isBn)}
                  className="rounded-circle border flex-shrink-0"
                  style={{
                    width: '48px',
                    height: '48px',
                    objectFit: 'cover',
                    background: '#f8fafc',
                  }}
                />
                <div>
                  <div className="fw-bold">{formatDoctorName(authPromptDoctor, isBn)}</div>
                  <div className="small text-primary">
                    {authPromptDoctor.departmentName} · ৳
                    {formatCurrencyBdt(authPromptDoctor.consultationFee)}
                  </div>
                </div>
              </div>
            )}

            <div className="d-grid gap-2">
              <button
                type="button"
                className="btn btn-gradient py-2 rounded-pill fw-semibold"
                onClick={onGoToLoginForBooking}
              >
                <i className="bi bi-box-arrow-in-right me-2" aria-hidden="true"></i>
                {isBn ? 'লগইন পেজে যান (Login)' : 'Login to Existing Account'}
              </button>
              <button
                type="button"
                className="btn btn-outline-primary py-2 rounded-pill fw-semibold"
                onClick={onGoToRegisterForBooking}
              >
                <i className="bi bi-person-plus-fill me-2" aria-hidden="true"></i>
                {isBn ? 'নতুন অ্যাকাউন্ট খুলুন (Register)' : 'Create a New Account (Register)'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL 2: DOCTOR CHAMBER SCHEDULE ================= */}
      {scheduleModalDoctor && (
        <div className="custom-modal-backdrop" onClick={onCloseScheduleModal}>
          <div className="custom-modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="d-flex justify-content-between align-items-start mb-3">
              <div className="d-flex align-items-center gap-3">
                <img
                  src={resolveDoctorAvatar(scheduleModalDoctor)}
                  onError={(e) => handleDoctorImgError(e, scheduleModalDoctor.gender)}
                  alt={formatDoctorName(scheduleModalDoctor, isBn)}
                  className="rounded-circle border flex-shrink-0"
                  style={{
                    width: '56px',
                    height: '56px',
                    objectFit: 'cover',
                    background: '#f8fafc',
                  }}
                />
                <div>
                  <span className="badge bg-primary-subtle text-primary rounded-pill mb-1">
                    {scheduleModalDoctor.departmentName}
                  </span>
                  <h5 className="fw-bold mb-0">{formatDoctorName(scheduleModalDoctor, isBn)}</h5>
                  <div className="small text-muted-2">{scheduleModalDoctor.qualification}</div>
                </div>
              </div>
              <button
                type="button"
                className="btn-close"
                onClick={onCloseScheduleModal}
                aria-label="Close"
              ></button>
            </div>

            <h6 className="fw-bold mb-3 pt-2 border-top">
              <i className="bi bi-calendar-week text-primary me-2" aria-hidden="true"></i>
              {isBn ? 'চেম্বারে রোগী দেখার সময়সূচি' : 'Chamber Visiting Days & Hours'}
            </h6>

            {loadingSchedule ? (
              <div className="text-center py-4">
                <div className="spinner-border text-primary spinner-border-sm me-2"></div>
                <span className="small text-muted-2">
                  {isBn ? 'সময়সূচি লোড হচ্ছে...' : 'Loading schedule...'}
                </span>
              </div>
            ) : doctorSchedules.length === 0 ? (
              <div className="p-3 rounded-3 bg-body-tertiary small mb-3">
                <div className="fw-semibold mb-1">
                  {isBn ? 'নিয়মিত চেম্বার সময়:' : 'Regular Visiting Hours:'}
                </div>
                <div className="text-muted-2">
                  {isBn
                    ? 'শনিবার – বৃহস্পতিবার: বিকাল ৪:০০ টা – রাত ৯:০০ টা'
                    : 'Saturday – Thursday: 4:00 PM – 9:00 PM'}
                </div>
              </div>
            ) : (
              <div className="list-group mb-3">
                {doctorSchedules.map((s) => (
                  <div
                    key={s.scheduleId}
                    className="list-group-item d-flex flex-wrap align-items-center justify-content-between gap-2"
                  >
                    <div>
                      <i
                        className="bi bi-calendar2-day text-primary me-2"
                        aria-hidden="true"
                      ></i>
                      <strong>{formatDayLabel(s.dayOfWeek, isBn)}</strong>
                    </div>
                    <div className="small">
                      <span className="badge bg-success-subtle text-success rounded-pill px-3 py-1">
                        {formatTime12h(s.startTime)} – {formatTime12h(s.endTime)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 pt-2">
              <div className="small">
                {isBn ? 'ভিজিট ফি:' : 'Consultation Fee:'}{' '}
                <strong className="text-success">
                  ৳{formatCurrencyBdt(scheduleModalDoctor.consultationFee)}
                </strong>
              </div>
              <button
                type="button"
                className="btn btn-gradient btn-sm rounded-pill px-4"
                onClick={() => onBookFromScheduleModal(scheduleModalDoctor)}
              >
                <i className="bi bi-calendar2-check me-1" aria-hidden="true"></i>
                {isBn ? 'সিরিয়াল বুক করুন' : 'Book Appointment'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL 3: GALLERY LIGHTBOX ================= */}
      {activeGalleryItem && (
        <div className="custom-modal-backdrop" onClick={onCloseGalleryModal}>
          <div
            className="custom-modal-dialog modal-lg-custom p-0 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={activeGalleryItem.imageUrl}
              onError={handleHeroImgFallback}
              alt={activeGalleryItem.titleEn}
              className="w-100"
              style={{ maxHeight: '460px', objectFit: 'cover' }}
            />
            <div className="p-3 p-sm-4 d-flex flex-wrap justify-content-between align-items-center gap-3">
              <div>
                <span className="badge bg-primary mb-1">
                  {isBn ? activeGalleryItem.badgeBn : activeGalleryItem.badgeEn}
                </span>
                <h5 className="fw-bold mb-1">
                  {isBn ? activeGalleryItem.titleBn : activeGalleryItem.titleEn}
                </h5>
                <p className="small text-muted-2 mb-0">
                  {isBn ? activeGalleryItem.descBn : activeGalleryItem.descEn}
                </p>
              </div>
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm rounded-pill px-3"
                onClick={onCloseGalleryModal}
              >
                {isBn ? 'বন্ধ করুন' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL 4: HEALTH TIP ARTICLE ================= */}
      {activeHealthTip && (
        <div className="custom-modal-backdrop" onClick={onCloseHealthTipModal}>
          <div className="custom-modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span
                className={`badge rounded-pill bg-${activeHealthTip.color}-subtle text-${activeHealthTip.color}`}
              >
                {isBn ? activeHealthTip.categoryBn : activeHealthTip.categoryEn}
              </span>
              <button
                type="button"
                className="btn-close"
                onClick={onCloseHealthTipModal}
                aria-label="Close"
              ></button>
            </div>
            <h4 className="fw-bold mb-2">
              {isBn ? activeHealthTip.titleBn : activeHealthTip.titleEn}
            </h4>
            <p className="text-muted-2 small mb-3">
              {isBn ? activeHealthTip.summaryBn : activeHealthTip.summaryEn}
            </p>

            <ul className="list-group list-group-flush mb-4">
              {(isBn ? activeHealthTip.pointsBn : activeHealthTip.pointsEn).map((pt, idx) => (
                <li
                  key={idx}
                  className="list-group-item px-0 d-flex align-items-start gap-2 small"
                >
                  <i
                    className="bi bi-check-circle-fill text-success mt-1"
                    aria-hidden="true"
                  ></i>
                  <span>{pt}</span>
                </li>
              ))}
            </ul>

            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 pt-2 border-top">
              <span className="small text-muted-2">
                {isBn ? activeHealthTip.authorBn : activeHealthTip.authorEn}
              </span>
              <button
                type="button"
                className="btn btn-gradient btn-sm rounded-pill px-4"
                onClick={onBookFromHealthTipModal}
              >
                {isBn ? 'বিশেষজ্ঞের পরামর্শ নিন' : 'Consult a Specialist'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
