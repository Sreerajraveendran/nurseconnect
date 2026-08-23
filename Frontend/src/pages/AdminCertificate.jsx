import React from 'react'
import { useAttendance, useCertificate } from '../Zustand/zustanditems'
import { useEffect } from 'react'
import jsPDF from 'jspdf';
import { toast, ToastContainer } from 'react-toastify';

const AdminCertificate = () => {
    const { fetchallRequest, allrequests, updateCertificatePdf } = useCertificate()
    const { getAttendance, allAttendance } = useAttendance()
    useEffect(() => {
        getAttendance()
    }, [getAttendance])
    console.log("attendance", allAttendance)
    useEffect(() => {
        fetchallRequest()
    }, [fetchallRequest])
    console.log(allrequests)

    const shiftCounts = {};
    const nurseHours = {};
    allAttendance.forEach(attent => {
        const nurseId = attent?.attendanceData?.notificationdata?.nurse?._id;
        const job = attent?.attendanceData?.notificationdata?.job;
        const start = job?.startingTime;
        const end = job?.endingTime;
        if (nurseId && start && end) {
            // Convert "HH:mm" to minutes
            const [startHour, startMin] = start.split(':').map(Number);
            const [endHour, endMin] = end.split(':').map(Number);

            // Total minutes
            const startTotal = startHour * 60 + startMin;
            const endTotal = endHour * 60 + endMin;

            // Difference in hours
            let hours = (endTotal - startTotal) / 60;

            // In case ending is past midnight (e.g., night shift)
            if (hours < 0) hours += 24;

            // Store in nurseHours object
            if (!nurseHours[nurseId]) nurseHours[nurseId] = 0;
            nurseHours[nurseId] += hours;
            if (!shiftCounts[nurseId]) {
                shiftCounts[nurseId] = 0;
            }
            shiftCounts[nurseId] += 1;
        }
    });
    function getImageBase64(url) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.crossOrigin = 'Anonymous'; // Only needed if loading from other domain
            img.onload = () => {
                const canvas = document.createElement("canvas");
                canvas.width = img.width;
                canvas.height = img.height;
                const ctx = canvas.getContext("2d");
                ctx.drawImage(img, 0, 0);
                const dataURL = canvas.toDataURL("image/png");
                resolve(dataURL);
            };
            img.onerror = (e) => {
                console.error("Image loading failed", e);
                reject(new Error(`Image failed to load from ${url}`));
            };
            img.src = url;
        });
    }


    const handleDownload = async (cert) => {
        const doc = new jsPDF();

        const nurseId = cert?.nurse?._id;
        const totalHours = nurseHours[nurseId]?.toFixed(1) || 0;
        const name = cert?.nurse?.name || "Nurse";
        const date = new Date(cert?.nurse?.createdAt || cert?.date).toLocaleDateString();
        const appliedate = new Date(cert?.createdAt).toLocaleDateString();
        const shifts = shiftCounts[nurseId] || 0;
        let currentY = 50;
        const baseX = 20;
        // ✅ Watermark logo
        const pngBase64 = await getImageBase64(`${window.location.origin}/NurseConnectLogo.png`);
        doc.saveGraphicsState();
        doc.setGState(new doc.GState({ opacity: 0.1 }));
        doc.addImage(pngBase64, "PNG", 30, 30, 150, 150);
        doc.restoreGraphicsState();

        // ✅ Company Header (bold and centered)
        doc.setFont("helvetica", "bold");
        doc.setFontSize(16);

        const pageWidth = doc.internal.pageSize.getWidth();
        const logoWidth = 10; // small logo width
        const logoHeight = 10;
        const logoY = 12; // aligns with text line (experiment to fine-tune)
        const logoX = (pageWidth - doc.getTextWidth("NurseConnect Healthcare Pvt Ltd") - logoWidth - 2) / 2;

        // 1. Add the image before the text
        doc.addImage(pngBase64, "PNG", logoX, logoY, logoWidth, logoHeight);

        // 2. Add the company name slightly to the right of the logo
        const company = "NurseConnect Healthcare Pvt Ltd";
        const textX = logoX + logoWidth + 2;
        doc.text(company, textX, logoY + 8); // +8 for vertical text alignment

        // ✅ Certificate Title (bold, centered)
        const title = "Certificate of Experience";
        const companyTextY = logoY + 8;
        doc.text(company, textX, companyTextY); // e.g., Y = 20

        // Add a gap of 12–15 units below the company line
        const titleY = companyTextY + 15;

        doc.setFontSize(22);
        doc.setFont("helvetica", "bold");
        const titleWidth = doc.getTextWidth(title);
        doc.text(title, (pageWidth - titleWidth) / 2, titleY); // e.g., Y = 35


        // ✅ Body
        doc.setFont("times", "normal");
        doc.setFontSize(12);


        const beforeText = "This is to certify that ";
        const nameText = name.toUpperCase();
        const afterText = "  has successfully worked with our organization as a registered nurse.";

        doc.text(beforeText, baseX, currentY);
        doc.setFont("times", "bold");
        const nameX = baseX + doc.getTextWidth(beforeText);
        doc.text(nameText, nameX, currentY);
        doc.setFont("times", "normal");
        const afterX = nameX + doc.getTextWidth(nameText);
        doc.text(afterText, afterX, currentY);

        currentY += 10;
        doc.text(`During their tenure from ${date} to ${appliedate}, they have completed a total of ${shifts} shifts,`, 20, currentY);
        currentY += 7;
        doc.text(`accumulating approximately ${totalHours} hours of dedicated service.`, 20, currentY);

        currentY += 14;
        doc.text("We acknowledge and appreciate their commitment, professionalism, and the quality of care", 20, currentY);
        currentY += 7;
        doc.text(" provided throughout their service period.", 20, currentY);

        // ✅ From NurseConnect at the bottom
        currentY += 20;
        doc.setFont("times", "italic");
        doc.text("From NurseConnect", 20, currentY);

        // ✅ Upload to server
        const pdfBlob = doc.output('blob');
        const pdfFile = new File([pdfBlob], `Certificate_${name}.pdf`, {
            type: 'application/pdf',
        });

        const result = await updateCertificatePdf({ id: cert._id, pdfFile });

        if (result.success) {
            toast.success("Certificate uploaded successfully!");
        } else {
            toast.error("Failed to upload certificate: " + result.message);
        }
    };


    return (
        <div className="overflow-x-auto">
            <table className="min-w-full bg-white border">
                <thead className="bg-blue-50 text-blue-700 text-sm uppercase tracking-wider">

                    <tr>
                        <th className="px-3 py-2 border">ID</th>
                        <th className="px-3 py-2 border">Nurse</th>
                        <th className="px-4 py-2 border">Email</th>
                        <th className="px-4 py-2 border max-md:hidden">Optional Note</th>
                        <th className="px-4 py-2 border">Applied Date</th>
                        <th className="px-4 py-2 border">Action</th>
                    </tr>
                </thead>
                <tbody>
                    {allrequests.map((cert, index) => (
                        <tr key={cert._id || index} className="text-center">
                            <td className="border px-4 py-2">{index + 1}</td>
                            <td className="border px-4 py-2">{cert?.nurse?.name}</td>
                            <td className="border px-4 py-2">{cert?.email}</td>
                            <td className="border px-4 py-2 max-md:hidden">{cert?.optionaldata || "-"}</td>
                            <td className="border px-4 py-2">
                                {new Date(cert.createdAt || cert.date).toLocaleDateString()}
                            </td>
                            <td className="border px-4 py-2">
                                <button
                                    onClick={() => handleDownload(cert)}
                                    className="bg-green-600 text-white px-3 py-1 rounded hover:bg-green-700"
                                >
                                    Send
                                </button>

                            </td>
                        </tr>
                    ))}
                    {allrequests.length === 0 && (
                        <tr>
                            <td colSpan="6" className="text-center p-4">
                                No certificates found.
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
            <ToastContainer />
        </div>
    )
}

export default AdminCertificate