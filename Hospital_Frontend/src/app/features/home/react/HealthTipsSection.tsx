import React from 'react';
import { HEALTH_TIPS, HealthTipItem } from './types';

export interface HealthTipsSectionProps {
  isBn: boolean;
  onSelectHealthTip: (tip: HealthTipItem) => void;
}

export const HealthTipsSection: React.FC<HealthTipsSectionProps> = ({
  isBn,
  onSelectHealthTip,
}) => {
  return (
    <section id="health-tips" className="home-section bg-surface">
      <div className="container">
        <div className="text-center max-w-700 mx-auto mb-5">
          <span className="section-eyebrow">
            <i className="bi bi-journal-medical me-1" aria-hidden="true"></i>
            {isBn
              ? 'স্বাস্থ্য টিপস ও পরামর্শ (Health Tips)'
              : 'Specialist Health Tips & Wellness Guide'}
          </span>
          <h2 className="section-heading mt-2">
            {isBn
              ? 'সুস্থ ও সুন্দর জীবনের জন্য বিশেষজ্ঞ চিকিৎসকদের পরামর্শ'
              : 'Preventive Health Advice from Our Consultants'}
          </h2>
        </div>

        <div className="row g-4">
          {HEALTH_TIPS.map((tip) => (
            <div key={tip.id} className="col-md-6 col-xl-3">
              <div className="health-tip-card h-100 d-flex flex-column">
                <div className="d-flex align-items-center justify-content-between mb-3">
                  <span
                    className={`badge rounded-pill bg-${tip.color}-subtle text-${tip.color}`}
                  >
                    {isBn ? tip.categoryBn : tip.categoryEn}
                  </span>
                  <i
                    className={`bi fs-4 ${tip.icon} text-${tip.color}`}
                    aria-hidden="true"
                  ></i>
                </div>
                <h5 className="fw-bold mb-2">{isBn ? tip.titleBn : tip.titleEn}</h5>
                <p className="small text-muted-2 mb-3 flex-grow-1">
                  {isBn ? tip.summaryBn : tip.summaryEn}
                </p>
                <div className="d-flex align-items-center justify-content-between pt-3 border-top mt-auto">
                  <span className="small text-muted-2">
                    {isBn ? tip.authorBn : tip.authorEn}
                  </span>
                  <button
                    type="button"
                    className="btn btn-link btn-sm p-0 fw-semibold"
                    onClick={() => onSelectHealthTip(tip)}
                  >
                    {isBn ? 'বিস্তারিত পড়ুন' : 'Read Guide'}{' '}
                    <i className="bi bi-arrow-right" aria-hidden="true"></i>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
