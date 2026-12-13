import MyList from '../../components/MyList';
import InquiryForm from '../../components/InquiryForm';
import Footer from '../../components/Footer';

export const metadata = { title: 'הרשימה שלי', description: 'השמלות ששמרת בבית נועם, להשוואה זו לצד זו ולפנייה לחנות.' };

export default function Page() {
  return (
    <>
      <main id="main" className="page narrow">
        <h1>הרשימה שלי</h1>
        <p>הרשימה נשמרת רק בדפדפן הזה.</p>
        <MyList />
        <h2>פנייה לחנות</h2>
        <div className="panelbox"><InquiryForm /></div>
      </main>
      <Footer />
    </>
  );
}
