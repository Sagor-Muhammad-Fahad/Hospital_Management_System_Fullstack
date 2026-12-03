/**
 * Comprehensive English -> Bangla phrase & pattern translator for HMS_BD.
 * Covers all static UI labels, headers, buttons, table columns, placeholders,
 * modals, badges, and dynamic runtime strings across all modules.
 */

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBanglaDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}

export const EN_TO_BN_EXACT: Record<string, string> = {
  // ── Navigation & Layout ──
  'Dashboard': 'ড্যাশবোর্ড',
  'Patients': 'রোগীসমূহ',
  'Doctors': 'ডাক্তারবৃন্দ',
  'Departments': 'বিভাগসমূহ',
  'Online Report': 'অনলাইন রিপোর্ট',
  'Online Lab Reports': 'অনলাইন ল্যাব রিপোর্ট',
  'Appointments': 'অ্যাপয়েন্টমেন্ট',
  'Medical Records': 'মেডিকেল রেকর্ড',
  'Pharmacy': 'ফার্মেসি',
  'Pharmacy — Medicines': 'ফার্মেসি — ঔষধের তালিকা',
  'Prescriptions': 'প্রেসক্রিপশনসমূহ',
  'Laboratory': 'ল্যাবরেটরি',
  'Laboratory Test Catalog': 'ল্যাবরেটরি টেস্ট ক্যাটালগ',
  'Laboratory Orders': 'ল্যাবরেটরি অর্ডারসমূহ',
  'Wards & Rooms': 'ওয়ার্ড ও কক্ষ',
  'Wards, Beds & Admissions': 'ওয়ার্ড, বেড ও ভর্তি',
  'Bed Management': 'বেড ব্যবস্থাপনা',
  'Inpatient Admissions': 'রোগী ভর্তি ব্যবস্থাপনা',
  'Billing & Invoices': 'বিলিং ও ইনভয়েস',
  'Notifications': 'বিজ্ঞপ্তিসমূহ',
  'Users & Roles': 'ব্যবহারকারী ও ভূমিকা',
  'User Management': 'ব্যবহারকারী ব্যবস্থাপনা',
  'Audit Logs': 'অডিট লগ',
  'My Profile': 'আমার প্রোফাইল',
  'Hospital Management': 'হাসপাতাল ব্যবস্থাপনা',
  'IsDBCare Hospital': 'আইএসডিবি কেয়ার হাসপাতাল',
  'ISDBCARE GENERAL HOSPITAL': 'আইএসডিবি কেয়ার জেনারেল হাসপাতাল',
  'Welcome to IsDBCare Hospital Portal': 'আইএসডিবি কেয়ার হাসপাতাল পোর্টালে স্বাগতম',
  'Clinical': 'ক্লিনিক্যাল',
  'Operations': 'পরিচালনা',
  'Administration': 'প্রশাসন',

  // ── Page Subtitles ──
  'Manage patient records and registrations': 'রোগীর রেকর্ড এবং নিবন্ধন পরিচালনা করুন',
  'Manage hospital doctors, specializations and schedules': 'হাসপাতালের ডাক্তার, বিশেষজ্ঞতা এবং সময়সূচী পরিচালনা করুন',
  'Hospital clinical and administrative departments': 'হাসপাতালের ক্লিনিক্যাল এবং প্রশাসনিক বিভাগসমূহ',
  'Schedule, track, and manage patient appointments': 'রোগীর অ্যাপয়েন্টমেন্ট নির্ধারণ, ট্র্যাক এবং পরিচালনা করুন',
  'Manage medicine catalog, pricing and stock levels': 'ঔষধের তালিকা, মূল্য এবং স্টক পরিচালনা করুন',
  'View and dispense patient prescriptions': 'রোগীর প্রেসক্রিপশন দেখুন এবং ঔষধ বিতরণ করুন',
  'Overview of hospital wards, rooms and bed occupancy': 'হাসপাতালের ওয়ার্ড, কক্ষ এবং বেডের অবস্থার সারসংক্ষেপ',
  'Manage individual beds and availability across rooms': 'কক্ষ অনুযায়ী বেড এবং প্রাপ্যতা পরিচালনা করুন',
  'Manage patient admissions, bed allocations and discharges': 'রোগী ভর্তি, বেড বরাদ্দ এবং ছাড়পত্র পরিচালনা করুন',
  'Comprehensive patient visit histories, vitals, diagnoses, and prescriptions': 'রোগীর ভিজিট ইতিহাস, ভাইটালস, রোগ নির্ণয় এবং প্রেসক্রিপশন',
  'Manage diagnostic test catalog, reference ranges, specimen requirements and test charges': 'ডায়াগনস্টিক টেস্ট ক্যাটালগ, নরমাল রেঞ্জ, নমুনা এবং টেস্ট চার্জ পরিচালনা করুন',
  'Track diagnostic orders, collect samples, and upload laboratory test results': 'ডায়াগনস্টিক অর্ডার ট্র্যাক করুন, নমুনা সংগ্রহ করুন এবং ল্যাব রিপোর্ট আপলোড করুন',
  'Manage patient bills, track payments and revenue': 'রোগীর বিল পরিচালনা করুন, পেমেন্ট এবং আয় ট্র্যাক করুন',
  'View your system notifications': 'আপনার সিস্টেম বিজ্ঞপ্তিসমূহ দেখুন',
  'Manage system users and roles': 'সিস্টেম ব্যবহারকারী এবং ভূমিকা পরিচালনা করুন',
  'System activity and change history': 'সিস্টেম কার্যক্রম এবং পরিবর্তনের ইতিহাস',
  'View and update your account details': 'আপনার অ্যাকাউন্টের তথ্য দেখুন এবং আপডেট করুন',

  // ── Common Buttons & Actions ──
  'Add Patient': 'রোগী যোগ করুন',
  'Add Doctor': 'ডাক্তার যোগ করুন',
  'Add Department': 'বিভাগ যোগ করুন',
  'New Appointment': 'নতুন অ্যাপয়েন্টমেন্ট',
  'Book Appointment': 'অ্যাপয়েন্টমেন্ট বুক করুন',
  'Add Medicine': 'ঔষধ যোগ করুন',
  'Add Stock': 'স্টক যোগ করুন',
  'Add Stock Batch': 'স্টক ব্যাচ যোগ করুন',
  'Add Room': 'কক্ষ যোগ করুন',
  'Add Room / Ward': 'কক্ষ / ওয়ার্ড যোগ করুন',
  'Add Bed': 'বেড যোগ করুন',
  'New Bed': 'নতুন বেড',
  'Admit Patient': 'রোগী ভর্তি করুন',
  'Discharge': 'ছাড়পত্র দিন',
  'Discharge Patient': 'রোগীকে ছাড়পত্র দিন',
  'Confirm Discharge': 'ছাড়পত্র নিশ্চিত করুন',
  'Confirm Allocation': 'বরাদ্দ নিশ্চিত করুন',
  'Allocate Bed to Patient': 'রোগীর জন্য বেড বরাদ্দ করুন',
  'Mark Dispensed': 'বিতরণ সম্পন্ন করুন',
  'New Medical Record': 'নতুন মেডিকেল রেকর্ড',
  'Create Record': 'রেকর্ড তৈরি করুন',
  'Create Medical Record': 'মেডিকেল রেকর্ড তৈরি করুন',
  'Save Medical Record': 'মেডিকেল রেকর্ড সংরক্ষণ করুন',
  'Add Diagnosis': 'রোগ নির্ণয় যোগ করুন',
  'Add Lab Test': 'ল্যাব টেস্ট যোগ করুন',
  'Add New Lab Test': 'নতুন ল্যাব টেস্ট যোগ করুন',
  'Edit Lab Test': 'ল্যাব টেস্ট সম্পাদনা করুন',
  'Update Test': 'টেস্ট আপডেট করুন',
  'Create Test': 'টেস্ট তৈরি করুন',
  'Lab Orders': 'ল্যাব অর্ডারসমূহ',
  'Test Catalog': 'টেস্ট ক্যাটালগ',
  'New Lab Order': 'নতুন ল্যাব অর্ডার',
  'Create Lab Order': 'ল্যাব অর্ডার তৈরি করুন',
  'Create New Lab Order': 'নতুন ল্যাব অর্ডার তৈরি করুন',
  'Place Order': 'অর্ডার সম্পন্ন করুন',
  'Record Lab Result': 'ল্যাব রেজাল্ট সংরক্ষণ করুন',
  'Save Result': 'রেজাল্ট সংরক্ষণ করুন',
  'Collect': 'সংগ্রহ',
  'Collect Sample': 'নমুনা সংগ্রহ করুন',
  'Process': 'প্রক্রিয়াকরণ',
  'Start Processing': 'প্রক্রিয়াকরণ শুরু করুন',
  'Result': 'ফলাফল',
  'Enter Result': 'ফলাফল লিখুন',
  'Create Bill': 'বিল তৈরি করুন',
  'Create New Bill': 'নতুন বিল তৈরি করুন',
  'Create First Bill': 'প্রথম বিল তৈরি করুন',
  'Record Payment': 'পেমেন্ট গ্রহণ করুন',
  'Confirm Payment': 'পেমেন্ট নিশ্চিত করুন',
  'Pay': 'পরিশোধ',
  'Revenue Analytics': 'আয় বিশ্লেষণ',
  'Hide Analytics': 'বিশ্লেষণ লুকান',
  'Add Item': 'আইটেম যোগ করুন',
  'Add Schedule': 'সময়সূচী যোগ করুন',
  'Add Weekly Schedule': 'সাপ্তাহিক সময়সূচী যোগ করুন',
  'Save Schedule': 'সময়সূচী সংরক্ষণ করুন',
  'View Appointments': 'অ্যাপয়েন্টমেন্ট দেখুন',
  'Wards': 'ওয়ার্ডসমূহ',
  'Beds': 'বেডসমূহ',
  'Admissions': 'ভর্তিসমূহ',
  'Medicines': 'ঔষধসমূহ',
  'All Medicines': 'সকল ঔষধ',
  'Low Stock': 'কম স্টক',
  'Expiring Soon': 'শীঘ্রই মেয়াদোত্তীর্ণ',
  'Available Only': 'শুধু উপলব্ধ',
  'Active Only': 'শুধু সক্রিয়',
  'Inactive Only': 'শুধু নিষ্ক্রিয়',
  'All Admissions': 'সকল ভর্তি',
  'Currently Admitted': 'বর্তমানে ভর্তি',
  'Discharged': 'ছাড়পত্র প্রাপ্ত',
  'Save': 'সংরক্ষণ করুন',
  'Save Patient': 'রোগী সংরক্ষণ করুন',
  'Save Doctor': 'ডাক্তার সংরক্ষণ করুন',
  'Save Department': 'বিভাগ সংরক্ষণ করুন',
  'Save Medicine': 'ঔষধ সংরক্ষণ করুন',
  'Save Stock': 'স্টক সংরক্ষণ করুন',
  'Save Room': 'কক্ষ সংরক্ষণ করুন',
  'Save Bed': 'বেড সংরক্ষণ করুন',
  'Save Changes': 'পরিবর্তন সংরক্ষণ করুন',
  'Update Status': 'অবস্থা আপডেট করুন',
  'Cancel': 'বাতিল',
  'Close': 'বন্ধ করুন',
  'Back': 'ফিরে যান',
  'Edit': 'সম্পাদনা',
  'Delete': 'মুছে ফেলুন',
  'View': 'দেখুন',
  'View All': 'সব দেখুন',
  'View Details': 'বিস্তারিত দেখুন',
  'View Full Record': 'সম্পূর্ণ রেকর্ড দেখুন',
  'View Details & Results': 'বিস্তারিত ও ফলাফল দেখুন',
  'Reset': 'রিসেট',
  'Reset Filters': 'ফিল্টার রিসেট করুন',
  'Refresh': 'রিফ্রেশ',
  'Clear': 'মুছুন',
  'Filter': 'ফিল্টার',
  'Search': 'অনুসন্ধান',
  'Actions': 'কার্যক্রম',
  'Action': 'কার্যক্রম',
  'Saving...': 'সংরক্ষণ হচ্ছে...',
  'Creating...': 'তৈরি হচ্ছে...',
  'Processing...': 'প্রক্রিয়াধীন...',

  // ── Table Column Headers & Labels ──
  'Code': 'কোড',
  'Patient': 'রোগী',
  'Patient ID': 'রোগীর আইডি',
  'Patient Info': 'রোগীর তথ্য',
  'Doctor': 'ডাক্তার',
  'Doctor ID': 'ডাক্তারের আইডি',
  'Referring Doctor': 'রেফারকারী ডাক্তার',
  'Department': 'বিভাগ',
  'Department Name': 'বিভাগের নাম',
  'Name (Bangla)': 'নাম (বাংলা)',
  'Department Head': 'বিভাগীয় প্রধান',
  'Specialization': 'বিশেষজ্ঞতা',
  'Qualification': 'শিক্ষাগত যোগ্যতা',
  'Designation': 'পদবী',
  'BMDC No.': 'বিএমডিসি নং',
  'Email is already registered.': 'এই ইমেইলটি ইতিমধ্যে নিবন্ধিত আছে।',
  'Username is already taken.': 'এই ইউজারনেমটি ইতিমধ্যে ব্যবহৃত হয়েছে।',
  'Phone number is already registered.': 'এই ফোন নম্বরটি ইতিমধ্যে নিবন্ধিত আছে।',
  'Username, email, or phone number is already registered.': 'ইউজারনেম, ইমেইল অথবা ফোন নম্বরটি ইতিমধ্যে নিবন্ধিত আছে।',
  'BMDC Reg. No.': 'বিএমডিসি রেজি. নং',
  'BMDC Reg. Number': 'বিএমডিসি রেজি. নম্বর',
  'Experience (Years)': 'অভিজ্ঞতা (বছর)',
  'Years Experience': 'অভিজ্ঞতা (বছর)',
  'Joining Date': 'যোগদানের তারিখ',
  'Govt. Hospital Affiliation': 'সরকারি হাসপাতালের সংযুক্তি',
  'Hospital Affiliation': 'হাসপাতালের সংযুক্তি',
  'Biography / Achievements': 'জীবনী ও অর্জনসমূহ',
  'Biography & Achievements': 'জীবনী ও অর্জনসমূহ',
  'Biography / Chamber Notes': 'জীবনী / চেম্বার নোট',
  'Profile Image': 'প্রোফাইল ছবি',
  'Choose Image': 'ছবি নির্বাচন করুন',
  'Uploading...': 'আপলোড হচ্ছে...',
  'JPG, PNG, WEBP (Max 5 MB)': 'JPG, PNG, WEBP (সর্বোচ্চ ৫ মেগাবাইট)',
  'e.g. A-12345': 'যেমন: A-12345',
  'e.g. Professor & Head': 'যেমন: অধ্যাপক ও বিভাগীয় প্রধান',
  'e.g. MBBS, FCPS, FRCS': 'যেমন: এমবিবিএস, এফসিপিএস, এফআরসিএস',
  'e.g. Clinical Neurology': 'যেমন: ক্লিনিক্যাল নিউরোলজি',
  'e.g. BMU (PG Hospital) / DMCH': 'যেমন: বিএমইউ (পিজি হাসপাতাল) / ঢামেক',
  'Consultation Fee': 'পরামর্শ ফি',
  'Consultation Fee (৳)': 'পরামর্শ ফি (৳)',
  'Follow-up Fee (৳)': 'ফলো-আপ ফি (৳)',
  'Consultation Fees': 'পরামর্শ ফিসমূহ',
  'New Consultation': 'নতুন পরামর্শ',
  'Follow-up': 'ফলো-আপ',
  'Availability': 'প্রাপ্যতা',
  'Available for Appointments': 'অ্যাপয়েন্টমেন্টের জন্য উপলব্ধ',
  'Gender': 'লিঙ্গ',
  'Blood': 'রক্তের গ্রুপ',
  'Blood Group': 'রক্তের গ্রুপ',
  'Phone': 'ফোন নম্বর',
  'Phone Number': 'ফোন নম্বর',
  'Alternate Phone': 'বিকল্প ফোন',
  'Email': 'ইমেইল',
  'Address': 'ঠিকানা',
  'Present Address': 'বর্তমান ঠিকানা',
  'Permanent Address': 'স্থায়ী ঠিকানা',
  'Same as present address': 'বর্তমান ঠিকানার অনুরূপ',
  'Division': 'বিভাগ (অঞ্চল)',
  'District': 'জেলা',
  'Upazila': 'উপজেলা / থানা',
  'Address Line': 'বিস্তারিত ঠিকানা',
  'Registered': 'নিবন্ধনের তারিখ',
  'Status': 'অবস্থা',
  'Token': 'টোকেন',
  'Date & Time': 'তারিখ ও সময়',
  'Appointment Date': 'অ্যাপয়েন্টমেন্টের তারিখ',
  'Appointment Time': 'অ্যাপয়েন্টমেন্টের সময়',
  'Visit Type': 'ভিজিটের ধরন',
  'Type': 'ধরন',
  'First Visit': 'প্রথম ভিজিট',
  'First Visit?': 'প্রথম ভিজিট?',
  'Yes': 'হ্যাঁ',
  'No': 'না',
  'Yes — First Time': 'হ্যাঁ — প্রথমবার',
  'No — Returning Patient': 'না — পুরাতন রোগী',
  'Reason / Chief Complaint': 'কারণ / প্রধান সমস্যা',
  'Chief Complaint': 'প্রধান সমস্যা',
  'Notes': 'নোট',
  'Notes (Optional)': 'নোট (ঐচ্ছিক)',
  'Advice Notes': 'পরামর্শ নোট',
  'Cancellation Reason': 'বাতিলের কারণ',
  'New Status': 'নতুন অবস্থা',
  'Update Appointment Status': 'অ্যাপয়েন্টমেন্টের অবস্থা আপডেট করুন',
  'Edit Patient': 'রোগীর তথ্য সম্পাদনা',
  'Register New Patient': 'নতুন রোগী নিবন্ধন করুন',
  'Edit Doctor': 'ডাক্তারের তথ্য সম্পাদনা',
  'Add New Doctor': 'নতুন ডাক্তার যোগ করুন',
  'Edit Department': 'বিভাগ সম্পাদনা করুন',
  'Edit Medicine': 'ঔষধ সম্পাদনা করুন',
  'Personal Information': 'ব্যক্তিগত তথ্য',
  'Professional Information': 'পেশাগত তথ্য',
  'Weekly Schedule': 'সাপ্তাহিক সময়সূচী',
  'No schedule defined yet.': 'এখনো কোনো সময়সূচী নির্ধারণ করা হয়নি।',
  'Day': 'দিন',
  'Day of Week': 'সপ্তাহের দিন',
  'Start Time': 'শুরুর সময়',
  'End Time': 'শেষের সময়',
  'Max Appts': 'সর্বোচ্চ রোগী',
  'Max Appointments': 'সর্বোচ্চ অ্যাপয়েন্টমেন্ট',
  'Slot (min)': 'স্লট (মিনিট)',
  'Slot Duration (Min)': 'স্লটের সময়কাল (মিনিট)',
  'First Name': 'নামের প্রথম অংশ',
  'Last Name': 'নামের শেষ অংশ',
  'First Name (Bangla)': 'নামের প্রথম অংশ (বাংলা)',
  'Last Name (Bangla)': 'নামের শেষ অংশ (বাংলা)',
  'Date of Birth': 'জন্ম তারিখ',
  'Marital Status': 'বৈবাহিক অবস্থা',
  'Religion': 'ধর্ম',
  'Occupation': 'পেশা',
  'NID Number': 'জাতীয় পরিচয়পত্র (NID) নম্বর',
  'Birth Cert. No.': 'জন্ম নিবন্ধন নম্বর',
  'Contact & Present Address': 'যোগাযোগ ও বর্তমান ঠিকানা',
  'Emergency Contact & Medical Notes': 'জরুরি যোগাযোগ ও মেডিকেল নোট',
  'Emergency Contact': 'জরুরি যোগাযোগ',
  'Emergency Contact Name': 'জরুরি যোগাযোগের নাম',
  'Relation': 'সম্পর্ক',
  'Emergency Phone': 'জরুরি ফোন নম্বর',
  'Guardian': 'অভিভাবক',
  'Guardian Name': 'অভিভাবকের নাম',
  'Guardian Phone': 'অভিভাবকের ফোন',
  'Medical Alerts': 'মেডিকেল সতর্কতা',
  'Known Allergies': 'পরিচিত অ্যালার্জি',
  'Allergies': 'অ্যালার্জি',
  'Chronic Conditions': 'দীর্ঘমেয়াদী রোগসমূহ',
  'Location / Floor': 'অবস্থান / তলা',
  'Contact Extension': 'যোগাযোগ এক্সটেনশন',
  'Description': 'বিবরণ',

  // ── Pharmacy / Medicines ──
  'Medicine': 'ঔষধ',
  'Medicine Name': 'ঔষধের নাম',
  'Medicine Code': 'ঔষধের কোড',
  'Generic Name': 'জেনেরিক নাম',
  'Category': 'ক্যাটাগরি',
  'Manufacturer': 'প্রস্তুতকারক কোম্পানি',
  'Form / Strength': 'ধরন / মাত্রা',
  'Dosage Form': 'ঔষধের ধরন',
  'Strength': 'মাত্রা (Strength)',
  'Unit': 'একক',
  'MRP': 'খুচরা মূল্য (MRP)',
  'MRP (৳)': 'খুচরা মূল্য (৳)',
  'Unit Price': 'একক মূল্য',
  'Purchase Price (৳)': 'ক্রয় মূল্য (৳)',
  'Selling Price (৳)': 'বিক্রয় মূল্য (৳)',
  'Stock': 'স্টক',
  'Reorder Level': 'পুনঃঅর্ডার সীমা',
  'Rx Required': 'প্রেসক্রিপশন আবশ্যক',
  'Requires Prescription (Rx)': 'প্রেসক্রিপশন প্রয়োজন (Rx)',
  'Batch Number': 'ব্যাচ নম্বর',
  'Quantity': 'পরিমাণ',
  'Manufacturing Date': 'উৎপাদনের তারিখ',
  'Expiry Date': 'মেয়াদোত্তীর্ণের তারিখ',
  'Supplier Name': 'সরবরাহকারীর নাম',

  // ── Wards, Beds & Admissions ──
  'Total Rooms': 'মোট কক্ষ',
  'Total Beds': 'মোট বেড',
  'Available Beds': 'খালি বেড',
  'Occupied Beds': 'ব্যবহৃত বেড',
  'Occupancy Rate': 'বেড ব্যবহারের হার',
  'Maintenance': 'রক্ষণাবেক্ষণ',
  'Under Maintenance': 'রক্ষণাবেক্ষণাধীন',
  'Room Number': 'কক্ষ নম্বর',
  'Room / Ward': 'কক্ষ / ওয়ার্ড',
  'Room Type': 'কক্ষের ধরন',
  'Floor': 'তলা',
  'Floor Number': 'তলা নম্বর',
  'Total Beds (Capacity)': 'মোট বেড (ধারণক্ষমতা)',
  'Charge / Day (৳)': 'দৈনিক চার্জ (৳)',
  'Rate / Day': 'দৈনিক ভাড়া',
  'Daily Rate': 'দৈনিক চার্জ',
  'Bed Number': 'বেড নম্বর',
  'Bed Type': 'বেডের ধরন',
  'Bed & Room': 'বেড ও কক্ষ',
  'Admitted On': 'ভর্তির তারিখ',
  'Discharged On': 'ছাড়পত্রের তারিখ',
  'Still Admitted': 'এখনো ভর্তি আছেন',
  'Reason': 'কারণ',
  'Admission Reason': 'ভর্তির কারণ',
  'Discharge Summary / Notes': 'ছাড়পত্রের সারসংক্ষেপ / নোট',
  'Available Bed': 'খালি বেড',

  // ── Medical Records ──
  'Total Records': 'মোট রেকর্ড',
  'Visits Today': 'আজকের ভিজিট',
  'Patients Treated': 'চিকিৎসাপ্রাপ্ত রোগী',
  'Follow-ups Due': 'আসন্ন ফলো-আপ',
  'Record #': 'রেকর্ড নং',
  'Visit Date': 'ভিজিটের তারিখ',
  'Visit Date & Time': 'ভিজিটের তারিখ ও সময়',
  'Follow-up Date': 'ফলো-আপের তারিখ',
  'Vitals Summary': 'ভাইটালস সারসংক্ষেপ',
  'No vitals': 'ভাইটালস নেই',
  'BMI': 'বিএমআই (BMI)',
  'Calculated BMI': 'গণনাকৃত বিএমআই',
  'None': 'নেই',
  'From Date': 'শুরুর তারিখ',
  'To Date': 'শেষের তারিখ',
  'History of Present Illness': 'বর্তমান রোগের ইতিহাস',
  'Patient Vitals & Physical Measurements': 'রোগীর ভাইটালস ও শারীরিক পরিমাপ',
  'Height (cm)': 'উচ্চতা (সে.মি.)',
  'Weight (kg)': 'ওজন (কেজি)',
  'Blood Pressure': 'রক্তচাপ (BP)',
  'Temperature (°C)': 'তাপমাত্রা (°সে.)',
  'Pulse (bpm)': 'হৃদস্পন্দন (bpm)',
  'Respiratory Rate': 'শ্বাসপ্রশ্বাসের হার',
  'SpO2 (%)': 'অক্সিজেন মাত্রা SpO2 (%)',
  'Clinical Examination / Notes': 'ক্লিনিক্যাল পরীক্ষা / নোট',
  'Initial Diagnosis (Optional)': 'প্রাথমিক রোগ নির্ণয় (ঐচ্ছিক)',
  'Diagnosis Name': 'রোগের নাম (Diagnosis)',
  'ICD-10 Code': 'ICD-10 কোড',
  'Diagnosis Notes': 'রোগ নির্ণয় নোট',
  'Normal': 'স্বাভাবিক',
  'Underweight': 'কম ওজন',
  'Overweight': 'অতিরিক্ত ওজন',
  'Obese': 'স্থূলতা',
  'Provisional': 'প্রাথমিক (Provisional)',
  'Primary': 'প্রধান (Primary)',
  'Secondary': 'গৌণ (Secondary)',

  // ── Laboratory ──
  'Total Tests': 'মোট টেস্ট',
  'Active Tests': 'সক্রিয় টেস্ট',
  'Categories': 'ক্যাটাগরিসমূহ',
  'Average Price': 'গড় মূল্য',
  'Test Code': 'টেস্ট কোড',
  'Test Name': 'টেস্টের নাম',
  'Sample Type': 'নমুনার ধরন',
  'Normal Range': 'স্বাভাবিক মাত্রা (Normal Range)',
  'Normal Range Min': 'সর্বনিম্ন স্বাভাবিক মাত্রা',
  'Normal Range Max': 'সর্বোচ্চ স্বাভাবিক মাত্রা',
  'Turnaround': 'রিপোর্টের সময়',
  'Turnaround Time (Hours)': 'রিপোর্ট প্রদানের সময় (ঘণ্টা)',
  'Price': 'মূল্য',
  'Price (৳)': 'মূল্য (৳)',
  'Active (Available for ordering)': 'সক্রিয় (অর্ডারের জন্য উপলব্ধ)',
  'Total Orders': 'মোট অর্ডার',
  'Pending / In Progress': 'অপেক্ষমাণ / প্রক্রিয়াধীন',
  'Completed Orders': 'সম্পন্ন অর্ডার',
  'Unpaid Orders': 'অপরিশোধিত অর্ডার',
  'Order Code': 'অর্ডার কোড',
  'Total / Payment': 'মোট / পেমেন্ট',
  'Select Diagnostic Tests': 'ডায়াগনস্টিক টেস্ট নির্বাচন করুন',
  'Total Order Amount:': 'মোট অর্ডার মূল্য:',
  'Result Value': 'ফলাফলের মান (Result Value)',
  'Result Notes / Observations': 'ফলাফল নোট / পর্যবেক্ষণ',
  'Flag as Abnormal Result': 'অস্বাভাবিক ফলাফল হিসেবে চিহ্নিত করুন',

  // ── Billing & Invoices ──
  'Revenue & Payment Method Analytics': 'আয় এবং পেমেন্ট মাধ্যম বিশ্লেষণ',
  'Live Summary': 'লাইভ সারসংক্ষেপ',
  "Today's Revenue": 'আজকের আয়',
  "This Month's Revenue": 'চলতি মাসের আয়',
  "This Year's Revenue": 'চলতি বছরের আয়',
  'Current month collected': 'চলতি মাসে আদায়কৃত',
  'YTD collected': 'বছরের শুরু থেকে আদায়কৃত',
  'Pending Invoices': 'বকেয়া ইনভয়েস',
  'Collection by Method:': 'পেমেন্ট মাধ্যম অনুযায়ী আদায়:',
  'Total Billed': 'মোট বিলকৃত',
  'Total Collected': 'মোট আদায়কৃত',
  'Received Revenue': 'প্রাপ্ত আয়',
  'Total Outstanding': 'মোট বকেয়া',
  'Paid Bills': 'পরিশোধিত বিল',
  'Fully settled': 'সম্পূর্ণ নিষ্পত্তিকৃত',
  'Bill Code': 'বিল কোড',
  'Bill Date': 'বিলের তারিখ',
  'Bill Type': 'বিলের ধরন',
  'Total Amount': 'মোট পরিমাণ',
  'Total Amount:': 'মোট পরিমাণ:',
  'Paid': 'পরিশোধিত',
  'Unpaid': 'অপরিশোধিত',
  'Partially Paid': 'আংশিক পরিশোধিত',
  'Partial': 'আংশিক',
  'Due': 'বকেয়া',
  'Due Amount:': 'বকেয়া পরিমাণ:',
  'Bill Code:': 'বিল কোড:',
  'Patient:': 'রোগী:',
  'Total:': 'মোট:',
  'Paid:': 'পরিশোধিত:',
  'Payment Code': 'পেমেন্ট কোড',
  'Payment Amount (৳)': 'পেমেন্টের পরিমাণ (৳)',
  'Payment Method': 'পেমেন্ট মাধ্যম',
  'MFS Account Number': 'মোবাইল ব্যাংকিং (MFS) অ্যাকাউন্ট নম্বর',
  'Transaction Reference / ID': 'ট্রানজেকশন রেফারেন্স / আইডি',
  'Bill Items': 'বিলের আইটেমসমূহ',
  'Item Type': 'আইটেমের ধরন',
  'Qty': 'পরিমাণ',
  'Discount Amount (৳)': 'ছাড়ের পরিমাণ (৳)',
  'Discount Reason': 'ছাড়ের কারণ',
  'VAT / Tax Amount (৳)': 'ভ্যাট / ট্যাক্স (৳)',
  'Subtotal:': 'উপমোট:',
  'Discount:': 'ছাড়:',
  'VAT:': 'ভ্যাট:',

  // ── Filter Options & Dropdowns ──
  'All Departments': 'সকল বিভাগ',
  'All Categories': 'সকল ক্যাটাগরি',
  'All Statuses': 'সকল অবস্থা',
  'All Status': 'সকল অবস্থা',
  'All Payments': 'সকল পেমেন্ট',
  'All Rooms': 'সকল কক্ষ',
  'All Doctors': 'সকল ডাক্তার',
  'All Patients': 'সকল রোগী',
  'Select': 'নির্বাচন করুন',
  'Select Patient': 'রোগী নির্বাচন করুন',
  'Select Patient...': 'রোগী নির্বাচন করুন...',
  'Select Doctor': 'ডাক্তার নির্বাচন করুন',
  'Select Department': 'বিভাগ নির্বাচন করুন',
  'Select Medicine': 'ঔষধ নির্বাচন করুন',
  'Select Room': 'কক্ষ নির্বাচন করুন',
  'Select Available Bed': 'খালি বেড নির্বাচন করুন',
  'Select Order Test': 'অর্ডারের টেস্ট নির্বাচন করুন',
  '-- None --': '-- কোনোটিই নয় --',

  // ── Empty States ──
  'No patients found': 'কোনো রোগী পাওয়া যায়নি',
  'Try a different search term or register a new patient.': 'ভিন্ন শব্দ দিয়ে অনুসন্ধান করুন অথবা নতুন রোগী নিবন্ধন করুন।',
  'Try adjusting your search criteria or register a new patient.': 'আপনার অনুসন্ধান পরিবর্তন করুন অথবা নতুন রোগী নিবন্ধন করুন।',
  'Register First Patient': 'প্রথম রোগী নিবন্ধন করুন',
  'Patient not found.': 'রোগী খুঁজে পাওয়া যায়নি।',
  'No doctors found': 'কোনো ডাক্তার পাওয়া যায়নি',
  'Try adjusting your search or filter.': 'আপনার অনুসন্ধান বা ফিল্টার পরিবর্তন করে দেখুন।',
  "Click 'Add Doctor' to register medical staff.": 'নতুন ডাক্তার নিবন্ধন করতে "ডাক্তার যোগ করুন" বাটনে ক্লিক করুন।',
  'Doctor not found.': 'ডাক্তার খুঁজে পাওয়া যায়নি।',
  'No departments found': 'কোনো বিভাগ পাওয়া যায়নি',
  'Add the first department to get started.': 'শুরু করতে প্রথম বিভাগটি যোগ করুন।',
  'No appointments found': 'কোনো অ্যাপয়েন্টমেন্ট পাওয়া যায়নি',
  'No appointments match the current filter.': 'বর্তমান ফিল্টারে কোনো অ্যাপয়েন্টমেন্ট পাওয়া যায়নি।',
  'No medicines found': 'কোনো ঔষধ পাওয়া যায়নি',
  'No medicines match the current filter.': 'বর্তমান ফিল্টারে কোনো ঔষধ পাওয়া যায়নি।',
  'No pending prescriptions': 'কোনো অপেক্ষমাণ প্রেসক্রিপশন নেই',
  'All prescriptions have been dispensed.': 'সকল প্রেসক্রিপশন বিতরণ করা হয়েছে।',
  'No rooms found': 'কোনো কক্ষ পাওয়া যায়নি',
  'Add wards and rooms to manage hospital beds.': 'হাসপাতালের বেড পরিচালনার জন্য ওয়ার্ড এবং কক্ষ যোগ করুন।',
  'No beds found': 'কোনো বেড পাওয়া যায়নি',
  'No beds match the selected filter.': 'নির্বাচিত ফিল্টারে কোনো বেড পাওয়া যায়নি।',
  'No admissions found': 'কোনো ভর্তির তথ্য পাওয়া যায়নি',
  'No admissions match the current filter.': 'বর্তমান ফিল্টারে কোনো ভর্তির তথ্য পাওয়া যায়নি।',
  'No Medical Records Found': 'কোনো মেডিকেল রেকর্ড পাওয়া যায়নি',
  'No medical records match your selected filters. Create a new record or adjust search parameters.': 'আপনার নির্বাচিত ফিল্টারে কোনো মেডিকেল রেকর্ড পাওয়া যায়নি। নতুন রেকর্ড তৈরি করুন বা ফিল্টার পরিবর্তন করুন।',
  'No Lab Tests Found': 'কোনো ল্যাব টেস্ট পাওয়া যায়নি',
  'Try adjusting your search or category filter, or add a new diagnostic test.': 'আপনার অনুসন্ধান বা ক্যাটাগরি ফিল্টার পরিবর্তন করুন অথবা নতুন টেস্ট যোগ করুন।',
  'No Lab Orders Found': 'কোনো ল্যাব অর্ডার পাওয়া যায়নি',
  'No laboratory orders match your search criteria.': 'আপনার অনুসন্ধান অনুযায়ী কোনো ল্যাব অর্ডার পাওয়া যায়নি।',
  'No Bills Found': 'কোনো বিল পাওয়া যায়নি',
  'No billing records match your search or filter criteria.': 'আপনার অনুসন্ধান বা ফিল্টার অনুযায়ী কোনো বিল পাওয়া যায়নি।',
  'No notifications': 'কোনো বিজ্ঞপ্তি নেই',
  "You're all caught up!": 'আপনি সব বিজ্ঞপ্তি দেখেছেন!',
  'No users found': 'কোনো ব্যবহারকারী পাওয়া যায়নি',
  'No users match your search.': 'আপনার অনুসন্ধান অনুযায়ী কোনো ব্যবহারকারী পাওয়া যায়নি।',
  'No logs found': 'কোনো লগ পাওয়া যায়নি',
  'No audit logs match your filters.': 'আপনার ফিল্টার অনুযায়ী কোনো অডিট লগ পাওয়া যায়নি।',

  // ── Additional Labels & Buttons ──
  'Patient Name': 'রোগীর নাম',
  'Gender & Age': 'লিঙ্গ ও বয়স',
  'Profile & Schedule': 'প্রোফাইল ও সময়সূচী',
  'Specialist': 'বিশেষজ্ঞ',
  'Doctor Code': 'ডাক্তার কোড',
  'Refresh List': 'তালিকা রিফ্রেশ করুন',
  'Mark All Read': 'সব পঠিত হিসেবে চিহ্নিত করুন',
  'Mark Read': 'পঠিত হিসেবে চিহ্নিত করুন',
  'All': 'সব',
  'All Roles': 'সকল ভূমিকা',
  'User': 'ব্যবহারকারী',
  'Roles': 'ভূমিকাসমূহ',
  'Last Login': 'সর্বশেষ লগইন',
  'Deactivate': 'নিষ্ক্রিয় করুন',
  'Activate': 'সক্রিয় করুন',
  'Manage Roles': 'ভূমিকা পরিচালনা করুন',
  'Toggle roles for this user:': 'এই ব্যবহারকারীর ভূমিকা পরিবর্তন করুন:',
  'Done': 'সম্পন্ন',
  'Time': 'সময়',
  'Entity': 'এনটিটি (Entity)',
  'Entity ID': 'এনটিটি আইডি',
  'IP Address': 'আইপি ঠিকানা',
  'Filter by action...': 'অ্যাকশন দিয়ে ফিল্টার করুন...',
  'Filter by entity...': 'এনটিটি দিয়ে ফিল্টার করুন...',
  'Filter by user...': 'ব্যবহারকারী দিয়ে ফিল্টার করুন...',
  'Search users...': 'ব্যবহারকারী খুঁজুন...',
  'Not set': 'নির্ধারিত নয়',
  'Active Account': 'সক্রিয় অ্যাকাউন্ট',
  'Edit Profile': 'প্রোফাইল সম্পাদনা করুন',
  'Preferred Language': 'পছন্দের ভাষা',
  'Change Password': 'পাসওয়ার্ড পরিবর্তন করুন',
  'Current Password': 'বর্তমান পাসওয়ার্ড',
  'New Password': 'নতুন পাসওয়ার্ড',
  'Confirm New Password': 'নতুন পাসওয়ার্ড নিশ্চিত করুন',
  'Security': 'নিরাপত্তা',
  'Admin': 'অ্যাডমিন',
  'Nurse': 'নার্স',
  'Receptionist': 'রিসেপশনিস্ট',
  'Pharmacist': 'ফার্মাসিস্ট',
  'LabTechnician': 'ল্যাব টেকনিশিয়ান',
  'Accountant': 'হিসাবরক্ষক',

  // ── Search Placeholders ──
  'Search by name, code, phone, NID...': 'নাম, কোড, ফোন বা এনআইডি দিয়ে খুঁজুন...',
  'Search by name, specialization, BMDC...': 'নাম, বিশেষজ্ঞতা বা বিএমডিসি দিয়ে খুঁজুন...',
  'Search departments...': 'বিভাগ অনুসন্ধান করুন...',
  'Search patient, doctor, code...': 'রোগী, ডাক্তার বা কোড দিয়ে খুঁজুন...',
  'Search medicine name, generic, manufacturer...': 'ঔষধের নাম, জেনেরিক বা প্রস্তুতকারক দিয়ে খুঁজুন...',
  'Search prescription code, notes...': 'প্রেসক্রিপশন কোড বা নোট দিয়ে খুঁজুন...',
  'Search bed number, room...': 'বেড নম্বর বা কক্ষ দিয়ে খুঁজুন...',
  'Search patient, bed, room, reason...': 'রোগী, বেড, কক্ষ বা কারণ দিয়ে খুঁজুন...',
  'Search patient, complaint, notes...': 'রোগী, সমস্যা বা নোট দিয়ে খুঁজুন...',
  'Search by test name, code, sample...': 'টেস্টের নাম, কোড বা নমুনা দিয়ে খুঁজুন...',
  'Search order code, patient, doctor...': 'অর্ডার কোড, রোগী বা ডাক্তার দিয়ে খুঁজুন...',
  'Search tests catalog...': 'টেস্ট ক্যাটালগ খুঁজুন...',
  'Search bill code, patient, phone...': 'বিল কোড, রোগী বা ফোন দিয়ে খুঁজুন...',

  // ── Statuses & Enums ──
  'Active': 'সক্রিয়',
  'Inactive': 'নিষ্ক্রিয়',
  'Available': 'উপলব্ধ',
  'Unavailable': 'অনুপলব্ধ',
  'Occupied': 'ব্যবহৃত',
  'Reserved': 'সংরক্ষিত',
  'Admitted': 'ভর্তি',
  'Transferred': 'স্থানান্তরিত',
  'Scheduled': 'নির্ধারিত',
  'Confirmed': 'নিশ্চিত',
  'InProgress': 'চলমান',
  'In Progress': 'চলমান',
  'Completed': 'সম্পন্ন',
  'Cancelled': 'বাতিল',
  'NoShow': 'অনুপস্থিত',
  'No Show': 'অনুপস্থিত',
  'Ordered': 'অর্ডারকৃত',
  'SampleCollected': 'নমুনা সংগৃহীত',
  'Sample Collected': 'নমুনা সংগৃহীত',
  'Dispensed': 'বিতরণকৃত',
  'Pending': 'অপেক্ষমাণ',
  'Consultation': 'পরামর্শ',
  'FollowUp': 'ফলো-আপ',
  'Emergency': 'জরুরি',
  'RoutineCheckup': 'রুটিন চেকআপ',
  'Routine Checkup': 'রুটিন চেকআপ',
  'Male': 'পুরুষ',
  'Female': 'মহিলা',
  'Other': 'অন্যান্য',
  'Single': 'অবিবাহিত',
  'Married': 'বিবাহিত',
  'Widowed': 'বিধবা / বিপত্নীক',
  'Divorced': 'তালাকপ্রাপ্ত',
  'Islam': 'ইসলাম',
  'Hinduism': 'হিন্দু',
  'Buddhism': 'বৌদ্ধ',
  'Christianity': 'খ্রিস্টান',
  'Dhaka': 'ঢাকা',
  'Chittagong': 'চট্টগ্রাম',
  'Rajshahi': 'রাজশাহী',
  'Khulna': 'খুলনা',
  'Barisal': 'বরিশাল',
  'Sylhet': 'সিলেট',
  'Rangpur': 'রংপুর',
  'Mymensingh': 'ময়মনসিংহ',
  'Sunday': 'রবিবার',
  'Monday': 'সোমবার',
  'Tuesday': 'মঙ্গলবার',
  'Wednesday': 'বুধবার',
  'Thursday': 'বৃহস্পতিবার',
  'Friday': 'শুক্রবার',
  'Saturday': 'শনিবার',

  // ── Room & Bed Types ──
  'GeneralWard': 'সাধারণ ওয়ার্ড',
  'General Ward': 'সাধারণ ওয়ার্ড',
  'SemiPrivate': 'সেমি-প্রাইভেট কেবিন',
  'Semi-Private': 'সেমি-প্রাইভেট কেবিন',
  'PrivateCabin': 'প্রাইভেট কেবিন',
  'Private Cabin': 'প্রাইভেট কেবিন',
  'Cabin': 'কেবিন',
  'VIPCabin': 'ভিআইপি কেবিন',
  'VIP Cabin': 'ভিআইপি কেবিন',
  'ICU': 'আইসিইউ (ICU)',
  'CCU': 'সিসিইউ (CCU)',
  'NICU': 'এনআইসিইউ (NICU)',
  'HDU': 'এইচডিইউ (HDU)',
  'OperationTheater': 'অপারেশন থিয়েটার (OT)',
  'OperationTheatre': 'অপারেশন থিয়েটার (OT)',
  'Operation Theater': 'অপারেশন থিয়েটার (OT)',
  'General': 'সাধারণ',
  'Electric': 'ইলেকট্রিক',
  'Pediatric': 'শিশু (Pediatric)',
  'Maternity': 'মাতৃত্বকালীন (Maternity)',
  'Standard': 'স্ট্যান্ডার্ড',

  // ── Dosage Forms & Medicine Categories ──
  'Tablet': 'ট্যাবলেট',
  'Capsule': 'ক্যাপসুল',
  'Syrup': 'সিরাপ',
  'Injection': 'ইনজেকশন',
  'Ointment': 'মলম (Ointment)',
  'Drops': 'ড্রপস',
  'Inhaler': 'ইনহেলার',
  'Suspension': 'সাসপেনশন',
  'Cream': 'ক্রিম',
  'Suppository': 'সাপোজিটরি',
  'pcs': 'পিস',
  'strip': 'স্ট্রিপ',
  'box': 'বক্স',
  'bottle': 'বোতল',
  'vial': 'ভায়াল',
  'ampoule': 'অ্যাম্পুল',
  'tube': 'টিউব',
  'Antibiotics': 'অ্যান্টিবায়োটিক',
  'Analgesics & Antipyretics': 'ব্যথানাশক ও জ্বরের ঔষধ',
  'Cardiovascular': 'হৃদরোগের ঔষধ',
  'Gastrointestinal': 'গ্যাস্ট্রোইনটেস্টাইনাল (গ্যাস্ট্রিক)',
  'Antidiabetic': 'ডায়াবেটিসের ঔষধ',
  'Respiratory & Asthma': 'শ্বাসতন্ত্র ও অ্যাজমা',
  'Vitamins & Supplements': 'ভিটামিন ও সাপ্লিমেন্ট',
  'Neurological': 'স্নায়ুরোগের ঔষধ',
  'Pediatric Care': 'শিশুদের ঔষধ',
  'Emergency & ICU Drugs': 'জরুরি ও আইসিইউ ঔষধ',

  // ── Payment Methods & Bill Types ──
  'Cash': 'নগদ (Cash)',
  'bKash': 'বিকাশ (bKash)',
  'Nagad': 'নগদ (Nagad)',
  'Rocket': 'রকেট (Rocket)',
  'Card': 'কার্ড (Card)',
  'BankTransfer': 'ব্যাংক ট্রান্সফার',
  'Bank Transfer': 'ব্যাংক ট্রান্সফার',
  'Insurance': 'বীমা (Insurance)',
  'Appointment': 'অ্যাপয়েন্টমেন্ট',
  'LabTest': 'ল্যাব টেস্ট',
  'Lab Test': 'ল্যাব টেস্ট',
  'BedCharge': 'বেড চার্জ',
  'Bed Charge': 'বেড চার্জ',
  'Inpatient': 'ভর্তি রোগী (Inpatient)',
  'Procedure': 'প্রসিডিউর / অপারেশন',
  'Surgery': 'সার্জারি',

  // ── Lab Categories & Sample Types ──
  'Hematology': 'হেমাটোলজি (রক্ত পরীক্ষা)',
  'Biochemistry': 'বায়োকেমিস্ট্রি',
  'Microbiology': 'মাইক্রোবায়োলজি',
  'Immunology': 'ইমিউনোলজি',
  'Pathology': 'প্যাথলজি',
  'Radiology': 'রেডিওলজি ও ইমেজিং',
  'Serology': 'সেরোলজি',
  'Molecular Biology': 'মলিকুলার বায়োলজি',
  'Hormone & Endocrinology': 'হরমোন ও এন্ডোক্রাইনোলজি',
  'Cardiac Markers': 'কার্ডিয়াক মার্কার',
  'Serum': 'সিরাম (Serum)',
  'Plasma': 'প্লাজমা (Plasma)',
  'Urine': 'প্রস্রাব (Urine)',
  'Stool': 'মল (Stool)',
  'Swab': 'সোয়াব (Swab)',
  'Sputum': 'কফ (Sputum)',
  'CSF': 'সিএসএফ (CSF)',
  'Tissue': 'টিস্যু (Tissue)',

  // ── Seeded Hospital Departments & Descriptions ──
  'General Medicine': 'জেনারেল মেডিসিন বিভাগ',
  'Cardiology': 'হৃদরোগ বিভাগ (কার্ডিওলজি)',
  'Cardiology & Vascular Center': 'হৃদরোগ ও ভাস্কুলার সেন্টার',
  'Neurology': 'স্নায়ুরোগ বিভাগ (নিউরোলজি)',
  'Neurology & Stroke Unit': 'নিউরোলজি ও স্ট্রোক ইউনিট',
  'Orthopedics': 'অর্থোপেডিকস ও ট্রমা বিভাগ',
  'Orthopedics & Trauma': 'অর্থোপেডিকস ও ট্রমা বিভাগ',
  'Pediatrics': 'শিশুরোগ বিভাগ (পেডিয়াট্রিক্স)',
  'Pediatrics & Neonatology': 'শিশুরোগ ও নিওনেটোলজি বিভাগ',
  'Gynecology & Obstetrics': 'গাইনী ও প্রসূতি বিভাগ',
  'Internal Medicine': 'মেডিসিন বিভাগ (ইন্টারনাল মেডিসিন)',
  'General & Laparoscopic Surgery': 'জেনারেল ও ল্যাপারোস্কোপিক সার্জারি',
  'General Surgery': 'জেনারেল সার্জারি বিভাগ',
  'Colorectal & General Surgery': 'কলোরেক্টাল ও জেনারেল সার্জারি বিভাগ',
  'ENT & Head-Neck Surgery': 'নাক, কান ও গলা (ইএনটি) বিভাগ',
  'ENT (Otorhinolaryngology)': 'নাক, কান ও গলা (ইএনটি) বিভাগ',
  'Ophthalmology': 'চক্ষুরোগ বিভাগ (অফথালমোলজি)',
  'Dermatology & Venereology': 'চর্ম ও যৌনরোগ বিভাগ',
  'Dermatology': 'চর্মরোগ বিভাগ',
  'Burn & Plastic Surgery': 'বার্ন ও প্লাস্টিক সার্জারি বিভাগ',
  'Cardiac & Vascular Surgery': 'কার্ডিয়াক ও ভাস্কুলার সার্জারি বিভাগ',
  'Hepatology & Gastroenterology': 'হেপাটোলজি ও গ্যাস্ট্রোএন্টারোলজি বিভাগ',
  'Nephrology & Dialysis': 'কিডনি রোগ ও ডায়ালাইসিস বিভাগ',
  'Nephrology': 'কিডনি রোগ বিভাগ (নেফ্রোলজি)',
  'Oncology & Radiotherapy': 'ক্যান্সার ও রেডিওথেরাপি বিভাগ',
  'Oncology': 'ক্যান্সার বিভাগ (অনকোলজি)',
  'Gastroenterology & Hepatology': 'গ্যাস্ট্রোএন্টারোলজি ও লিভার বিভাগ',
  'Gastroenterology': 'গ্যাস্ট্রোএন্টারোলজি বিভাগ',
  'Urology': 'ইউরোলজি বিভাগ',
  'Emergency & Critical Care': 'জরুরি ও ক্রিটিক্যাল কেয়ার বিভাগ',
  'Emergency Medicine': 'জরুরি চিকিৎসা বিভাগ',
  'Internal Medicine & Outpatient Care': 'ইন্টারনাল মেডিসিন ও বহির্বিভাগীয় সেবা',
  'Heart & Cardiovascular Care': 'হৃদরোগ ও কার্ডিওভাস্কুলার চিকিৎসা সেবা',
  'Bone, Joint & Trauma Surgery': 'হাড়, জয়েন্ট ও ট্রমা সার্জারি',
  'Child Health & Neonatology': 'শিশু স্বাস্থ্য ও নবজাতক পরিচর্যা',
  'Women Health & Maternity Care': 'নারী স্বাস্থ্য ও মাতৃত্বকালীন সেবা',
  'Brain & Nervous System Disorders': 'মস্তিষ্ক ও স্নায়ুতন্ত্রের রোগ চিকিৎসা',
  'Ear, Nose, Throat, Cochlear Implant & Head-Neck Surgery': 'নাক, কান, গলা, ককলিয়ার ইমপ্ল্যান্ট ও হেড-নেক সার্জারি',
  'Liver, Biliary, Pancreas & Digestive Diseases Center': 'লিভার, পিত্তথলি, অগ্ন্যাশয় ও পরিপাকতন্ত্র রোগ কেন্দ্র',
  'Laparoscopic, Colorectal & Gastrointestinal Surgery': 'ল্যাপারোস্কোপিক, কলোরেক্টাল ও পরিপাকতন্ত্র সার্জারি',
  'Clinical Dermatology, Allergy & Laser Skin Care': 'চর্মরোগ, অ্যালার্জি ও লেজার স্কিন কেয়ার',
  'Reconstructive, Aesthetic & Burn Intensive Care Unit': 'রিকনস্ট্রাকটিভ, অ্যাস্থেটিক ও বার্ন ইনটেনসিভ কেয়ার ইউনিট',
  'CABG, Valve Replacement & Minimally Invasive Heart Surgery': 'বাইপাস সার্জারি (CABG), ভালভ প্রতিস্থাপন ও হার্ট সার্জারি',

  // ── Doctor Designations, Specializations & Affiliations ──
  'Emeritus Professor & Chief Consultant': 'ইমেরিটাস অধ্যাপক ও প্রধান পরামর্শক',
  'Professor & Senior ENT Consultant': 'অধ্যাপক ও সিনিয়র ইএনটি পরামর্শক',
  'Professor & Chief Neurologist': 'অধ্যাপক ও প্রধান নিউরোলজিস্ট',
  'Professor & Pioneer Colorectal Surgeon': 'অধ্যাপক ও পথিকৃৎ কলোরেক্টাল সার্জন',
  'Professor & Head of Interventional Hepatology': 'অধ্যাপক ও ইন্টারভেনশনাল হেপাটোলজি প্রধান',
  'Chief Coordinator & Senior Consultant': 'প্রধান সমন্বয়ক ও সিনিয়র পরামর্শক',
  'Professor & Chief Dermatologist': 'অধ্যাপক ও প্রধান চর্মরোগ বিশেষজ্ঞ',
  'Chief Consultant Cardiologist': 'প্রধান পরামর্শক কার্ডিওলজিস্ট',
  'Chief Cardiac Surgeon': 'প্রধান কার্ডিয়াক সার্জন',
  'Professor & Chairman of Neonatology': 'অধ্যাপক ও নিওনেটোলজি বিভাগের চেয়ারম্যান',
  'Professor & Head of Obs & Gynae': 'অধ্যাপক ও গাইনী বিভাগের প্রধান',
  'Chief Orthopedic & Joint Replacement Surgeon': 'প্রধান অর্থোপেডিক ও জয়েন্ট প্রতিস্থাপন সার্জন',
  'Professor of Pediatric Neuroscience': 'পেডিয়াট্রিক নিউরোসায়েন্সের অধ্যাপক',
  'Senior Consultant Obstetrician & Gynecologist': 'সিনিয়র পরামর্শক প্রসূতি ও গাইনী বিশেষজ্ঞ',
  'Otolaryngology (ENT) & Head-Neck Surgery': 'নাক, কান, গলা (ইএনটি) ও হেড-নেক সার্জারি',
  'Clinical Neurology, Stroke & Epilepsy': 'ক্লিনিক্যাল নিউরোলজি, স্ট্রোক ও মৃগীরোগ',
  'Obstetrics, Gynecology & Maternal Health': 'প্রসূতি, গাইনী ও মাতৃস্বাস্থ্য',
  'Colorectal, Laparoscopic & GI Surgery': 'কলোরেক্টাল, ল্যাপারোস্কোপিক ও জিআই সার্জারি',
  'Hepatology, Liver Cirrhosis & Endoscopy': 'হেপাটোলজি, লিভার সিরোসিস ও এন্ডোস্কোপি',
  'Burn, Reconstructive & Plastic Surgery': 'বার্ন, রিকনস্ট্রাকটিভ ও প্লাস্টিক সার্জারি',
  'Clinical Dermatology, Allergy & Venereology': 'ক্লিনিক্যাল ডার্মাটোলজি, অ্যালার্জি ও যৌনরোগ',
  'Interventional Cardiology & Coronary Angioplasty': 'ইন্টারভেনশনাল কার্ডিওলজি ও করোনারি এনজিওপ্লাস্টি',
  'Beating Heart CABG & Valve Replacement Surgery': 'বিটিং হার্ট বাইপাস ও ভালভ প্রতিস্থাপন সার্জারি',
  'Pediatrics, Neonatology & Child Development': 'শিশুরোগ, নিওনেটোলজি ও শিশু বিকাশ',
  'High-Risk Pregnancy, Infertility & Laparoscopic Gynae Surgery': 'ঝুঁকিপূর্ণ গর্ভধারণ, বন্ধ্যাত্ব ও ল্যাপারোস্কোপিক গাইনী সার্জারি',
  'Total Hip & Knee Replacement, Spine & Trauma Surgery': 'হিপ ও হাঁটু প্রতিস্থাপন, স্পাইন ও ট্রমা সার্জারি',
  'Pediatric Neurology, Autism & Child Development': 'শিশু নিউরোলজি, অটিজম ও শিশু বিকাশ',
  'Maternal-Fetal Medicine & Gynecological Oncology': 'মাতৃ-ভ্রূণ মেডিসিন ও গাইনী অনকোলজি',
  'Bangabandhu Sheikh Mujib Medical University (BSMMU)': 'বঙ্গবন্ধু শেখ মুজিব মেডিকেল বিশ্ববিদ্যালয় (বিএসএমএমইউ)',
  'National Institute of Neurosciences & Hospital (NINS)': 'ন্যাশনাল ইনস্টিটিউট অব নিউরোসায়েন্সেস ও হাসপাতাল (নিনস)',
  'Dhaka Medical College Hospital (DMCH)': 'ঢাকা মেডিকেল কলেজ হাসপাতাল (ঢামেক)',
  'National Institute of Burn and Plastic Surgery': 'জাতীয় বার্ন ও প্লাস্টিক সার্জারি ইনস্টিটিউট',
  'Holy Family Red Crescent Medical College Hospital': 'হলি ফ্যামিলি রেড ক্রিসেন্ট মেডিকেল কলেজ হাসপাতাল',
  'National Institute of Cardiovascular Diseases (NICVD)': 'জাতীয় হৃদরোগ ইনস্টিটিউট ও হাসপাতাল (এনআইসিভিডি)',
  'National Heart Foundation Hospital & Research Institute': 'ন্যাশনাল হার্ট ফাউন্ডেশন হাসপাতাল অ্যান্ড রিসার্চ ইনস্টিটিউট',
  'Sir Salimullah Medical College & Mitford Hospital': 'স্যার সলিমুল্লাহ মেডিকেল কলেজ ও মিটফোর্ড হাসপাতাল',
  'Bangladesh Shishu Hospital & Institute': 'বাংলাদেশ শিশু হাসপাতাল ও ইনস্টিটিউট',

  // ── Seeded Medicines, Generics & Manufacturers ──
  'Napa Extend 665mg': 'নাপা এক্সটেন্ড ৬৬৫ মি.গ্রা.',
  'Sergel 20mg': 'লোসেকটিল / সার্জেল ২০ মি.গ্রা.',
  'Maxpro 20mg': 'ম্যাক্সপ্রো ২০ মি.গ্রা.',
  'Monas 10mg': 'মোনাস ১০ মি.গ্রা.',
  'Azithrocin 500mg': 'এজিথ্রোসিন ৫০০ মি.গ্রা.',
  'Cef-3 200mg': 'সেফ-৩ ২০০ মি.গ্রা.',
  'Bizoran 5/20mg': 'বিজোরান ৫/২০ মি.গ্রা.',
  'Comet 500mg': 'কমেট ৫০০ মি.গ্রা.',
  'Fexo 120mg': 'ফেক্সো ১২০ মি.গ্রা.',
  'Coralcal-D': 'কোরালক্যাল-ডি',
  'Pantonix 20mg': 'প্যানটোনিক্স ২০ মি.গ্রা.',
  'Alatrol 10mg': 'অ্যালাট্রল ১০ মি.গ্রা.',
  'Tori 90mg': 'টরি ৯০ মি.গ্রা.',
  'Losart 50mg': 'লোসার্ট ৫০ মি.গ্রা.',
  'Bextram Gold': 'বেক্সট্রাম গোল্ড',
  'Paracetamol Sustained Release': 'প্যারাসিটামল সাসটেইনড রিলিজ',
  'Esomeprazole Magnesium Trihydrate': 'ইসোমিপ্রাজল ম্যাগনেসিয়াম ট্রাইহাইড্রেট',
  'Esomeprazole': 'ইসোমিপ্রাজল',
  'Montelukast Sodium': 'মন্টিলুকাস্ট সোডিয়াম',
  'Azithromycin Dihydrate': 'এজিথ্রোমাইসিন ডাইহাইড্রেট',
  'Cefixime Trihydrate': 'সেফিক্সিম ট্রাইহাইড্রেট',
  'Amlodipine + Olmesartan Medoxomil': 'অ্যামলোডিপিন + অলমেসারটান',
  'Metformin Hydrochloride': 'মেটফরমিন হাইড্রোক্লোরাইড',
  'Fexofenadine Hydrochloride': 'ফেক্সোফেনাডিন হাইড্রোক্লোরাইড',
  'Calcium Carbonate (Coral) + Vitamin D3': 'ক্যালসিয়াম কার্বনেট (কোরাল) + ভিটামিন ডি৩',
  'Pantoprazole Sodium': 'প্যানটোপ্রাজল সোডিয়াম',
  'Cetirizine Dihydrochloride': 'সেটিরিজিন ডাইহাইড্রোক্লোরাইড',
  'Etoricoxib': 'ইটোরিকক্সিব',
  'Losartan Potassium': 'লোসারটান পটাশিয়াম',
  'Multivitamin & Multiminerals A-Z': 'মাল্টিভিটামিন ও মাল্টিমিনারেলস এ-জেড',
  'Beximco Pharmaceuticals Ltd.': 'বেক্সিমকো ফার্মাসিউটিক্যালস লিমিটেড',
  'Healthcare Pharmaceuticals Ltd.': 'হেলথকেয়ার ফার্মাসিউটিক্যালস লিমিটেড',
  'Renata Limited': 'রেনাটা লিমিটেড',
  'ACME Laboratories Ltd.': 'একমি ল্যাবরেটরিজ লিমিটেড',
  'Square Pharmaceuticals PLC': 'স্কয়ার ফার্মাসিউটিক্যালস পিএলসি',
  'Radiant Pharmaceuticals Ltd.': 'রেডিয়েন্ট ফার্মাসিউটিক্যালস লিমিটেড',
  'Incepta Pharmaceuticals Ltd.': 'ইনসেপ্টা ফার্মাসিউটিক্যালস লিমিটেড',

  // ── Seeded Appointment Reasons, Chief Complaints & Admission Reasons ──
  'Abdominal pain and colorectal screening': 'পেটে ব্যথা এবং কলোরেক্টাল স্ক্রিনিং',
  'Chest tightness on exertion and blood pressure review': 'পরিশ্রমে বুকে চাপ অনুভব এবং রক্তচাপ পরীক্ষা',
  'Child speech delay and neurodevelopmental assessment': 'শিশুর কথা বলতে বিলম্ব এবং স্নায়ুবিকাশ মূল্যায়ন',
  'Childhood cough, wheezing and growth checkup': 'শিশুর কাশি, শ্বাসকষ্ট এবং শারীরিক বৃদ্ধি পরীক্ষা',
  'Chronic earache, tinnitus and reduced hearing': 'দীর্ঘদিনের কানে ব্যথা, ভোঁ ভোঁ শব্দ এবং শ্রবণশক্তি হ্রাস',
  'Chronic eczema and skin allergy rash': 'দীর্ঘমেয়াদী একজিমা এবং ত্বকের অ্যালার্জি র‍্যাশ',
  'Coronary bypass surgery pre-operative evaluation': 'করোনারি বাইপাস সার্জারির পূর্ববর্তী মূল্যায়ন',
  'Frequent migraine headache and dizziness': 'ঘন ঘন মাইগ্রেনের মাথাব্যথা এবং মাথা ঘোরা',
  'High fever for 4 days, body ache and headache': '৪ দিন ধরে তীব্র জ্বর, শরীর ব্যথা এবং মাথাব্যথা',
  'High-risk pregnancy third trimester consultation': 'ঝুঁকিপূর্ণ গর্ভধারণের তৃতীয় ত্রৈমাসিক পরামর্শ',
  'Jaundice, elevated SGPT and fatty liver follow-up': 'জন্ডিস, অতিরিক্ত SGPT এবং ফ্যাটি লিভার ফলো-আপ',
  'Post-burn scar contracture consultation': 'পোড়া পরবর্তী ক্ষত ও সংকোচন পরামর্শ',
  'Regular gynecological wellness checkup': 'নিয়মিত গাইনী স্বাস্থ্য পরীক্ষা',
  'Routine antenatal checkup and ultrasound review': 'রুটিন গর্ভকালীন চেকআপ এবং আল্ট্রাসাউন্ড পর্যালোচনা',
  'Severe knee joint pain and difficulty walking': 'হাঁটুর জয়েন্টে তীব্র ব্যথা এবং হাঁটতে অসুবিধা',
  'Clinical examination completed. Advised baseline investigations, medication as prescribed, and follow-up with reports.': 'ক্লিনিক্যাল পরীক্ষা সম্পন্ন হয়েছে। প্রাথমিক টেস্ট, প্রেসক্রিপশন অনুযায়ী ঔষধ সেবন এবং রিপোর্টসহ ফলো-আপের পরামর্শ দেওয়া হলো।',
  'Acute Bronchiolitis & Nebulization Therapy': 'তীব্র ব্রঙ্কিওলাইটিস ও নেবুলাইজেশন থেরাপি',
  'Acute Dengue Fever with Thrombocytopenia monitoring': 'তীব্র ডেঙ্গু জ্বর ও প্লাটিলেট পর্যবেক্ষণ',
  'Acute Ischemic Stroke Thrombolysis Recovery': 'অ্যাকিউট ইস্কেমিক স্ট্রোক থ্রম্বোলাইসিস পরবর্তী পরিচর্যা',
  'Acute Myocardial Infarction (CCU/ICU Monitoring)': 'হার্ট অ্যাটাক / মায়োকার্ডিয়াল ইনফার্কশন (সিসিইউ/আইসিইউ পর্যবেক্ষণ)',
  'Arthroscopic ACL Reconstruction Post-Op Care': 'আর্থ্রোস্কোপিক এসিএল রিকনস্ট্রাকশন অপারেশন পরবর্তী সেবা',
  'High-Risk Pregnancy 36 Weeks Observation': '৩৬ সপ্তাহের ঝুঁকিপূর্ণ গর্ভধারণ পর্যবেক্ষণ',
  'Post-Coronary Angiogram & Stenting Observation': 'করোনারি এনজিওগ্রাম ও রিং পরানো পরবর্তী পর্যবেক্ষণ',
  'Severe Community Acquired Pneumonia': 'তীব্র নিউমোনিয়া চিকিৎসা ও পর্যবেক্ষণ',
  'Severe Hepatic Encephalopathy Management': 'তীব্র হেপাটিক এনসেফালোপ্যাথি ব্যবস্থাপনা',
  'Uncontrolled Type-2 Diabetes & Electrolyte Imbalance': 'অনিয়ন্ত্রিত টাইপ-২ ডায়াবেটিস ও ইলেক্ট্রোলাইট ভারসাম্যহীনতা',

  // ── Seeded Lab Test Names ──
  'Complete Blood Count (CBC) with ESR': 'কমপ্লিট ব্লাড কাউন্ট (CBC) ও ESR',
  'Dengue NS1 Antigen (ICT/ELISA)': 'ডেঙ্গু NS1 অ্যান্টিজেন পরীক্ষা',
  'Fasting Blood Sugar (FBS)': 'ফাস্টিং ব্লাড সুগার (FBS - খালি পেটে রক্তের গ্লুকোজ)',
  'HbA1c (Glycosylated Hemoglobin)': 'এইচবিএ১সি (HbA1c - ৩ মাসের ডায়াবেটিস গড়)',
  'Fasting Lipid Profile': 'ফাস্টিং লিপিড প্রোফাইল (কোলেস্টেরল পরীক্ষা)',
  'Serum Creatinine': 'সিরাম ক্রিয়েটিনিন (কিডনি ফাংশন)',
  'SGPT (ALT) - Liver Function': 'এসজিপিটি (SGPT/ALT - লিভার ফাংশন)',
  'Serum Bilirubin (Total)': 'সিরাম বিলিরুবিন (জন্ডিস পরীক্ষা)',
  'Thyroid Stimulating Hormone (TSH)': 'থাইরয়েড স্টিমুলেটিং হরমোন (TSH)',
  'Urine R/M/E (Routine Microscopic Exam)': 'ইউরিন আর/এম/ই (প্রস্রাবের রুটিন পরীক্ষা)',
  'C-Reactive Protein (CRP - Quantitative)': 'সি-রিঅ্যাক্টিভ প্রোটিন (CRP)',
  'High-Sensitivity Troponin-I (hs-TnI)': 'হাই-সেনসিটিভিটি ট্রপোনিন-আই (হার্ট অ্যাটাক মার্কার)',
  'Digital Chest X-Ray P/A View': 'ডিজিটাল চেস্ট এক্স-রে (বুকের এক্স-রে)',
  '12-Lead Digital ECG': '১২-লিড ডিজিটাল ইসিজি (ECG)',
  'USG of Whole Abdomen': 'সম্পূর্ণ পেটের আল্ট্রাসনোগ্রাম (USG of Whole Abdomen)',

  // ── Doctor Designations & Specializations ──
  'Chief Consultant': 'প্রধান পরামর্শক (Chief Consultant)',
  'Senior Consultant': 'সিনিয়র পরামর্শক (Senior Consultant)',
  'Professor & Head': 'অধ্যাপক ও বিভাগীয় প্রধান',
  'Professor & Senior Consultant': 'অধ্যাপক ও সিনিয়র পরামর্শক',
  'Associate Professor': 'সহযোগী অধ্যাপক',
  'Assistant Professor': 'সহকারী অধ্যাপক',
  'Consultant': 'পরামর্শক (Consultant)',
  'Junior Consultant': 'জুনিয়র পরামর্শক',
  'Resident Surgeon': 'রেসিডেন্ট সার্জন',
  'Medical Officer': 'মেডিকেল অফিসার',
  'Interventional Cardiology': 'ইন্টারভেনশনাল কার্ডিওলজি',
  'Clinical & Interventional Cardiology': 'ক্লিনিক্যাল ও ইন্টারভেনশনাল কার্ডিওলজি',
  'Cardiac Surgery': 'কার্ডিয়াক সার্জারি',
  'Neurology & Stroke Medicine': 'নিউরোলজি ও স্ট্রোক মেডিসিন',
  'Neurosurgery': 'নিউরোসার্জারি',
  'Orthopedic & Spine Surgery': 'অর্থোপেডিক ও স্পাইন সার্জারি',
  'Trauma & Joint Replacement': 'ট্রমা ও জয়েন্ট প্রতিস্থাপন',
  'Pediatrics & Child Nutrition': 'শিশুরোগ ও শিশু পুষ্টি',
  'Neonatology & Pediatric ICU': 'নিওনেটোলজি ও পেডিয়াট্রিক আইসিইউ',
  'Obstetrics & High-Risk Pregnancy': 'প্রসূতি ও ঝুঁকিপূর্ণ গর্ভধারণ বিশেষজ্ঞ',
  'Gynecological Oncology & Laparoscopy': 'গাইনী অনকোলজি ও ল্যাপারোস্কোপি',
  'Internal Medicine & Rheumatology': 'ইন্টারনাল মেডিসিন ও রিউমাটোলজি',
  'Internal Medicine & Infectious Diseases': 'ইন্টারনাল মেডিসিন ও সংক্রামক ব্যাধি',
  'Hepatobiliary & Laparoscopic Surgery': 'হেপাটোবিলিয়ারি ও ল্যাপারোস্কোপিক সার্জারি',
  'Otolaryngology & Head-Neck Surgery': 'নাক, কান, গলা ও হেড-নেক সার্জারি',
  'Nephrology & Transplant Medicine': 'নেফ্রোলজি ও ট্রান্সপ্লান্ট মেডিসিন',
  'Medical Oncology': 'মেডিকেল অনকোলজি',
};

