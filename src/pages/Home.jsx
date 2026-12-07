import Navbar from '../components/Navbar';
import CategorySlider from '../components/CategorySlider';
import Shop from './Shop';
import Footer from './Footer';

export default function Home() {
  return (
    <>
      <Navbar />
      <CategorySlider />
      <Shop />
      <Footer />
    </>
  );
}