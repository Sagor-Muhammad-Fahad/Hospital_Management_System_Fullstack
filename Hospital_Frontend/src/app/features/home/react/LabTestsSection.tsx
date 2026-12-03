import React, { useMemo, useState } from 'react';
import { formatCurrencyBdt, PublicLabTest } from './types';

export interface LabTestsSectionProps {
  isBn: boolean;
  labTests: PublicLabTest[];
}

export const LabTestsSection: React.FC<LabTestsSectionProps> = ({ isBn, labTests }) => {
  const [selectedLabCategory, setSelectedLabCategory] = useState('All');
  const [labSearch, setLabSearch] = useState('');
  const [showAllLabTests, setShowAllLabTests] = useState(false);

  const labCategories = useMemo(() => {
    const set = new Set<string>();
    for (const t of labTests) {
      if (t.category) set.add(t.category);
    }
    return ['All', ...Array.from(set)];
  }, [labTests]);

  const filteredLabTests = useMemo(() => {
    const q = labSearch.trim().toLowerCase();
    return labTests.filter((t) => {
      if (selectedLabCategory !== 'All' && t.category !== selectedLabCategory) return false;
      if (!q) return true;
      return (
        t.testName.toLowerCase().includes(q) ||
        t.testCode.toLowerCase().includes(q) ||
        (t.category ?? '').toLowerCase().includes(q) ||
        (t.sampleType ?? '').toLowerCase().includes(q)
      );
    });
  }, [labTests, selectedLabCategory, labSearch]);

  const visibleLabTests = useMemo(
    () => (showAllLabTests ? filteredLabTests : filteredLabTests.slice(0, 10)),
    [filteredLabTests, showAllLabTests],
  );

  return (
    <section id="lab-tests" className="home-section">
      <div className="container">
        <div className="row align-items-end justify-content-between g-3 mb-4">
          <div className="col-lg-7">
            <span className="section-eyebrow">
              <i className="bi bi-eyedropper me-1" aria-hidden="true"></i>
              {isBn
                ? 'ল্যাব টেস্ট মূল্য তালিকা (Lab Test Prices)'
                : 'Diagnostic & Pathology Price Catalog'}
            </span>
            <h2 className="section-heading mt-2 mb-1">
              {isBn
                ? 'ল্যাবরেটরি ও ডায়াগনস্টিক পরীক্ষার মূল্য তালিকা'
                : 'Transparent Lab Test & Diagnostic Pricing'}
            </h2>
            <p className="text-muted-2 mb-0">
              {isBn
                ? 'আমাদের অত্যাধুনিক ল্যাবরেটরিতে পরিচালিত প্যাথলজি, বায়োকেমিস্ট্রি ও ইমেজিং পরীক্ষার নির্ধারিত মূল্য ও রিপোর্ট ডেলিভারি সময় দেখুন'
                : 'Search our diagnostic test catalog to check official test rates, required sample types, and report delivery times'}
            </p>
          </div>

          <div className="col-lg-5">
            <div className="doctor-search-box ms-lg-auto">
              <i className="bi bi-search" aria-hidden="true"></i>
              <input
                type="text"
                className="form-control"
                value={labSearch}
                onChange={(e) => setLabSearch(e.target.value)}
                placeholder={
                  isBn
                    ? 'টেস্টের নাম বা কোড লিখুন (যেমন: CBC, Lipid, X-Ray)...'
                    : 'Search test name or code (e.g. CBC, HbA1c, Lipid)...'
                }
                aria-label={
                  isBn
                    ? 'টেস্টের নাম বা কোড লিখুন'
                    : 'Search test name or code'
                }
              />
              {labSearch && (
                <button
                  type="button"
                  className="clear-btn"
                  onClick={() => setLabSearch('')}
                  aria-label={isBn ? 'সার্চ মুছুন' : 'Clear search'}
                >
                  <i className="bi bi-x-lg" aria-hidden="true"></i>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="dept-pills-bar mb-4">
          {labCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`dept-pill${selectedLabCategory === cat ? ' active' : ''}`}
              onClick={() => setSelectedLabCategory(cat)}
            >
              {cat === 'All'
                ? isBn
                  ? `সকল ক্যাটাগরি (${labTests.length})`
                  : `All Categories (${labTests.length})`
                : cat}
            </button>
          ))}
        </div>

        {/* Lab Tests Table Card */}
        <div className="card hms-card overflow-hidden">
          <div className="table-responsive">
            <table className="table table-hms align-middle mb-0">
              <thead>
                <tr>
                  <th>{isBn ? 'টেস্ট কোড' : 'Test Code'}</th>
                  <th>{isBn ? 'পরীক্ষার নাম (Test Name)' : 'Diagnostic Test Name'}</th>
                  <th>{isBn ? 'ক্যাটাগরি' : 'Category'}</th>
                  <th>{isBn ? 'স্যাম্পল (নমুনা)' : 'Sample Type'}</th>
                  <th>{isBn ? 'রিপোর্ট ডেলিভারি' : 'Report Delivery'}</th>
                  <th className="text-end">{isBn ? 'নির্ধারিত মূল্য' : 'Official Price'}</th>
                </tr>
              </thead>
              <tbody>
                {visibleLabTests.length > 0 ? (
                  visibleLabTests.map((test) => (
                    <tr key={test.labTestId}>
                      <td>
                        <span className="font-monospace fw-semibold text-primary">
                          {test.testCode}
                        </span>
                      </td>
                      <td>
                        <div className="fw-semibold">{test.testName}</div>
                      </td>
                      <td>
                        <span className="badge bg-info-subtle text-info rounded-pill">
                          {test.category}
                        </span>
                      </td>
                      <td className="text-muted-2 small">
                        <i className="bi bi-droplet me-1" aria-hidden="true"></i>
                        {test.sampleType || 'Blood / Standard'}
                      </td>
                      <td className="text-muted-2 small">
                        <i className="bi bi-clock me-1" aria-hidden="true"></i>
                        {(test as any).turnaroundTimeHours || test.turnaroundHours || 6} {isBn ? 'ঘণ্টা' : 'Hours'}
                      </td>
                      <td className="text-end">
                        <span className="fw-bold text-success fs-6">
                          ৳{formatCurrencyBdt(test.price)}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="text-center py-4 text-muted-2">
                      {isBn ? 'কোনো ল্যাব টেস্ট পাওয়া যায়নি' : 'No matching lab tests found'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {filteredLabTests.length > 10 && (
            <div className="card-footer bg-transparent text-center py-3">
              <button
                type="button"
                className="btn btn-outline-primary btn-sm rounded-pill px-4"
                onClick={() => setShowAllLabTests((v) => !v)}
              >
                {!showAllLabTests ? (
                  <>
                    <i className="bi bi-chevron-down me-1" aria-hidden="true"></i>
                    {isBn
                      ? `সকল ল্যাব টেস্টের মূল্য দেখুন (${filteredLabTests.length}টি)`
                      : `View All ${filteredLabTests.length} Lab Tests`}
                  </>
                ) : (
                  <>
                    <i className="bi bi-chevron-up me-1" aria-hidden="true"></i>
                    {isBn ? 'সংক্ষিপ্ত তালিকা দেখুন' : 'Show Compact List'}
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