/** Case-insensitive lookup map built from EN_TO_BN_EXACT */
const LOWER_MAP = new Map<string, string>();
for (const [k, v] of Object.entries(EN_TO_BN_EXACT)) {
  LOWER_MAP.set(k.toLowerCase(), v);
}

/** Word/phrase replacements for doctor/patient names, titles, and medical terms */
const NAME_AND_TERM_MAP: Array<[RegExp, string]> = [
  [/\bProf\.\s*Dr\.\s*/gi, 'অধ্যাপক ডা. '],
  [/\bBrig\.\s*Gen\.\s*\(Retd\.\)\s*Prof\.\s*Dr\.\s*/gi, 'ব্রিগে. জেনা. (অব.) অধ্যাপক ডা. '],
  [/\bNational Professor Brig\.\s*\(Retd\.\)\s*/gi, 'জাতীয় অধ্যাপক ব্রিগে. (অব.) '],
  [/\bAssoc\.\s*Prof\.\s*Dr\.\s*/gi, 'সহযোগী অধ্যাপক ডা. '],
  [/\bAsst\.\s*Prof\.\s*Dr\.\s*/gi, 'সহকারী অধ্যাপক ডা. '],
  [/\bDr\.\s+/gi, 'ডা. '],
  // Famous Bangladeshi Doctors (fallback if English name is rendered)
  [/Abdul Malik/gi, 'আব্দুল মালিক'],
  [/Pran Gopal Datta/gi, 'প্রাণ গোপাল দত্ত'],
  [/Quazi Deen Mohammad/gi, 'কাজী দীন মোহাম্মদ'],
  [/ABM Abdullah/gi, 'এ বি এম আব্দুল্লাহ'],
  [/Sayeba Akhter/gi, 'সায়েবা আক্তার'],
  [/Kohinoor Begum/gi, 'কোহিনূর বেগম'],
  [/M\.?\s*A\.?\s*Faiz/gi, 'এম এ ফয়েজ'],
  [/M\.?\s*Amjad Hossain/gi, 'এম আমজাদ হোসেন'],
  [/Mohammad Abid Hossain Mollah/gi, 'মোহাম্মদ আবিদ হোসেন মোল্লা'],
  [/A\.?\s*K\.?\s*M\.?\s*Fazlul Haque/gi, 'এ কে এম ফজলুল হক'],
  [/Mamun Al Mahtab Shwapnil/gi, 'মামুন আল মাহতাব স্বপ্নীল'],
  [/Samanta Lal Sen/gi, 'সামন্ত লাল সেন'],
  [/M\.?\s*U\.?\s*Kabir Chowdhury/gi, 'এম ইউ কবির চৌধুরী'],
  [/NAM Momenuzzaman/gi, 'এন এ এম মোমেনুজ্জামান'],
  [/Mohammad Shahidullah/gi, 'মোহাম্মদ সহিদুল্লা'],
  [/Naila Zaman Khan/gi, 'নাইলা জামান খান'],
  [/Fauzia Moslem/gi, 'ফওজিয়া মোসলেম'],
  [/Harun Ur Rashid/gi, 'হারুন উর রশিদ'],
  [/Kanak Kanti Barua/gi, 'কনক কান্তি বড়ুয়া'],
  [/Lutfar Rahman/gi, 'লুৎফর রহমান'],
  [/Afzalunnessa Chowdhury/gi, 'আফজালুননেছা চৌধুরী'],
  [/Syed Modasser Ali/gi, 'সৈয়দ মোদাচ্ছের আলী'],
  [/Devi Prasad Shetty/gi, 'দেবী প্রসাদ শেঠি'],
  // Common Seeded Patient Names
  [/Md\.?\s*Rahim Uddin/gi, 'মো. রহিম উদ্দিন'],
  [/Fatema Begum/gi, 'ফাতেমা বেগম'],
  [/Kamrul Hasan/gi, 'কামরুল হাসান'],
  [/Nusrat Jahan/gi, 'নুসরাত জাহান'],
  [/Abdul Karim/gi, 'আব্দুল করিম'],
  [/Ayesha Siddiqua/gi, 'আয়েশা সিদ্দিকা'],
  [/Tanvir Ahmed/gi, 'তানভীর আহমেদ'],
  [/Abdur Rahman/gi, 'আব্দুর রহমান'],
  [/Abdur Rahim/gi, 'আব্দুর রহিম'],
  [/Shahina Akter/gi, 'শাহিনা আক্তার'],
  [/Mahmudul Hasan/gi, 'মাহমুদুল হাসান'],
  [/Sadia Afrin/gi, 'সাদিয়া আফরিন'],
  [/Rafiqul Islam/gi, 'রফিকুল ইসলাম'],
  [/Rakibul Islam/gi, 'রাকিবুল ইসলাম'],
  [/Tahmina Akter/gi, 'তাহমিনা আক্তার'],
  [/Mehedi Hasan Miraz/gi, 'মেহেদী হাসান মিরাজ'],
  [/Mehedi Hasan/gi, 'মেহেদী হাসান'],
  [/Farzana Yeasmin/gi, 'ফারজানা ইয়াসমিন'],
  [/Farzana Yasmin/gi, 'ফারজানা ইয়াসমিন'],
  [/Subrata Chakraborty/gi, 'সুব্রত চক্রবর্তী'],
  [/Taslima Begum/gi, 'তাসলিমা বেগম'],
  [/Morshed Alam/gi, 'মোরশেদ আলম'],
  [/Jahangir Alam/gi, 'জাহাঙ্গীর আলম'],
  [/Sharmin Sultana/gi, 'শারমিন সুলতানা'],
  [/Mizanur Rahman/gi, 'মিজানুর রহমান'],
  [/Roksana Parvin/gi, 'রোকসানা পারভীন'],
  [/Nazmul Huda/gi, 'নাজমুল হুদা'],
];

