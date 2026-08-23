import React from "react";
import Navbar from "../components/Navbar";
import Hero from "../components/Hero";
import Joblisting from "../components/Joblisting";
import { useContext } from "react";
import { appContext } from "../context/Appcontext";
import { useNursedata } from "../Zustand/zustanditems";
import { useEffect } from "react";
import HowItWorks from "../components/HowItWorks";
import Footer from "../components/Footer";
import Loading from "../components/Loading";
import { useState } from "react";
import AlertBox from "../components/AlertBox";
import ConfirmationBoxes from "../components/ConfirmationBoxes ";
import AgreementNotice from "../components/AgreementNotice";
const Home = () => {
  const { registered } = useNursedata(state => state.Nurse) || {};
  const { agreement } = useNursedata(state => state.Nurse) || {};
  const logout = useNursedata(state => state.Nurse)
  const [loading, setLoading] = useState(true);
  useEffect(() => {

    const timer = setTimeout(() => {
      setLoading(false);
    }, 1500);

    return () => clearTimeout(timer);
  }, []);

  if (loading) {
    return <Loading />;
  }
  return (
    <div>
      <div className="fixed  bg-white top-0 left-0 right-0 z-10">
        <Navbar />
      </div>
      <Hero />
      <ConfirmationBoxes />
      {!registered && logout && <AlertBox />}
      {!agreement && logout && <AgreementNotice />}
      <Joblisting />
      <HowItWorks />
      <Footer />
    </div>
  );
};

export default Home;
