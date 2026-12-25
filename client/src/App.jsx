import './styles/index.css';
import { LangProvider } from './i18n.jsx';
import { SiteProvider } from './site.jsx';
import { findRoute } from './routes.js';
import RefBanner from './components/RefBanner.jsx';
import Header from './sections/Header.jsx';
import Hero from './sections/Hero.jsx';
import TagBand from './sections/TagBand.jsx';
import Services from './sections/Services.jsx';
import Deadlines from './sections/Deadlines.jsx';
import Why from './sections/Why.jsx';
import About from './sections/About.jsx';
import Process from './sections/Process.jsx';
import Reviews from './sections/Reviews.jsx';
import Awards from './sections/Awards.jsx';
import Trusted from './sections/Trusted.jsx';
import Glance from './sections/Glance.jsx';
import News from './sections/News.jsx';
import Faq from './sections/Faq.jsx';
import Whatsapp from './sections/Whatsapp.jsx';
import Footer from './sections/Footer.jsx';
import FloatPill from './sections/FloatPill.jsx';
import ConsultDialog from './sections/ConsultDialog.jsx';
import { ServicePage, CategoryPage, IndustriesPage, IndustryPage, ToolPage, AboutPage, ContactPage } from './pages/Pages.jsx';
import { BlogList, BlogPost } from './pages/Blog.jsx';

function Home() {
  return (
    <>
      <Hero />
      <TagBand />
      <Services />
      <Deadlines />
      <Why />
      <About />
      <Process />
      <Reviews />
      <Awards />
      <Trusted />
      <Glance />
      <News />
      <Faq />
    </>
  );
}

function Page({ route, data }) {
  switch (route.kind) {
    case 'category': return <CategoryPage id={route.id} />;
    case 'service': return <ServicePage slug={route.slug} />;
    case 'industries': return <IndustriesPage />;
    case 'industry': return <IndustryPage id={route.id} />;
    case 'tool': return <ToolPage id={route.id} />;
    case 'about': return <AboutPage />;
    case 'contact': return <ContactPage />;
    case 'blog': return <BlogList data={data} />;
    case 'post': return <BlogPost data={data} />;
    default: return <Home />;
  }
}

// `path` is the page address, e.g. "/vat-audit". Unknown paths show the homepage
// (the server only serves pages that exist, so this happens only in development).
// Blog pages are not in routes.js: the build passes their route and content as `data`.
export default function App({ path = '/', data = null }) {
  const route = (data && data.route) || findRoute(path) || findRoute('/');
  return (
    <LangProvider title={route.kind === 'home' ? null : route.title}>
      <SiteProvider>
      <div className="sc-host">
        <div style={{ fontFamily: 'Inter, system-ui, sans-serif', color: 'rgb(28, 28, 26)', background: 'rgb(255, 255, 255)', minWidth: '0px', position: 'relative' }}>
          <Header />
          <RefBanner />
          <main id="main">
            <Page route={route} data={data} />
          </main>
          {route.kind !== 'contact' && <Whatsapp />}
          <Footer />
          <FloatPill />
        </div>
      </div>
      <ConsultDialog />
      </SiteProvider>
    </LangProvider>
  );
}
