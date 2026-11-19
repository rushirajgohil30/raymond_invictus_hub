import Header from "./components/Header";
import Hero from "./components/Hero";
import Overview from "./components/Overview";
import Configurations from "./components/Configurations";
import Amenities from "./components/Amenities";
import LocationMap from "./components/LocationMap";
import AboutUs from "./components/AboutUs";
import Footer from "./components/Footer";
import Motion from "./components/Motion";
import SideActions from "./components/SideActions";
import EnquiryModal from "./components/EnquiryModal";

export default function HomePage() {
  return (
    <>
      <Motion />
      <Header />
      <SideActions />
      <EnquiryModal />
      <main>
        <Hero />
        <Overview />
        <Configurations />
        <Amenities />
        <LocationMap />
        <AboutUs />
      </main>
      <Footer />
    </>
  );
}
