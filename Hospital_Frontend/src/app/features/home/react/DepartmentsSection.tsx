import React from 'react';
import { getDeptIcon, PublicDepartment } from './types';

export interface DepartmentsSectionProps {
  isBn: boolean;
  departments: PublicDepartment[];
  onSelectDepartment: (deptId: number) => void;
}

export const DepartmentsSection: React.FC<DepartmentsSectionProps> = ({
  isBn,
  departments,
  onSelectDepartment,
}) => {
  return (
    <section id="departments" className="home-section">
      <div className="container">
        <div className="text-center max-w-700 mx-auto mb-5">
          <span className="section-eyebrow">
            <i className="bi bi-diagram-3-fill me-1" aria-hidden="true"></i>
            {isBn ? 'চিকিৎসা বিভাগসমূহ (Departments)' : 'Centers of Clinical Excellence'}
          </span>
          <h2 className="section-heading mt-2">
            {isBn
              ? 'আমাদের বিশেষায়িত চিকিৎসা বিভাগসমূহ'
              : 'Our Specialized Medical Departments'}
          </h2>
          <p className="text-muted-2 mb-0">
            {isBn
              ? 'যেকোনো বিভাগে ক্লিক করে সেই বিভাগের বিশেষজ্ঞ চিকিৎসকদের তালিকা ও চেম্বার সময়সূচি দেখুন'
              : 'Select any department below to browse its specialist consultants and book an appointment'}
          </p>
        </div>

        <div className="row g-4">
          {departments.map((dep) => (
            <div key={dep.departmentId} className="col-sm-6 col-lg-4 col-xl-3">
              <div
                className="dept-card h-100"
                role="button"
                tabIndex={0}
                onClick={() => onSelectDepartment(dep.departmentId)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectDepartment(dep.departmentId);
                  }
                }}
              >
                <div className="d-flex align-items-center justify-content-between mb-3">
                  <div className="dept-icon-box">
                    <i className={`bi ${getDeptIcon(dep.departmentName)}`} aria-hidden="true"></i>
                  </div>
                  {dep.floorNumber !== undefined && dep.floorNumber !== null && (
                    <span className="badge bg-primary-subtle text-primary rounded-pill">
                      {isBn ? `ফ্লোর #${dep.floorNumber}` : `Floor ${dep.floorNumber}`}
                    </span>
                  )}
                </div>
                <h5 className="fw-bold mb-2">{dep.departmentName}</h5>
                <p className="small text-muted-2 mb-3 flex-grow-1">
                  {dep.description ||
                    (isBn
                      ? 'অভিজ্ঞ বিশেষজ্ঞ চিকিৎসক ও আধুনিক চিকিৎসা সুবিধা।'
                      : 'Comprehensive consultation, diagnostics, and specialized treatment.')}
                </p>
                <div className="dept-footer d-flex align-items-center justify-content-between pt-2 border-top">
                  <span className="small fw-semibold text-primary">
                    {isBn ? 'চিকিৎসক দেখুন' : 'View Doctors'}
                  </span>
                  <i
                    className="bi bi-arrow-right-circle-fill text-primary"
                    aria-hidden="true"
                  ></i>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