const MONTH_BN: Record<string, string> = {
  january: 'জানুয়ারি', jan: 'জানু',
  february: 'ফেব্রুয়ারি', feb: 'ফেব্রু',
  march: 'মার্চ', mar: 'মার্চ',
  april: 'এপ্রিল', apr: 'এপ্রিল',
  may: 'মে',
  june: 'জুন', jun: 'জুন',
  july: 'জুলাই', jul: 'জুলাই',
  august: 'আগস্ট', aug: 'আগস্ট',
  september: 'সেপ্টেম্বর', sep: 'সেপ্টে',
  october: 'অক্টোবর', oct: 'অক্টো',
  november: 'নভেম্বর', nov: 'নভে',
  december: 'ডিসেম্বর', dec: 'ডিসে',
};

const DAY_BN: Record<string, string> = {
  sunday: 'রবিবার', sun: 'রবি',
  monday: 'সোমবার', mon: 'সোম',
  tuesday: 'মঙ্গলবার', tue: 'মঙ্গল',
  wednesday: 'বুধবার', wed: 'বুধ',
  thursday: 'বৃহস্পতিবার', thu: 'বৃহস্পতি',
  friday: 'শুক্রবার', fri: 'শুক্র',
  saturday: 'শনিবার', sat: 'শনি',
};

