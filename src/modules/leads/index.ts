// İstemciye de inebilen public API. Veri çeken sunucu bileşenleri ve getter'lar server.ts'te (K-116: veri katmanı artık yalnız sunucuda çalışır).
export { leadFormSchema, parseOptions, formatOptions, readOptions, type QuoteFormOptions, type FormOption } from './domain/leadSchema';
