import React from 'react';

export interface ServicesSectionProps {
  isBn: boolean;
}

export const ServicesSection: React.FC<ServicesSectionProps> = ({ isBn }) => {
  return (
    <section id="services" className="home-section bg-surface">
      <div className="container">
        <div className="text-center max-w-700 mx-auto mb-5">
          <span className="section-eyebrow">
            <i className="bi bi-heart-pulse-fill me-1" aria-hidden="true"></i>
            {isBn ? 'আমাদের সেবাসমূহ (Our Services)' : '24/7 Hospital & Diagnostic Services'}
          </span>
          <h2 className="section-heading mt-2">
            {isBn
              ? 'এক ছাদের নিচে সম্পূর্ণ আধুনিক স্বাস্থ্যসেবা'
              : 'Comprehensive Care Under One Roof'}
          </h2>
          <p className="text-muted-2 mb-0">
            {isBn
              ? 'বহিঃবিভাগ, আন্তঃবিভাগ, জরুরি সেবা এবং অত্যাধুনিক ডায়াগনস্টিক সুবিধাসমূহ'
              : 'From routine outpatient checkups to critical care and automated diagnostics'}
          </p>
        </div>

        <div className="row g-4">
          <div className="col-md-6 col-lg-3">
            <div className="service-feature-card h-100">
              <div className="svc-icon bg-danger-subtle text-danger">
                <i className="bi bi-truck-front-fill" aria-hidden="true"></i>
              </div>
              <h5>{isBn ? '২৪/৭ জরুরি ও ট্রমা বিভাগ' : '24/7 Emergency & Trauma'}</h5>
              <p className="small text-muted-2 mb-0">
                {isBn
                  ? 'সপ্তাহে ৭ দিন ২৪ ঘণ্টা অভিজ্ঞ ইমার্জেন্সি মেডিকেল অফিসার ও কার্ডিয়াক অ্যাম্বুলেন্স সেবা।'
                  : 'Round-the-clock emergency physicians, resuscitation unit, and life-support ambulance service.'}
              </p>
            </div>
          </div>

          <div className="col-md-6 col-lg-3">
            <div className="service-feature-card h-100">
              <div className="svc-icon bg-primary-subtle text-primary">
                <i className="bi bi-clipboard2-pulse-fill" aria-hidden="true"></i>
              </div>
              <h5>{isBn ? 'ডিজিটাল ল্যাব ও ইমেজিং' : 'Digital Pathology & Imaging'}</h5>
              <p className="small text-muted-2 mb-0">
                {isBn
                  ? 'অটোমেটেড বায়োকেমিস্ট্রি, হরমোন, সেরোলজি, ডিজিটাল এক্স-রে, ইসিজি ও ৪ডি আল্ট্রাসনোগ্রাফি।'
                  : 'Automated hematology, biochemistry, hormone assay, digital X-Ray, ECG, and 4D ultrasound.'}
              </p>
            </div>
          </div>

          <div className="col-md-6 col-lg-3">
            <div className="service-feature-card h-100">
              <div className="svc-icon bg-success-subtle text-success">
                <i className="bi bi-heart-pulse" aria-hidden="true"></i>
              </div>
              <h5>{isBn ? 'আধুনিক ওটি, আইসিইউ ও এনআইসিইউ' : 'Modular OT, ICU & NICU'}</h5>
              <p className="small text-muted-2 mb-0">
                {isBn
                  ? 'জটিল সার্জারি, ল্যাপারোস্কোপিক অপারেশন এবং মুমূর্ষু রোগীদের নিবিড় পরিচর্যা কেন্দ্র।'
                  : 'Sterile modular operation theaters, laparoscopic surgery, and intensive care monitoring.'}
              </p>
            </div>
          </div>

          <div className="col-md-6 col-lg-3">
            <div className="service-feature-card h-100">
              <div className="svc-icon bg-info-subtle text-info">
                <i className="bi bi-capsule-pill" aria-hidden="true"></i>
              </div>
              <h5>{isBn ? '২৪ ঘণ্টা মডেল ফার্মেসি ও কেবিন' : '24/7 Pharmacy & Deluxe Cabins'}</h5>
              <p className="small text-muted-2 mb-0">
                {isBn
                  ? 'সঠিক তাপমাত্রায় সংরক্ষিত মানসম্মত ওষুধ এবং শীতাতপ নিয়ন্ত্রিত ডিলাক্স কেবিন ও জেনারেল ওয়ার্ড।'
                  : 'In-house model pharmacy with authentic medicines, plus AC/Non-AC private cabins and wards.'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
