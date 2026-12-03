import React, { useMemo, useState } from 'react';
import { GALLERY_ITEMS, GalleryItem } from './types';

export interface GallerySectionProps {
  isBn: boolean;
  onSelectGalleryItem: (item: GalleryItem) => void;
}

export const GallerySection: React.FC<GallerySectionProps> = ({ isBn, onSelectGalleryItem }) => {
  const [selectedCat, setSelectedCat] = useState<string>('all');

  const filteredGallery = useMemo(
    () =>
      selectedCat === 'all'
        ? GALLERY_ITEMS
        : GALLERY_ITEMS.filter((g) => g.category === selectedCat),
    [selectedCat],
  );

  const handleImgFallback = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (!img.src.endsWith('/images/auth-hero.png')) {
      img.src = '/images/auth-hero.png';
    }
  };

  return (
    <section id="gallery" className="home-section">
      <div className="container">
        <div className="d-flex flex-wrap align-items-end justify-content-between gap-3 mb-4">
          <div>
            <span className="section-eyebrow">
              <i className="bi bi-images me-1" aria-hidden="true"></i>
              {isBn ? 'ফটো গ্যালারি (Photo Gallery)' : 'Hospital Infrastructure & Facilities'}
            </span>
            <h2 className="section-heading mt-2 mb-0">
              {isBn
                ? 'আমাদের হাসপাতাল ও আধুনিক চিকিৎসা প্রযুক্তির একাংশ'
                : 'Explore Our Modern Medical Campus'}
            </h2>
          </div>

          <div className="dept-pills-bar">
            <button
              type="button"
              className={`dept-pill${selectedCat === 'all' ? ' active' : ''}`}
              onClick={() => setSelectedCat('all')}
            >
              {isBn ? 'সব ছবি' : 'All Photos'}
            </button>
            <button
              type="button"
              className={`dept-pill${selectedCat === 'campus' ? ' active' : ''}`}
              onClick={() => setSelectedCat('campus')}
            >
              {isBn ? 'রিসেপশন ও ক্যাম্পাস' : 'Campus'}
            </button>
            <button
              type="button"
              className={`dept-pill${selectedCat === 'lab' ? ' active' : ''}`}
              onClick={() => setSelectedCat('lab')}
            >
              {isBn ? 'ল্যাব ও ডায়াগনস্টিক' : 'Lab & Imaging'}
            </button>
            <button
              type="button"
              className={`dept-pill${selectedCat === 'ot' ? ' active' : ''}`}
              onClick={() => setSelectedCat('ot')}
            >
              {isBn ? 'ওটি ও আইসিইউ' : 'OT & ICU'}
            </button>
            <button
              type="button"
              className={`dept-pill${selectedCat === 'ward' ? ' active' : ''}`}
              onClick={() => setSelectedCat('ward')}
            >
              {isBn ? 'কেবিন ও ওয়ার্ড' : 'Cabins & Wards'}
            </button>
          </div>
        </div>

        <div className="row g-4">
          {filteredGallery.map((item) => (
            <div key={item.id} className="col-md-6 col-lg-4">
              <div
                className="gallery-card"
                role="button"
                tabIndex={0}
                onClick={() => onSelectGalleryItem(item)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectGalleryItem(item);
                  }
                }}
              >
                <img
                  src={item.imageUrl}
                  onError={handleImgFallback}
                  alt={isBn ? item.titleBn : item.titleEn}
                  className="gallery-img"
                />
                <div className="gallery-overlay">
                  <span className="badge bg-primary mb-2 align-self-start">
                    {isBn ? item.badgeBn : item.badgeEn}
                  </span>
                  <h5 className="text-white fw-bold mb-1">
                    {isBn ? item.titleBn : item.titleEn}
                  </h5>
                  <p className="text-white-75 small mb-0">{isBn ? item.descBn : item.descEn}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
