import React, { useCallback, useEffect, useState } from 'react';
import { AboutSection } from './AboutSection';
import { DepartmentsSection } from './DepartmentsSection';
import { DoctorsSection } from './DoctorsSection';
import { FooterSection } from './FooterSection';
import { GallerySection } from './GallerySection';
import { HealthTipsSection } from './HealthTipsSection';
import { HeroSlideshow } from './HeroSlideshow';
import { HomeModals } from './HomeModals';
import { LabTestsSection } from './LabTestsSection';
import { Navbar } from './Navbar';
import { QuickActionsAndSearch } from './QuickActionsAndSearch';
import { ServicesSection } from './ServicesSection';
import {
  GalleryItem,
  HealthTipItem,
  HOME_NAV_ITEMS,
  HomeBridgeProps,
  PublicDoctor,
  PublicSchedule,
} from './types';

export const IsdbCareHomePage: React.FC<HomeBridgeProps> = ({
  lang,
  theme,
  isLoggedIn,
  isStaffUser,
  username,
  userInitial,
  userRoleLabel,
  departments,
  doctors,
  labTests,
  onSetLang,
  onToggleTheme,
  onNavigate,
  onLogout,
  onFetchSchedules,
  resolveDoctorAvatar,
  resolveDoctorFallback,
}) => {
  const isBn = lang === 'bn';

  const [activeSection, setActiveSection] = useState<string>('hero');
  const [scrolled, setScrolled] = useState<boolean>(false);

  // Doctor Filters
  const [selectedDeptId, setSelectedDeptId] = useState<number>(0);
  const [doctorSearch, setDoctorSearch] = useState<string>('');

  // Modals State
  const [authPromptOpen, setAuthPromptOpen] = useState<boolean>(false);
  const [authPromptDoctor, setAuthPromptDoctor] = useState<PublicDoctor | null>(null);
  const [scheduleModalDoctor, setScheduleModalDoctor] = useState<PublicDoctor | null>(null);
  const [doctorSchedules, setDoctorSchedules] = useState<PublicSchedule[]>([]);
  const [loadingSchedule, setLoadingSchedule] = useState<boolean>(false);
  const [activeGalleryItem, setActiveGalleryItem] = useState<GalleryItem | null>(null);
  const [activeHealthTip, setActiveHealthTip] = useState<HealthTipItem | null>(null);

  const scrollTo = useCallback((sectionId: string) => {
    setActiveSection(sectionId);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  useEffect(() => {
    let rafId: number | null = null;
    const onScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        setScrolled(window.scrollY > 8);
        const offset = 140;
        let current = 'hero';
        for (const item of HOME_NAV_ITEMS) {
          const el = document.getElementById(item.id);
          if (el && el.getBoundingClientRect().top - offset <= 0) {
            current = item.id;
          }
        }
        if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
          current = 'contact';
        }
        setActiveSection((prev) => (prev !== current ? current : prev));
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const filterDoctorsByDepartment = useCallback(
    (deptId: number) => {
      setSelectedDeptId(deptId);
      scrollTo('doctors');
    },
    [scrollTo],
  );

  const initiateAppointmentBooking = useCallback(
    (doctor?: PublicDoctor) => {
      if (!isLoggedIn) {
        setAuthPromptDoctor(doctor ?? null);
        setAuthPromptOpen(true);
        return;
      }

      const queryParams: Record<string, string | number> = {};
      if (doctor) {
        queryParams['doctorId'] = doctor.doctorId;
        if (doctor.departmentId) {
          queryParams['departmentId'] = doctor.departmentId;
        }
      }
      onNavigate('/appointments/new', queryParams);
    },
    [isLoggedIn, onNavigate],
  );

  const buildBookingReturnUrl = useCallback((): string => {
    if (authPromptDoctor) {
      return `/appointments/new?doctorId=${authPromptDoctor.doctorId}&departmentId=${authPromptDoctor.departmentId || ''}`;
    }
    return '/appointments/new';
  }, [authPromptDoctor]);

  const goToLoginForBooking = useCallback(() => {
    const returnUrl = buildBookingReturnUrl();
    setAuthPromptOpen(false);
    onNavigate('/login', { returnUrl });
  }, [buildBookingReturnUrl, onNavigate]);

  const goToRegisterForBooking = useCallback(() => {
    const returnUrl = buildBookingReturnUrl();
    setAuthPromptOpen(false);
    onNavigate('/register', { returnUrl });
  }, [buildBookingReturnUrl, onNavigate]);

  const openScheduleModal = useCallback(
    (doctor: PublicDoctor) => {
      setScheduleModalDoctor(doctor);
      setLoadingSchedule(true);
      setDoctorSchedules([]);
      onFetchSchedules(doctor.doctorId)
        .then((schedules) => {
          setDoctorSchedules(schedules ?? []);
        })
        .catch(() => {
          setDoctorSchedules([]);
        })
        .finally(() => {
          setLoadingSchedule(false);
        });
    },
    [onFetchSchedules],
  );

  const closeScheduleModal = useCallback(() => {
    setScheduleModalDoctor(null);
    setDoctorSchedules([]);
  }, []);

  return (
    <div className="public-home">
      <Navbar
        isBn={isBn}
        theme={theme}
        activeSection={activeSection}
        scrolled={scrolled}
        isLoggedIn={isLoggedIn}
        isStaffUser={isStaffUser}
        username={username}
        userInitial={userInitial}
        userRoleLabel={userRoleLabel}
        onSetLang={onSetLang}
        onToggleTheme={onToggleTheme}
        onScrollTo={scrollTo}
        onNavigate={onNavigate}
        onLogout={onLogout}
        onBookAppointment={() => initiateAppointmentBooking()}
      />

      {/* ================= HERO SECTION (5-Banner Slideshow + Quick Actions & Search) ================= */}
      <section id="hero" className="hero-section">
        <HeroSlideshow isBn={isBn} onSelectSection={scrollTo} />

        <QuickActionsAndSearch
          isBn={isBn}
          isLoggedIn={isLoggedIn}
          departments={departments}
          doctorsCount={doctors.length}
          labTestsCount={labTests.length}
          selectedDeptId={selectedDeptId}
          doctorSearch={doctorSearch}
          onSelectDept={setSelectedDeptId}
          onSearchChange={setDoctorSearch}
          onBookAppointment={() => initiateAppointmentBooking()}
          onScrollTo={scrollTo}
          onNavigate={onNavigate}
        />
      </section>

      <AboutSection
        isBn={isBn}
        onBookAppointment={() => initiateAppointmentBooking()}
        onScrollTo={scrollTo}
      />

      <DepartmentsSection
        isBn={isBn}
        departments={departments}
        onSelectDepartment={filterDoctorsByDepartment}
      />

      <DoctorsSection
        isBn={isBn}
        departments={departments}
        doctors={doctors}
        selectedDeptId={selectedDeptId}
        doctorSearch={doctorSearch}
        onSelectDept={setSelectedDeptId}
        onSearchChange={setDoctorSearch}
        onOpenSchedule={openScheduleModal}
        onBookDoctor={(doc) => initiateAppointmentBooking(doc)}
        resolveDoctorAvatar={resolveDoctorAvatar}
        resolveDoctorFallback={resolveDoctorFallback}
      />

      <LabTestsSection isBn={isBn} labTests={labTests} />

      <ServicesSection isBn={isBn} />

      <GallerySection isBn={isBn} onSelectGalleryItem={setActiveGalleryItem} />

      <HealthTipsSection isBn={isBn} onSelectHealthTip={setActiveHealthTip} />

      <FooterSection
        isBn={isBn}
        isLoggedIn={isLoggedIn}
        departments={departments}
        onScrollTo={scrollTo}
        onSelectDepartment={filterDoctorsByDepartment}
        onBookAppointment={() => initiateAppointmentBooking()}
        onNavigate={onNavigate}
      />

      <HomeModals
        isBn={isBn}
        authPromptOpen={authPromptOpen}
        authPromptDoctor={authPromptDoctor}
        scheduleModalDoctor={scheduleModalDoctor}
        doctorSchedules={doctorSchedules}
        loadingSchedule={loadingSchedule}
        activeGalleryItem={activeGalleryItem}
        activeHealthTip={activeHealthTip}
        onCloseAuthPrompt={() => setAuthPromptOpen(false)}
        onGoToLoginForBooking={goToLoginForBooking}
        onGoToRegisterForBooking={goToRegisterForBooking}
        onCloseScheduleModal={closeScheduleModal}
        onBookFromScheduleModal={(doc) => {
          closeScheduleModal();
          initiateAppointmentBooking(doc);
        }}
        onCloseGalleryModal={() => setActiveGalleryItem(null)}
        onCloseHealthTipModal={() => setActiveHealthTip(null)}
        onBookFromHealthTipModal={() => {
          setActiveHealthTip(null);
          initiateAppointmentBooking();
        }}
        resolveDoctorAvatar={resolveDoctorAvatar}
        resolveDoctorFallback={resolveDoctorFallback}
      />
    </div>
  );
};
