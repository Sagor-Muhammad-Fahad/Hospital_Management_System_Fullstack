using System.Globalization;
using System.Text;
using HMS.Data.Entities;

namespace HMS.Repository
{
    /// <summary>
    /// Generates a standards-compliant PDF 1.4 diagnostic lab report document
    /// for IsDBCare Hospital without requiring external PDF NuGet dependencies.
    /// </summary>
    public static class LabReportPdfGenerator
    {
        public static byte[] GenerateOrderReportPdf(
            LabOrder order,
            Patient patient,
            Doctor? doctor,
            IEnumerable<LabOrderItem> items,
            IEnumerable<LabResult> results,
            string maskedMobile)
        {
            var itemList = items.ToList();
            var resultList = results.ToList();
            var publishedAt = resultList
                .Where(r => r.ResultDate.HasValue)
                .Select(r => r.ResultDate!.Value)
                .DefaultIfEmpty(order.OrderDate)
                .Max();

            var patientName = $"{patient.FirstName} {patient.LastName}".Trim();
            var doctorName = doctor != null
                ? FormatDoctorName($"{doctor.FirstName} {doctor.LastName}".Trim())
                : "Duty Physician";
            var age = CalculateAge(patient.DateOfBirth);
            var gender = patient.Gender.ToString();

            var sb = new StringBuilder();

            // Page dimensions: A4 (595 x 842 pt)
            // Top Navy/Teal header bar
            sb.AppendLine("0.04 0.14 0.25 rg");
            sb.AppendLine("36 752 523 58 re f");
            sb.AppendLine("0.05 0.58 0.53 rg");
            sb.AppendLine("36 747 523 5 re f");

            // Hospital Name & Subtitle in Header
            DrawText(sb, "F2", 18, 50, 786, "IsDBCare Hospital", "1 1 1 rg");
            DrawText(sb, "F1", 9.5, 50, 770, "General Hospital & Diagnostic Center | Department of Laboratory Medicine", "0.85 0.95 0.94 rg");
            DrawText(sb, "F1", 8.5, 50, 757, "Panthapath Medical Hub, Dhaka | Hotline: 10616 / +880 1701-740998 | info@isdbcare.com", "0.78 0.88 0.92 rg");

            // Report Title Badge
            DrawText(sb, "F2", 12, 412, 784, "LABORATORY REPORT", "1 1 1 rg");
            DrawText(sb, "F1", 9, 412, 769, $"Order: {order.LabOrderCode}", "0.85 0.95 0.94 rg");
            DrawText(sb, "F1", 8.5, 412, 757, "Status: FINALIZED / PUBLISHED", "0.45 0.95 0.75 rg");

            // Patient & Order Info Box
            sb.AppendLine("0.96 0.98 0.99 rg");
            sb.AppendLine("0.82 0.87 0.91 RG 0.8 w");
            sb.AppendLine("36 650 523 84 re B");

            // Left column: Patient Details
            DrawText(sb, "F2", 9.5, 48, 718, "PATIENT INFORMATION", "0.05 0.45 0.55 rg");
            DrawText(sb, "F2", 10, 48, 702, $"Patient Name: {Truncate(patientName, 34)}", "0.08 0.12 0.18 rg");
            DrawText(sb, "F1", 9.5, 48, 687, $"UHID / Reg. No: {patient.PatientCode}", "0.15 0.20 0.28 rg");
            DrawText(sb, "F1", 9.5, 48, 673, $"Age / Gender: {age} Yrs / {gender}", "0.15 0.20 0.28 rg");
            DrawText(sb, "F1", 9.5, 48, 659, $"Mobile (Verified): {maskedMobile}", "0.15 0.20 0.28 rg");

            // Right column: Specimen & Order Details
            DrawText(sb, "F2", 9.5, 310, 718, "SPECIMEN & ORDER DETAILS", "0.05 0.45 0.55 rg");
            DrawText(sb, "F1", 9.5, 310, 702, $"Ref. By: {Truncate(doctorName, 36)}", "0.15 0.20 0.28 rg");
            DrawText(sb, "F1", 9.5, 310, 687, $"Order Date: {order.OrderDate:dd MMM yyyy, hh:mm tt}", "0.15 0.20 0.28 rg");
            var sampleDateText = order.SampleCollectedAt.HasValue
                ? order.SampleCollectedAt.Value.ToString("dd MMM yyyy, hh:mm tt", CultureInfo.InvariantCulture)
                : order.OrderDate.ToString("dd MMM yyyy, hh:mm tt", CultureInfo.InvariantCulture);
            DrawText(sb, "F1", 9.5, 310, 673, $"Sample Collected: {sampleDateText}", "0.15 0.20 0.28 rg");
            DrawText(sb, "F1", 9.5, 310, 659, $"Report Published: {publishedAt:dd MMM yyyy, hh:mm tt}", "0.15 0.20 0.28 rg");

            // Table Header
            double y = 620;
            sb.AppendLine("0.06 0.20 0.34 rg");
            sb.AppendLine($"36 {F(y)} 523 22 re f");
            DrawText(sb, "F2", 9, 44, y + 7, "CODE", "1 1 1 rg");
            DrawText(sb, "F2", 9, 98, y + 7, "INVESTIGATION / TEST NAME", "1 1 1 rg");
            DrawText(sb, "F2", 9, 275, y + 7, "RESULT / FINDING", "1 1 1 rg");
            DrawText(sb, "F2", 9, 405, y + 7, "REFERENCE RANGE", "1 1 1 rg");
            DrawText(sb, "F2", 9, 502, y + 7, "FLAG", "1 1 1 rg");

            y -= 24;
            int rowIndex = 0;

            foreach (var res in resultList)
            {
                if (y < 150) break;

                var test = res.LabTest ?? itemList.FirstOrDefault(i => i.LabTestId == res.LabTestId)?.LabTest;
                var testCode = test?.TestCode ?? $"T-{res.LabTestId}";
                var testName = test?.TestName ?? $"Test #{res.LabTestId}";
                var unit = test?.Unit ?? "";
                var refRange = FormatReferenceRange(test?.NormalRangeMin, test?.NormalRangeMax, unit);
                var valWithUnit = string.IsNullOrWhiteSpace(unit) || (res.ResultValue ?? "").Contains(unit, StringComparison.OrdinalIgnoreCase)
                    ? (res.ResultValue ?? "Recorded")
                    : $"{res.ResultValue} {unit}";
                var flag = res.IsAbnormal ? "ABNORMAL" : "NORMAL";

                bool hasNotes = !string.IsNullOrWhiteSpace(res.ResultNotes);
                double rowHeight = hasNotes ? 34 : 22;
                double rowTop = y + 18 - rowHeight;

                // Alternating background
                if (res.IsAbnormal)
                {
                    sb.AppendLine("1.00 0.96 0.96 rg");
                }
                else if (rowIndex % 2 == 0)
                {
                    sb.AppendLine("0.98 0.99 1.00 rg");
                }
                else
                {
                    sb.AppendLine("1 1 1 rg");
                }
                sb.AppendLine($"36 {F(rowTop)} 523 {F(rowHeight)} re f");

                // Bottom row border
                sb.AppendLine("0.88 0.91 0.94 RG 0.5 w");
                sb.AppendLine($"36 {F(rowTop)} m 559 {F(rowTop)} l S");

                DrawText(sb, "F2", 8.5, 44, y + 4, Truncate(testCode, 10), "0.20 0.28 0.38 rg");
                DrawText(sb, "F2", 9, 98, y + 4, Truncate(testName, 33), "0.08 0.12 0.18 rg");
                DrawText(sb, "F2", 9, 275, y + 4, Truncate(valWithUnit, 25), res.IsAbnormal ? "0.78 0.12 0.18 rg" : "0.05 0.35 0.25 rg");
                DrawText(sb, "F1", 8.5, 405, y + 4, Truncate(refRange, 18), "0.28 0.34 0.42 rg");
                DrawText(sb, "F2", 8, 502, y + 4, flag, res.IsAbnormal ? "0.78 0.12 0.18 rg" : "0.06 0.52 0.36 rg");

                if (hasNotes)
                {
                    DrawText(sb, "F1", 8, 98, y - 8, $"Clinical Note: {Truncate(res.ResultNotes!, 78)}", "0.35 0.42 0.50 rg");
                }

                y -= rowHeight;
                rowIndex++;
            }

            // Summary / Interpretation box
            y -= 16;
            if (y > 130)
            {
                sb.AppendLine("0.95 0.98 0.97 rg");
                sb.AppendLine("0.75 0.88 0.85 RG 0.7 w");
                sb.AppendLine($"36 {F(y - 36)} 523 42 re B");
                DrawText(sb, "F2", 9, 46, y - 10, "LABORATORY VERIFICATION & QUALITY ASSURANCE", "0.05 0.45 0.40 rg");
                DrawText(sb, "F1", 8.5, 46, y - 24,
                    "All tests have been performed using automated analyzers and verified by IsDBCare Hospital Laboratory Medicine.",
                    "0.20 0.28 0.34 rg");
            }

            // Footer Signatures
            sb.AppendLine("0.70 0.76 0.82 RG 0.7 w");
            sb.AppendLine("48 86 m 188 86 l S");
            sb.AppendLine("228 86 m 368 86 l S");
            sb.AppendLine("408 86 m 548 86 l S");

            DrawText(sb, "F2", 8.5, 62, 73, "Medical Technologist (Lab)", "0.18 0.24 0.32 rg");
            DrawText(sb, "F1", 7.5, 68, 62, "IsDBCare Diagnostic Lab", "0.40 0.46 0.54 rg");

            DrawText(sb, "F2", 8.5, 245, 73, "Consultant Pathologist", "0.18 0.24 0.32 rg");
            DrawText(sb, "F1", 7.5, 242, 62, "Verified & Electronically Signed", "0.40 0.46 0.54 rg");

            DrawText(sb, "F2", 8.5, 430, 73, "Authorized Signatory", "0.18 0.24 0.32 rg");
            DrawText(sb, "F1", 7.5, 425, 62, "IsDBCare Hospital, Dhaka", "0.40 0.46 0.54 rg");

            // Bottom footer bar
            sb.AppendLine("0.92 0.95 0.97 rg");
            sb.AppendLine("36 28 523 20 re f");
            DrawText(sb, "F1", 7.5, 46, 35,
                $"Generated from IsDBCare Hospital Online Report Portal on {DateTime.Now:dd MMM yyyy, hh:mm tt} | Report ID: {order.LabOrderCode} | UHID: {patient.PatientCode}",
                "0.32 0.38 0.46 rg");

            return BuildSinglePagePdf(sb.ToString());
        }