/**
 * Translates any English UI string or dynamic phrase into Bangla.
 */
export function translatePhraseToBangla(raw: string): string {
  if (!raw) return raw;
  const trimmed = raw.trim();
  if (!trimmed) return raw;

  // Preserve leading/trailing whitespace
  const lead = raw.match(/^\s*/)?.[0] ?? '';
  const trail = raw.match(/\s*$/)?.[0] ?? '';

  // 1. Exact or case-insensitive match
  const exact = EN_TO_BN_EXACT[trimmed] ?? LOWER_MAP.get(trimmed.toLowerCase());
  if (exact) return lead + exact + trail;

  // 2. Dynamic pattern matches
  let s = trimmed;

  // "All (15)" / "Recent (20)"
  let m = s.match(/^All\s*\((\d+)\)$/i);
  if (m) return `${lead}সব (${toBanglaDigits(m[1])})${trail}`;

  m = s.match(/^Recent\s*\((\d+)\)$/i);
  if (m) return `${lead}সাম্প্রতিক (${toBanglaDigits(m[1])})${trail}`;

  // "15 doctor(s)" / "12 department(s)" / "15 items" / "15 beds" / "10 admission(s)" / "5 undispensed prescription(s)"
  m = s.match(/^(\d+)\s+doctor\(s\)$/i);
  if (m) return `${lead}${toBanglaDigits(m[1])} জন ডাক্তার${trail}`;

  m = s.match(/^(\d+)\s+department\(s\)$/i);
  if (m) return `${lead}${toBanglaDigits(m[1])} টি বিভাগ${trail}`;

  m = s.match(/^(\d+)\s+items?$/i);
  if (m) return `${lead}${toBanglaDigits(m[1])} টি আইটেম${trail}`;

  m = s.match(/^(\d+)\s+beds?$/i);
  if (m) return `${lead}${toBanglaDigits(m[1])} টি বেড${trail}`;

  m = s.match(/^(\d+)\s+admission\(s\)$/i);
  if (m) return `${lead}${toBanglaDigits(m[1])} টি ভর্তি${trail}`;

  m = s.match(/^(\d+)\s+undispensed prescription\(s\)$/i);
  if (m) return `${lead}${toBanglaDigits(m[1])} টি অবিতরণকৃত প্রেসক্রিপশন${trail}`;

  m = s.match(/^(\d+)\s+Total Bills$/i);
  if (m) return `${lead}মোট ${toBanglaDigits(m[1])} টি বিল${trail}`;

  m = s.match(/^(\d+)\s+Unpaid\s*\/\s*Partial$/i);
  if (m) return `${lead}${toBanglaDigits(m[1])} টি অপরিশোধিত / আংশিক${trail}`;

  m = s.match(/^(\d+)\s+Unpaid\s*\/\s*(\d+)\s+Partial$/i);
  if (m) return `${lead}${toBanglaDigits(m[1])} টি অপরিশোধিত / ${toBanglaDigits(m[2])} টি আংশিক${trail}`;

  m = s.match(/^(\d+)\s+payments?\s+today$/i);
  if (m) return `${lead}আজ ${toBanglaDigits(m[1])} টি পেমেন্ট${trail}`;

  m = s.match(/^(\d+)\s+selected$/i);
  if (m) return `${lead}${toBanglaDigits(m[1])} টি নির্বাচিত${trail}`;

  m = s.match(/^(\d+)\s+user\(s\)$/i);
  if (m) return `${lead}${toBanglaDigits(m[1])} জন ব্যবহারকারী${trail}`;

  m = s.match(/^Unread\s*\((\d+)\)$/i);
  if (m) return `${lead}অপঠিত (${toBanglaDigits(m[1])})${trail}`;

  // "Floor 2" / "Room W-101" / "Bed B-101A" / "Token #1" / "Patient #5" / "Doctor #3"
  m = s.match(/^Floor\s+(\d+)$/i);
  if (m) return `${lead}তলা ${toBanglaDigits(m[1])}${trail}`;

  m = s.match(/^Room\s+(.+)$/i);
  if (m) return `${lead}কক্ষ ${m[1]}${trail}`;

  m = s.match(/^Bed\s+(.+)$/i);
  if (m) return `${lead}বেড ${m[1]}${trail}`;

  m = s.match(/^Token\s*#(\d+)$/i);
  if (m) return `${lead}টোকেন #${toBanglaDigits(m[1])}${trail}`;

  m = s.match(/^Patient\s*#(\d+)$/i);
  if (m) return `${lead}রোগী #${toBanglaDigits(m[1])}${trail}`;

  m = s.match(/^Doctor\s*#(\d+)$/i);
  if (m) return `${lead}ডাক্তার #${toBanglaDigits(m[1])}${trail}`;

  // "(35 yrs)" / "35 yrs" / "25 yrs exp" / "25 years experience"
  m = s.match(/^\((\d+)\s*yrs\)$/i);
  if (m) return `${lead}(${toBanglaDigits(m[1])} বছর)${trail}`;

  m = s.match(/^(\d+)\s*yrs$/i);
  if (m) return `${lead}${toBanglaDigits(m[1])} বছর${trail}`;

  m = s.match(/^(\d+)\s*yrs\s*exp$/i);
  if (m) return `${lead}${toBanglaDigits(m[1])} বছরের অভিজ্ঞতা${trail}`;

  m = s.match(/^(\d+)\s*years?\s*experience$/i);
  if (m) return `${lead}${toBanglaDigits(m[1])} বছরের অভিজ্ঞতা${trail}`;

  // "3 available / 6 beds (Cap: 6)"
  m = s.match(/^(\d+)\s*available\s*\/\s*(\d+)\s*beds?\s*\(Cap:\s*(\d+)\)$/i);
  if (m) {
    return `${lead}${toBanglaDigits(m[1])}টি খালি / ${toBanglaDigits(m[2])}টি বেড (ধারণক্ষমতা: ${toBanglaDigits(m[3])})${trail}`;
  }

  // "50% full"
  m = s.match(/^(\d+)%\s*full$/i);
  if (m) return `${lead}${toBanglaDigits(m[1])}% পূর্ণ${trail}`;

  // "৳ 1,500 / day" or "৳1500 / day"
  m = s.match(/^৳\s*([\d,]+(?:\.\d+)?)\s*\/\s*day$/i);
  if (m) return `${lead}৳ ${toBanglaDigits(m[1])} / দিন${trail}`;

  // "Due: ৳ 5,000"
  m = s.match(/^Due:\s*৳\s*([\d,]+(?:\.\d+)?)$/i);
  if (m) return `${lead}বকেয়া: ৳ ${toBanglaDigits(m[1])}${trail}`;

  // "Blood: A+"
  m = s.match(/^Blood:\s*(.+)$/i);
  if (m) return `${lead}রক্তের গ্রুপ: ${m[1]}${trail}`;

  // "Registered Oct 20, 2026"
  m = s.match(/^Registered\s+(.+)$/i);
  if (m) return `${lead}নিবন্ধিত: ${translatePhraseToBangla(m[1])}${trail}`;

  // "15 min" / "24 hrs" / "72 bpm"
  m = s.match(/^(\d+)\s*min$/i);
  if (m) return `${lead}${toBanglaDigits(m[1])} মিনিট${trail}`;

  m = s.match(/^(\d+)\s*hrs$/i);
  if (m) return `${lead}${toBanglaDigits(m[1])} ঘণ্টা${trail}`;

  m = s.match(/^(\d+)\s*bpm$/i);
  if (m) return `${lead}${toBanglaDigits(m[1])} বিপিএম${trail}`;

  // "22.5 (Normal)" BMI badge
  m = s.match(/^([\d.]+)\s*\((Normal|Underweight|Overweight|Obese)\)$/i);
  if (m) {
    const cat = EN_TO_BN_EXACT[m[2]] ?? m[2];
    return `${lead}${toBanglaDigits(m[1])} (${cat})${trail}`;
  }

  // "Male, 35 yrs" / "Female, 28 yrs"
  m = s.match(/^(Male|Female|Other),\s*(\d+)\s*yrs$/i);
  if (m) {
    const g = EN_TO_BN_EXACT[m[1]] ?? m[1];
    return `${lead}${g}, ${toBanglaDigits(m[2])} বছর${trail}`;
  }

  // Full weekday + date: "Friday, October 23, 2026"
  m = s.match(/^([A-Za-z]+),\s*([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})$/);
  if (m) {
    const day = DAY_BN[m[1].toLowerCase()] ?? m[1];
    const mon = MONTH_BN[m[2].toLowerCase()] ?? m[2];
    return `${lead}${day}, ${toBanglaDigits(m[3])} ${mon}, ${toBanglaDigits(m[4])}${trail}`;
  }

  // Date formats: "Oct 23, 2026" or "Oct 23, 2026, 10:30 AM" or "Oct 23" or "23 Oct 2026"
  m = s.match(/^([A-Za-z]{3,9})\s+(\d{1,2}),\s*(\d{4})(?:,\s*(\d{1,2}:\d{2})\s*(AM|PM))?$/i);
  if (m && MONTH_BN[m[1].toLowerCase()]) {
    const mon = MONTH_BN[m[1].toLowerCase()];
    const d = toBanglaDigits(m[2]);
    const y = toBanglaDigits(m[3]);
    if (m[4]) {
      const ampm = m[5].toUpperCase() === 'AM' ? 'পূর্বাহ্ণ' : 'অপরাহ্ণ';
      return `${lead}${d} ${mon} ${y}, ${toBanglaDigits(m[4])} ${ampm}${trail}`;
    }
    return `${lead}${d} ${mon}, ${y}${trail}`;
  }

  m = s.match(/^(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})$/i);
  if (m && MONTH_BN[m[2].toLowerCase()]) {
    return `${lead}${toBanglaDigits(m[1])} ${MONTH_BN[m[2].toLowerCase()]} ${toBanglaDigits(m[3])}${trail}`;
  }

  m = s.match(/^([A-Za-z]{3,9})\s+(\d{1,2})$/i);
  if (m && MONTH_BN[m[1].toLowerCase()]) {
    return `${lead}${toBanglaDigits(m[2])} ${MONTH_BN[m[1].toLowerCase()]}${trail}`;
  }

  m = s.match(/^(\d{1,2}:\d{2})\s*(AM|PM)$/i);
  if (m) {
    const ampm = m[2].toUpperCase() === 'AM' ? 'পূর্বাহ্ণ' : 'অপরাহ্ণ';
    return `${lead}${toBanglaDigits(m[1])} ${ampm}${trail}`;
  }

  // 3. Check if string contains doctor/patient names or medical titles
  let replaced = s;
  let changed = false;
  for (const [regex, rep] of NAME_AND_TERM_MAP) {
    const next = replaced.replace(regex, rep);
    if (next !== replaced) {
      replaced = next;
      changed = true;
    }
  }
  if (changed) {
    return lead + toBanglaDigits(replaced) + trail;
  }

  // 4. Currency or pure numeric strings ("৳ 1,500", "15", "01711-223344", etc.)
  if (/^[৳\d,.\s/%+-]+$/.test(s) && /\d/.test(s)) {
    return lead + toBanglaDigits(s) + trail;
  }

  return raw;
}
