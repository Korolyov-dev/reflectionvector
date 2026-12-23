import { Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { HomePage } from "./pages/HomePage";
import { AboutPage, BandPage, ConcertsPage, ContactsPage, GalleryPage, MusicPage, NewsPage, NotFoundPage, OrderPage, VideoPage } from "./pages/PublicPages";
import { AdminPage } from "./pages/AdminPage";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="music" element={<MusicPage />} />
        <Route path="video" element={<VideoPage />} />
        <Route path="gallery" element={<GalleryPage />} />
        <Route path="news" element={<NewsPage />} />
        <Route path="concerts" element={<ConcertsPage />} />
        <Route path="band" element={<BandPage />} />
        <Route path="contacts" element={<ContactsPage />} />
        <Route path="order" element={<OrderPage />} />
        <Route path="admin" element={<AdminPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
