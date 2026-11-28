import { useContext, useState } from "react";
import "./App.css";
import { Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import { Outlet } from "react-router-dom";
import LoginModal from "./components/Nurselogin";
import Applyjobs from "./pages/Applyjobs";
import Application from "./pages/Application";
import { appContext } from "./context/Appcontext";
import DashBoard from "./pages/DashBoard";
import Managejobs from "./pages/Managejobs"
import Addjobs from "./pages/Addjobs";
import Viewapplication from "./pages/Viewapplication";
import 'quill/dist/quill.snow.css'
import NurseRegistration from "./pages/NurseRegistration";
import RecruiterAuthModal from "./components/RecruiterAuthModal";
import Notification from "./pages/Notification";
import Messages from "./pages/Messages";
import Complaints from "./pages/Complaints";
import ApplyCertificate from "./pages/ApplyCertificate";
import AppliedJobs from "./pages/AppliedJobs";
import NurseRegister from "./pages/NurseRegister";
import Admin from "./pages/Admin";
import NurseProfile from "./pages/NurseProfile";
import Payment from "./pages/Payment";
import Attendance from "./pages/Attendance";
import PaymentHistory from "./pages/PaymentHistory";
import PaymentStripe from "./pages/PaymentStripe";
import { PaymentFailure, PaymentSuccess } from "./pages/paymentresult";
import NursePayment from "./pages/NursePayment";
import Card from "./components/Card";
import AdminNurse from "./pages/AdminNurse";
import AdminJobs from "./pages/AdminJobs";
import AdminUsers from "./pages/AdminUsers";
import AdminPayments from "./pages/AdminPayments";
import AdminCertificate from "./pages/AdminCertificate";
import RecruiterRegistration from "./pages/RecruiterRegistration";
import UserProfile from "./pages/UserProfile";
import AdminHospital from "./pages/AdminHospital";
import Landing from "./pages/Landing";
import AdminComplaint from "./pages/AdminComplaints";
import AdminLogin from "./pages/AdminLogin";
import About from "./pages/About";
import AgreementPage from "./pages/AgreementPage";
import AgreementPayment from "./components/AgreementPayment";
import ProtectedRoute from "./routes/ProtectedRoute";
import { ROLES } from "./store";


function App() {

  const { showRecruiterLogin, userLogin, setUserLogin } = useContext(appContext)
  return (
    <>
      {showRecruiterLogin && <RecruiterAuthModal />}
      {userLogin && <LoginModal isOpen={userLogin} onClose={() => setUserLogin(false)} />}

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/applyjobs/:id" element={<Applyjobs />} />
        <Route path="/application" element={<Application />} />
        <Route path="/nurse-registration" element={<NurseRegistration />} />
        <Route path="/RecruiterRegistration" element={<RecruiterRegistration />} />
        <Route path="/about" element={<About />} />
        <Route path="/agreement" element={<AgreementPage />} />
        <Route path="/agreement-payment" element={<AgreementPayment />} />
        {/* Recruiter / hospital area */}
        <Route element={<ProtectedRoute allow={[ROLES.HOSPITAL, ROLES.USER, ROLES.ADMIN]} />}>
          <Route path="/dashboard" element={<DashBoard />}>
            <Route path="managejobs" element={<Managejobs />} />
            <Route path="Viewapplication" element={<Viewapplication />} />
            <Route path="Add-job" element={<Addjobs />} />
            <Route path="payment" element={<Payment />} />
            <Route path="Attendance" element={<Attendance />} />
            <Route path="PaymentHistory" element={<PaymentHistory />} />
            <Route path="UserProfile" element={<UserProfile />} />
          </Route>
          <Route path="PaymentStripe/:id" element={<PaymentStripe />} />
        </Route>

        {/* Signed-in area shared by nurses and recruiters */}
        <Route element={<ProtectedRoute />}>
          <Route path="/notification" element={<Notification />}>
            <Route path="messages" element={<Messages />} />
            <Route path="complaints" element={<Complaints />} />
            <Route path="certificate" element={<ApplyCertificate />} />
          </Route>
          <Route path="appliedJobs" element={<AppliedJobs />} />
          <Route path="/payment-success" element={<PaymentSuccess />} />
          <Route path="/payment-failure" element={<PaymentFailure />} />
        </Route>

        {/* Nurse-only area */}
        <Route element={<ProtectedRoute allow={[ROLES.NURSE]} />}>
          <Route path="Nurse-Register" element={<NurseRegister />} />
          <Route path="NurseProfile" element={<NurseProfile />} />
          <Route path="/nursepay" element={<NursePayment />} />
        </Route>

        {/* Admin console - previously a public route with no guard at all.
            Signed-out (or non-admin) visitors are sent to the admin sign-in. */}
        <Route path="/admin-login" element={<AdminLogin />} />
        <Route element={<ProtectedRoute allow={[ROLES.ADMIN]} redirectTo="/admin-login" />}>
          <Route path="Admin" element={<Admin />} >
            <Route path="nurse" element={<AdminNurse />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="hospitals" element={<AdminHospital />} />
            <Route path="jobs" element={<AdminJobs />} />
            <Route path="payments" element={<AdminPayments />} />
            <Route path="certificate" element={<AdminCertificate />} />
            <Route path="complaints" element={<AdminComplaint />} />
          </Route>
        </Route>

        <Route path="/card" element={<Card />} />
        <Route path="/landing" element={<Landing />} />
      </Routes>


    </>
  );
}

export default App;
