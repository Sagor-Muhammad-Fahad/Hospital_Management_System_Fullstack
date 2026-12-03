import React from 'react';

export interface AboutSectionProps {
  isBn: boolean;
  onBookAppointment: () => void;
  onScrollTo: (sectionId: string) => void;
}

export const AboutSection: React.FC<AboutSectionProps> = ({
  isBn,
  onBookAppointment,
  onScrollTo,
}) => {
  const handleImgFallback = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (!img.src.endsWith('/images/auth-hero.png')) {
      img.src = '/images/auth-hero.png';
    }
  };

  return (
    <section id="about" className="home-section bg-surface">
      <div className="container">
        <div className="row align-items-center gy-4 gx-3 gx-lg-4">
          <div className="col-lg-6">
            <div className="about-collage">
              <div className="row g-3">
                <div className="col-7">
                  <img
                    src="https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?auto=format&fit=crop&w=800&q=80"
                    onError={handleImgFallback}
                    alt="IsDBCare Hospital Building"
                    className="img-fluid rounded-4 shadow-sm h-100 object-fit-cover"
                  />
                </div>
                <div className="col-5 d-flex flex-column gap-3">
                  <img
                    src="https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=600&q=80"
                    onError={handleImgFallback}
                    alt="IsDBCare Diagnostic Lab Equipment"
                    className="img-fluid rounded-4 shadow-sm"
                  />
                  <div className="experience-tile rounded-4 p-3 text-white text-center">
                    <div className="display-6 fw-bold">16+</div>
                    <div className="small">
                      {isBn ? 'বছরের বিশ্বস্ত চিকিৎসা সেবা' : 'Years of Trusted Care'}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="col-lg-6">
            <span className="section-eyebrow">
              <i className="bi bi-hospital me-1" aria-hidden="true"></i>
              {isBn ? 'আমাদের কথা (About Us)' : 'About IsDBCare Hospital'}
            </span>
            <h2 className="section-heading mt-2 mb-3">
              {isBn
                ? 'আধুনিক চিকিৎসা প্রযুক্তি ও মানবিক সেবার এক অনন্য সমন্বয়'
                : 'Committed to Accessible, Accurate & Compassionate Healthcare'}
            </h2>
            <p className="text-muted-2 mb-4">
              {isBn
                ? 'আইএসডিবি কেয়ার জেনারেল হাসপাতাল এন্ড ডায়াগনস্টিক সেন্টার ২০০৯ সাল থেকে অত্যন্ত সুনাম ও দক্ষতার সাথে সর্বস্তরের মানুষের জন্য মানসম্মত স্বাস্থ্যসেবা নিশ্চিত করে আসছে। আমাদের রয়েছে দেশের শীর্ষস্থানীয় সরকারি ও বেসরকারি মেডিকেল কলেজের প্রফেসর, সহযোগী অধ্যাপক ও বিশেষজ্ঞ সার্জনদের সমন্বয়ে গঠিত মেডিকেল টিম এবং বিশ্বমানের অটোমেটেড ডায়াগনস্টিক ল্যাব।'
                : 'Inspired by leading community & general hospitals in Bangladesh, IsDBCare General Hospital & Diagnostic Center combines senior professors and specialist physicians with modern diagnostic accuracy, transparent pricing, and 24/7 emergency readiness.'}
            </p>

            <div className="row g-3 mb-4">
              <div className="col-sm-6">
                <div className="about-check-item">
                  <i className="bi bi-check-circle-fill text-success" aria-hidden="true"></i>
                  <div>
                    <div className="fw-semibold">
                      {isBn ? 'বিশেষজ্ঞ প্রফেসর ও কনসালট্যান্ট' : 'Senior Specialist Consultants'}
                    </div>
                    <div className="small text-muted-2">
                      {isBn
                        ? 'প্রতিটি বিভাগে বিএমডিসি সনদপ্রাপ্ত বিশেষজ্ঞ ডাক্তার'
                        : 'BMDC certified professors & specialists across all units'}
                    </div>
                  </div>
                </div>
              </div>
              <div className="col-sm-6">
                <div className="about-check-item">
                  <i className="bi bi-check-circle-fill text-success" aria-hidden="true"></i>
                  <div>
                    <div className="fw-semibold">
                      {isBn ? 'অত্যাধুনিক ডায়াগনস্টিক ল্যাব' : 'Automated Diagnostic Center'}
                    </div>
                    <div className="small text-muted-2">
                      {isBn
                        ? 'দ্রুত ও নির্ভুল প্যাথলজি, বায়োকেমিস্ট্রি ও ইমেজিং রিপোর্ট'
                        : 'High-precision pathology, biochemistry & digital imaging'}
                    </div>
                  </div>
                </div>
              </div>
              <div className="col-sm-6">
                <div className="about-check-item">
                  <i className="bi bi-check-circle-fill text-success" aria-hidden="true"></i>
                  <div>
                    <div className="fw-semibold">
                      {isBn ? '২৪/৭ জরুরি বিভাগ ও আইসিইউ' : '24/7 Emergency, OT & ICU'}
                    </div>
                    <div className="small text-muted-2">
                      {isBn
                        ? 'সপ্তাহে ৭ দিন ২৪ ঘণ্টা জরুরি চিকিৎসা ও অ্যাম্বুলেন্স'
                        : 'Round-the-clock critical care, modular OT & ambulance'}
                    </div>
                  </div>
                </div>
              </div>
              <div className="col-sm-6">
                <div className="about-check-item">
                  <i className="bi bi-check-circle-fill text-success" aria-hidden="true"></i>
                  <div>
                    <div className="fw-semibold">
                      {isBn ? 'সহজ অনলাইন সিরিয়াল ও টোকেন' : 'Online Serial & Token System'}
                    </div>
                    <div className="small text-muted-2">
                      {isBn
                        ? 'লগইন বা রেজিস্টার করে ঘরে বসেই ডাক্তারের সিরিয়াল নিন'
                        : 'Register & book instant doctor tokens from home'}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="d-flex flex-wrap gap-3">
              <button
                type="button"
                className="btn btn-gradient rounded-pill px-4"
                onClick={onBookAppointment}
              >
                <i className="bi bi-calendar2-check me-2" aria-hidden="true"></i>
                {isBn ? 'সিরিয়াল বুক করুন' : 'Book Serial Online'}
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary rounded-pill px-4"
                onClick={() => onScrollTo('lab-tests')}
              >
                <i className="bi bi-card-list me-2" aria-hidden="true"></i>
                {isBn ? 'ল্যাব টেস্টের মূল্য দেখুন' : 'View Lab Test Prices'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
