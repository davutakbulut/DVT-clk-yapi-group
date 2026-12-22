// Sayfaya özgü bileşenler (K-118): yalnız ilgili rota içe aktarır. index.ts'te dururken her sayfa (başlık, ana sayfa bölümleri index'i
// içe aktardığı için) bunları ve formların doğrulama kütüphanesini (zod) de indiriyordu.
export { ReviewsPage } from './components/site/ReviewsPage';
export { ReviewForm } from './components/site/ReviewForm';
