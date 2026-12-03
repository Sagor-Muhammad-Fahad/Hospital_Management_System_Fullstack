import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
  ViewEncapsulation,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import { catchError, firstValueFrom, forkJoin, of } from 'rxjs';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { I18nService } from '../../core/services/i18n.service';
import { ThemeService } from '../../core/services/theme.service';
import { DoctorsService, getDoctorFallbackAvatar } from '../doctors/doctors.service';
import { createReactHomeRoot, ReactHomeInstance } from './react/mountReactHome';
import {
  HomeBridgeProps,
  PublicDepartment,
  PublicDoctor,
  PublicLabTest,
  PublicSchedule,
} from './react/types';

export type { PublicDepartment, PublicDoctor, PublicLabTest, PublicSchedule };

const STAFF_ROLES = [
  'Admin',
  'Doctor',
  'Receptionist',
  'Nurse',
  'Pharmacist',
  'LabTechnician',
  'Accountant',
] as const;

@Component({
  selector: 'app-home',
  template: `<div #reactRoot></div>`,
  styleUrl: './home.scss',
  encapsulation: ViewEncapsulation.None,
})
export class Home implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('reactRoot', { static: true })
  private readonly reactRootEl!: ElementRef<HTMLElement>;

  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly doctorsSvc = inject(DoctorsService);
  readonly auth = inject(AuthService);
  readonly i18n = inject(I18nService);
  readonly theme = inject(ThemeService);

  private reactInstance: ReactHomeInstance | null = null;

  readonly loadingData = signal(true);
  readonly departments = signal<PublicDepartment[]>([]);
  readonly doctors = signal<PublicDoctor[]>([]);
  readonly labTests = signal<PublicLabTest[]>([]);

  readonly isStaffUser = computed(() => this.auth.hasRole(...STAFF_ROLES));
  readonly userInitial = computed(() => (this.auth.user()?.username ?? 'U').charAt(0).toUpperCase());
  readonly userRoleLabel = computed(() => {
    const role = this.auth.user()?.roles?.[0] ?? 'User';
    return this.i18n.t('roles.' + role);
  });

  constructor() {
    effect(() => {
      // Track reactive signals and re-render React tree when any of them change
      this.i18n.lang();
      this.theme.mode();
      this.auth.user();
      this.auth.isLoggedIn();
      this.departments();
      this.doctors();
      this.labTests();
      this.loadingData();
      this.doctorsSvc.imageVersion();
      this.renderReactHome();
    });
  }

  ngOnInit(): void {
    this.loadPublicHospitalData();
  }

  ngAfterViewInit(): void {
    this.reactInstance = createReactHomeRoot(this.reactRootEl.nativeElement);
    this.renderReactHome();
  }

  ngOnDestroy(): void {
    document.body.style.overflow = '';
    if (this.reactInstance) {
      this.reactInstance.unmount();
      this.reactInstance = null;
    }
  }

  private loadPublicHospitalData(): void {
    this.loadingData.set(true);
    forkJoin({
      departments: this.api.get<PublicDepartment[]>('department').pipe(catchError(() => of([]))),
      doctors: this.api.get<PublicDoctor[]>('doctor').pipe(catchError(() => of([]))),
      labTests: this.api.get<PublicLabTest[]>('lab/tests').pipe(catchError(() => of([]))),
    }).subscribe(({ departments, doctors, labTests }) => {
      this.departments.set(departments ?? []);
      this.doctors.set(doctors ?? []);
      this.labTests.set(labTests ?? []);
      this.loadingData.set(false);
    });
  }

  private renderReactHome(): void {
    if (!this.reactInstance) return;

    const props: HomeBridgeProps = {
      lang: this.i18n.lang(),
      theme: this.theme.mode(),
      isLoggedIn: this.auth.isLoggedIn(),
      isStaffUser: this.isStaffUser(),
      username: this.auth.user()?.username ?? '',
      userEmail: this.auth.user()?.email ?? '',
      userInitial: this.userInitial(),
      userRoleLabel: this.userRoleLabel(),
      departments: this.departments(),
      doctors: this.doctors(),
      labTests: this.labTests(),
      loadingData: this.loadingData(),
      onSetLang: (lang) => this.i18n.setLang(lang),
      onToggleTheme: () => this.theme.toggle(),
      onNavigate: (url, queryParams) => {
        if (queryParams && Object.keys(queryParams).length > 0) {
          this.router.navigate([url], { queryParams });
        } else {
          this.router.navigateByUrl(url);
        }
      },
      onLogout: () => this.auth.logout(),
      onFetchSchedules: (doctorId) =>
        firstValueFrom(
          this.api.get<PublicSchedule[]>(`doctor/${doctorId}/schedules`).pipe(catchError(() => of([]))),
        ),
      resolveDoctorAvatar: (doc) => this.doctorsSvc.avatarFor(doc),
      resolveDoctorFallback: (gender) => getDoctorFallbackAvatar(gender),
    };

    this.reactInstance.render(props);
  }
}