        private static void DrawText(StringBuilder sb, string font, double size, double x, double y, string text, string colorCmd)
        {
            sb.AppendLine("BT");
            sb.AppendLine(colorCmd);
            sb.AppendLine($"/{font} {F(size)} Tf");
            sb.AppendLine($"{F(x)} {F(y)} Td");
            sb.AppendLine($"({EscapePdfString(text)}) Tj");
            sb.AppendLine("ET");
        }

        private static string EscapePdfString(string input)
        {
            if (string.IsNullOrEmpty(input)) return string.Empty;
            var cleaned = new StringBuilder(input.Length);
            foreach (var ch in input)
            {
                // Keep printable ASCII for standard Type1 Helvetica font compatibility
                if (ch == '\\') cleaned.Append("\\\\");
                else if (ch == '(') cleaned.Append("\\(");
                else if (ch == ')') cleaned.Append("\\)");
                else if (ch >= 32 && ch <= 126) cleaned.Append(ch);
                else if (ch == '–' || ch == '—') cleaned.Append('-');
                else cleaned.Append(' ');
            }
            return cleaned.ToString();
        }

        private static string FormatReferenceRange(decimal? min, decimal? max, string? unit)
        {
            if (!min.HasValue && !max.HasValue) return "Clinical Correlation";
            var u = string.IsNullOrWhiteSpace(unit) ? "" : $" {unit}";
            return $"{min ?? 0:0.##} - {max ?? 0:0.##}{u}";
        }

