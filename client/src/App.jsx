import { useAsyncData } from './hooks/useAsyncData.js'
import {
  getSiteContent,
  siteContentSnapshot,
} from './services/siteContentService.js'
import AboutSection from './sections/AboutSection.jsx'
import AchievementsSection from './sections/AchievementsSection.jsx'
import ContactSection from './sections/ContactSection.jsx'
import DisciplinesSection from './sections/DisciplinesSection.jsx'
import DojosSection from './sections/DojosSection.jsx'
import EventsSection from './sections/EventsSection.jsx'
import FaqSection from './sections/FaqSection.jsx'
import GallerySection from './sections/GallerySection.jsx'
import HeroSection from './sections/HeroSection.jsx'
import LatestUpdatesTickerSection from './sections/LatestUpdatesTickerSection.jsx'
import LegalSection from './sections/LegalSection.jsx'
import LiveUpdatesSection from './sections/LiveUpdatesSection.jsx'
import LocationSection from './sections/LocationSection.jsx'
import NewsSection from './sections/NewsSection.jsx'
import SponsorsSection from './sections/SponsorsSection.jsx'
import TeachersSection from './sections/TeachersSection.jsx'
import TestimonialsSection from './sections/TestimonialsSection.jsx'
import TrainingSection from './sections/TrainingSection.jsx'
import VideosSection from './sections/VideosSection.jsx'
import AsyncDataState from './components/AsyncDataState.jsx'
import DemoDataBadge from './components/DemoDataBadge.jsx'
import Footer from './components/Footer.jsx'
import Navbar from './components/Navbar.jsx'
import { isDemoMode } from './services/dataMode.js'
import AdminApp from './admin/AdminApp.jsx'

function App() {
  return window.location.pathname.startsWith('/admin') ? (
    <AdminApp />
  ) : (
    <VisitorApp />
  )
}

function VisitorApp() {
  const {
    data: site,
    error,
    retry,
  } = useAsyncData(getSiteContent, siteContentSnapshot)
  const { content, navigation, config } = site

  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to Content
      </a>
      {isDemoMode && <DemoDataBadge label={content.demoDataBadge} />}
      {config.partnersSectionVisible && (
        <SponsorsSection
          content={content}
          displayLimit={config.partnersDisplayLimit}
        />
      )}
      <Navbar content={content.navbar} navigation={navigation} />
      {error && (
        <AsyncDataState
          loading={false}
          error={error}
          retry={retry}
          copy={content.asyncData}
        />
      )}
      <HeroSection content={content} />
      <LatestUpdatesTickerSection content={content} />

      <main id="main-content" tabIndex="-1">
        <AboutSection content={content} />
        <DisciplinesSection content={content} />
        <TrainingSection content={content} />
        {config.dojosVisible && <DojosSection content={content} />}
        <LocationSection content={content} />
        <EventsSection content={content} />
        <TeachersSection content={content} />
        <NewsSection content={content} displayLimit={config.newsDisplayLimit} />
        {config.liveUpdatesVisible && (
          <LiveUpdatesSection content={content} config={config} />
        )}
        <AchievementsSection
          content={content}
          displayLimit={config.achievementsDisplayLimit}
        />
        <TestimonialsSection content={content} />
        <GallerySection
          content={content}
          displayLimit={config.galleryDisplayLimit}
        />
        {config.videosVisible && <VideosSection content={content} />}
        <FaqSection content={content} />
        <ContactSection content={content} site={site} />
        <LegalSection
          content={content.sections.legal.privacy}
          draftLabel={content.sections.legal.draftLabel}
        />
        <LegalSection
          content={content.sections.legal.terms}
          draftLabel={content.sections.legal.draftLabel}
        />
      </main>

      <Footer content={content.footer} navigation={navigation.footer} />
    </>
  )
}

export default App
