export { CertificatesList, ClientLogos, CorporateLinks, FaqList, JobList, TeamGrid } from './components/site/CorporateSections';
export {
  getCachedCertificates,
  getCachedClients,
  getCachedFaqs,
  getCachedJobPostingBySlug,
  getCachedJobPostings,
  getCachedJobSlugs,
  getCachedTeam,
  resolveOldJobSlug,
  type CertificateData,
  type ClientData,
  type FaqData,
  type JobPostingData,
  type TeamMemberData,
} from './data/corporateRepository';