        private static string FormatDoctorName(string name)
        {
            if (string.IsNullOrWhiteSpace(name)) return "Duty Physician";
            if (name.StartsWith("Dr.", StringComparison.OrdinalIgnoreCase) ||
                name.StartsWith("Prof.", StringComparison.OrdinalIgnoreCase) ||
                name.StartsWith("Assoc.", StringComparison.OrdinalIgnoreCase) ||
                name.StartsWith("Asst.", StringComparison.OrdinalIgnoreCase))
            {
                return name;
            }
            return $"Dr. {name}";
        }

        private static int CalculateAge(DateTime dob)
        {
            var today = DateTime.Today;
            var age = today.Year - dob.Year;
            if (dob.Date > today.AddYears(-age)) age--;
            return Math.Max(0, age);
        }

        private static string Truncate(string value, int maxLen)
        {
            if (string.IsNullOrEmpty(value)) return string.Empty;
            return value.Length <= maxLen ? value : value[..(maxLen - 2)] + "..";
        }

        private static string F(double v) => v.ToString("0.##", CultureInfo.InvariantCulture);

        private static byte[] BuildSinglePagePdf(string contentStream)
        {
            var contentBytes = Encoding.ASCII.GetBytes(contentStream);
            using var ms = new MemoryStream();
            var offsets = new List<long>();

            void WriteAscii(string s)
            {
                var bytes = Encoding.ASCII.GetBytes(s);
                ms.Write(bytes, 0, bytes.Length);
            }

            WriteAscii("%PDF-1.4\n");

            // 1: Catalog
            offsets.Add(ms.Position);
            WriteAscii("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

            // 2: Pages
            offsets.Add(ms.Position);
            WriteAscii("2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");

            // 3: Page
            offsets.Add(ms.Position);
            WriteAscii("3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n");

            // 4: Font F1 (Helvetica)
            offsets.Add(ms.Position);
            WriteAscii("4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n");

            // 5: Font F2 (Helvetica-Bold)
            offsets.Add(ms.Position);
            WriteAscii("5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n");

            // 6: Content stream
            offsets.Add(ms.Position);
            WriteAscii($"6 0 obj\n<< /Length {contentBytes.Length} >>\nstream\n");
            ms.Write(contentBytes, 0, contentBytes.Length);
            WriteAscii("\nendstream\nendobj\n");

            var xrefOffset = ms.Position;
            WriteAscii($"xref\n0 {offsets.Count + 1}\n");
            WriteAscii("0000000000 65535 f \n");
            foreach (var offset in offsets)
            {
                WriteAscii($"{offset:0000000000} 00000 n \n");
            }

            WriteAscii($"trailer\n<< /Size {offsets.Count + 1} /Root 1 0 R >>\nstartxref\n{xrefOffset}\n%%EOF\n");
            return ms.ToArray();
        }
    }
}
